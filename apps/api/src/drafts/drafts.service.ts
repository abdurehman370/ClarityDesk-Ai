import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { callOpenRouterAI } from '@claritydesk/utils';
import { WorkspaceResolverService } from '../workspaces/workspace-resolver.service';
import { ActivitiesService } from '../activities/activities.service';

@Injectable()
export class DraftsService {
  constructor(
    private prisma: PrismaService,
    private workspaceResolver: WorkspaceResolverService,
    private activities: ActivitiesService
  ) {}

  // Backward-compatible overload (no userId logging).
  async generateFollowUp(workspaceSlugOrId: string, contradictionId: string, type: 'EMAIL' | 'MESSAGE'): Promise<any>;
  // Preferred overload (includes userId for audit logging).
  async generateFollowUp(
    userId: string,
    workspaceSlugOrId: string,
    contradictionId: string,
    type: 'EMAIL' | 'MESSAGE'
  ): Promise<any>;
  async generateFollowUp(
    a: string,
    b: string,
    c: 'EMAIL' | 'MESSAGE',
    d?: 'EMAIL' | 'MESSAGE'
  ) {
    const userId = d ? a : undefined;
    const workspaceSlugOrId = d ? b : a;
    const contradictionId = d ? c : b;
    const type = d ? d : c;

    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceSlugOrId);
    const contradiction = await this.prisma.contradiction.findUnique({
      where: { id: contradictionId },
      include: { 
        comparisonRun: { 
          include: { 
            workspace: true 
          } 
        } 
      }
    });

    if (!contradiction) throw new NotFoundException('Contradiction context not found');

    const prompt = `
      Draft a professional ${type} follow-up based on the following contradiction found in a document comparison.
      Topic: ${contradiction.topic}
      Discrepancy: ${contradiction.description}
      Severity: ${contradiction.severity}

      The goal is to request clarification from the parties involved. Tone should be professional, inquiry-based, and objective.
      Return the content in Markdown format.
    `;

    const result = await callOpenRouterAI([
      { role: 'system', content: 'You are a professional business analyst writing a follow-up inquiry.' },
      { role: 'user', content: prompt }
    ]);

    const draft = await this.prisma.followUpDraft.create({
      data: {
        workspaceId: workspace.id,
        topic: contradiction.topic,
        content: result.content,
        type: type === 'EMAIL' ? 'EMAIL' : 'MESSAGE',
      }
    });

    if (userId) {
      await this.activities.log('FOLLOWUP_DRAFT_CREATED', userId, undefined, {
        workspaceId: workspace.id,
        followUpDraftId: draft.id,
        contradictionId,
        type: draft.type,
        topic: draft.topic,
      });
    }

    return draft;
  }

  async getWorkspaceDrafts(workspaceSlugOrId: string) {
    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceSlugOrId);
    return this.prisma.followUpDraft.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { createdAt: 'desc' },
    });
  }
}
