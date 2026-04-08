import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getGlobalMetrics(userId: string) {
    const accessibleWorkspaceIds = await this.prisma.workspaceMember.findMany({
      where: { userId },
      select: { workspaceId: true },
    });
    const workspaceIds = accessibleWorkspaceIds.map((w) => w.workspaceId);

    const [
      totalWorkspaces,
      totalDocuments,
      processingDocs,
      openTasks,
      totalMemos
    ] = await Promise.all([
      this.prisma.workspace.count({ where: { id: { in: workspaceIds } } }),
      this.prisma.document.count({ where: { workspaceId: { in: workspaceIds } } }),
      this.prisma.document.count({ where: { workspaceId: { in: workspaceIds }, status: 'PROCESSING' } }),
      this.prisma.task.count({ where: { workspaceId: { in: workspaceIds }, status: { in: ['TODO', 'IN_PROGRESS'] } } }),
      this.prisma.decisionMemo.count({ where: { workspaceId: { in: workspaceIds } } })
    ]);

    const recentUploads = await this.prisma.document.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      where: { workspaceId: { in: workspaceIds } },
      select: { id: true, title: true, status: true, createdAt: true, workspace: { select: { slug: true } } }
    });

    const recentActivity = await this.prisma.activityLog.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      where: {
        OR: [
          { userId },
          { document: { workspaceId: { in: workspaceIds } } },
        ],
      },
      include: { user: { select: { name: true, email: true } } }
    });

    return {
      metrics: {
        totalWorkspaces,
        totalDocuments,
        processingJobs: processingDocs,
        openTasks,
        totalMemos
      },
      recentUploads,
      recentActivity
    };
  }
}
