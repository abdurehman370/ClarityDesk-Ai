import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WorkspaceResolverService } from '../workspaces/workspace-resolver.service';

@Injectable()
export class DecisionsService {
  constructor(
    private prisma: PrismaService,
    private workspaceResolver: WorkspaceResolverService
  ) {}

  async list(workspaceSlugOrId: string) {
    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceSlugOrId);
    return this.prisma.activityLog.findMany({
      where: {
        action: 'DECISION_LOGGED',
        details: { path: ['workspaceId'], equals: workspace.id },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(
    userId: string,
    workspaceSlugOrId: string,
    data: { title: string; outcome: 'APPROVED' | 'REJECTED' | 'DEFERRED'; rationale?: string }
  ) {
    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceSlugOrId);
    return this.prisma.activityLog.create({
      data: {
        userId,
        action: 'DECISION_LOGGED',
        details: {
          workspaceId: workspace.id,
          title: data.title,
          outcome: data.outcome,
          rationale: data.rationale || null,
        },
      },
    });
  }
}

