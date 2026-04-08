import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { WorkspaceResolverService } from '../workspaces/workspace-resolver.service';
import { ActivitiesService } from '../activities/activities.service';

@Injectable()
export class MemosService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('memos-queue') private memosQueue: Queue,
    private workspaceResolver: WorkspaceResolverService,
    private activities: ActivitiesService
  ) {}

  async triggerMemoGeneration(userId: string, workspaceSlugOrId: string, comparisonRunId: string, title?: string) {
    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceSlugOrId);
    const run = await this.prisma.comparisonRun.findUnique({
      where: { id: comparisonRunId },
      include: { 
        items: true, 
        contradictions: true 
      }
    });
    if (!run) throw new NotFoundException('Comparison run not found for memo');

    const memo = await this.prisma.decisionMemo.create({
      data: {
        workspaceId: workspace.id,
        title: title || `Decision Memo: ${run.title}`,
        content: '# Analysis in progress...\nThe intelligence memo will populate shortly after AI synthesis.',
      }
    });

    await this.activities.log('MEMO_CREATED', userId, undefined, {
      workspaceId: workspace.id,
      memoId: memo.id,
      comparisonRunId,
      title: memo.title,
    });

    await this.memosQueue.add('generate-memo', {
      memoId: memo.id,
      comparisonRunId,
      workspaceId: workspace.id,
    }, {
      attempts: 2,
      backoff: { type: 'exponential', delay: 15_000 },
      removeOnComplete: { age: 3600, count: 500 },
      removeOnFail: { age: 24 * 3600, count: 200 },
    });

    await this.activities.log('MEMO_GENERATION_QUEUED', userId, undefined, {
      workspaceId: workspace.id,
      memoId: memo.id,
      comparisonRunId,
      job: 'generate-memo',
    });

    return memo;
  }

  async getWorkspaceMemos(workspaceSlugOrId: string) {
    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceSlugOrId);
    return this.prisma.decisionMemo.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMemo(id: string) {
    return this.prisma.decisionMemo.findUnique({ where: { id } });
  }
}
