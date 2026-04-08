import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { WorkspaceResolverService } from '../workspaces/workspace-resolver.service';
import { ActivitiesService } from '../activities/activities.service';

@Injectable()
export class ComparisonsService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('comparison-queue') private comparisonQueue: Queue,
    private workspaceResolver: WorkspaceResolverService,
    private activities: ActivitiesService
  ) {}

  async createComparisonRun(userId: string, workspaceSlugOrId: string, documentIds: string[], title: string) {
    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceSlugOrId);

    // 1. Create the run record
    const run = await this.prisma.comparisonRun.create({
      data: {
        workspaceId: workspace.id,
        title: title || `Comparison ${new Date().toLocaleDateString()}`,
      },
    });

    await this.activities.log('COMPARISON_RUN_CREATED', userId, undefined, {
      workspaceId: workspace.id,
      comparisonRunId: run.id,
      documentIds,
      title: run.title,
    });

    // 2. Add job to queue
    await this.comparisonQueue.add('analyze-comparison', {
      comparisonRunId: run.id,
      documentIds,
      workspaceId: workspace.id,
    }, {
      attempts: 2,
      backoff: { type: 'exponential', delay: 10_000 },
      removeOnComplete: { age: 3600, count: 500 },
      removeOnFail: { age: 24 * 3600, count: 200 },
    });

    await this.activities.log('COMPARISON_ANALYSIS_QUEUED', userId, undefined, {
      workspaceId: workspace.id,
      comparisonRunId: run.id,
      job: 'analyze-comparison',
    });

    return run;
  }

  async getWorkspaceRuns(workspaceSlugOrId: string) {
    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceSlugOrId);
    return this.prisma.comparisonRun.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getRunDetails(runId: string) {
    const run = await this.prisma.comparisonRun.findUnique({
      where: { id: runId },
      include: {
        items: true,
        contradictions: true,
      },
    });
    if (!run) throw new NotFoundException('Comparison run not found');
    return run;
  }
}
