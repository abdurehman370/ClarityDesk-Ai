import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WorkspacesService {
  constructor(private prisma: PrismaService) {}

  async listWorkspaces(userId: string) {
    return this.prisma.workspace.findMany({
      where: { members: { some: { userId } } },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { documents: true, tasks: true } },
      },
    });
  }

  async getWorkspaceOverview(userId: string, slug: string) {
    const workspace = await this.prisma.workspace.findFirst({
      where: { slug, members: { some: { userId } } },
      include: {
        _count: { select: { documents: true, members: true, comparisons: true, memos: true } },
      },
    });

    if (!workspace) throw new NotFoundException('Workspace not found');
    return workspace;
  }

  async createWorkspace(userId: string, name: string, organizationId: string) {
    // Must be a member of the organization to create workspaces inside it.
    const orgMembership = await this.prisma.membership.findUnique({
      where: { userId_organizationId: { userId, organizationId } },
      select: { id: true },
    });
    if (!orgMembership) throw new ForbiddenException('Not a member of this organization');

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return this.prisma.workspace.create({
      data: {
        name,
        slug,
        organizationId,
        members: { create: { userId, role: 'OWNER' } },
      },
    });
  }
}
