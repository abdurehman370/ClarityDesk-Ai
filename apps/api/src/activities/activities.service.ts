import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ActivitiesService {
  constructor(private prisma: PrismaService) {}

  async log(action: string, userId?: string, documentId?: string, details?: any) {
    return this.prisma.activityLog.create({
      data: {
        action,
        userId,
        documentId,
        details: details || {},
      },
    });
  }

  async listForUser(userId: string, limit = 50) {
    const accessibleWorkspaceIds = await this.prisma.workspaceMember.findMany({
      where: { userId },
      select: { workspaceId: true },
    });
    const workspaceIds = accessibleWorkspaceIds.map((w) => w.workspaceId);

    return this.prisma.activityLog.findMany({
      take: Math.min(Math.max(limit, 1), 200),
      orderBy: { createdAt: 'desc' },
      where: {
        OR: [
          { userId },
          { document: { workspaceId: { in: workspaceIds } } },
        ],
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        document: { select: { id: true, title: true, workspaceId: true } },
      },
    });
  }
}
