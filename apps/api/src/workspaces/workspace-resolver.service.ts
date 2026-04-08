import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WorkspaceResolverService {
  constructor(private prisma: PrismaService) {}

  async requireBySlugOrId(workspaceSlugOrId: string) {
    const workspace =
      (await this.prisma.workspace.findUnique({ where: { id: workspaceSlugOrId } })) ??
      (await this.prisma.workspace.findFirst({ where: { slug: workspaceSlugOrId } }));

    if (!workspace) throw new NotFoundException('Workspace not found');
    return workspace;
  }
}

