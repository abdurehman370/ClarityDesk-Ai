import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WorkspaceResolverService } from '../workspaces/workspace-resolver.service';
import { ActivitiesService } from '../activities/activities.service';

@Injectable()
export class TasksService {
  constructor(
    private prisma: PrismaService,
    private workspaceResolver: WorkspaceResolverService,
    private activities: ActivitiesService
  ) {}

  async createTask(
    userId: string,
    workspaceSlugOrId: string,
    data: { title: string; description?: string; assigneeId?: string; contradictionId?: string }
  ) {
    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceSlugOrId);
    const task = await this.prisma.task.create({
      data: {
        workspaceId: workspace.id,
        ...data,
      },
    });

    await this.activities.log('TASK_CREATED', userId, undefined, {
      workspaceId: workspace.id,
      taskId: task.id,
      title: task.title,
      status: task.status,
      contradictionId: task.contradictionId || null,
      assigneeId: task.assigneeId || null,
    });

    return task;
  }

  async getWorkspaceTasks(workspaceSlugOrId: string) {
    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceSlugOrId);
    return this.prisma.task.findMany({
      where: { workspaceId: workspace.id },
      include: { assignee: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateTaskStatus(userId: string, taskId: string, status: 'TODO' | 'IN_PROGRESS' | 'DONE') {
    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: { status },
    });

    await this.activities.log('TASK_UPDATED', userId, undefined, {
      taskId: updated.id,
      workspaceId: updated.workspaceId,
      status: updated.status,
    });

    return updated;
  }

  async deleteTask(userId: string, taskId: string) {
    const deleted = await this.prisma.task.delete({ where: { id: taskId } });
    await this.activities.log('TASK_DELETED', userId, undefined, {
      taskId: deleted.id,
      workspaceId: deleted.workspaceId,
      title: deleted.title,
    });
    return deleted;
  }

  async createFromContradiction(userId: string, workspaceSlugOrId: string, contradictionId: string) {
    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceSlugOrId);
    const contradiction = await this.prisma.contradiction.findUnique({ where: { id: contradictionId } });
    if (!contradiction) throw new NotFoundException('Contradiction not found');

    const task = await this.prisma.task.create({
      data: {
        workspaceId: workspace.id,
        contradictionId,
        title: `Resolve Contradiction: ${contradiction.topic}`,
        description: `Investigation required for following mismatch: ${contradiction.description}`,
      },
    });

    await this.activities.log('TASK_CREATED_FROM_CONTRADICTION', userId, undefined, {
      workspaceId: workspace.id,
      taskId: task.id,
      contradictionId,
      topic: contradiction.topic,
    });

    return task;
  }
}
