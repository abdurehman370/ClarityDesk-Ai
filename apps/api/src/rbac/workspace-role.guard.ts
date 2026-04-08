import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { WorkspaceResolverService } from '../workspaces/workspace-resolver.service';
import { WORKSPACE_ROLES_KEY } from './workspace-role.decorator';
import type { Role } from '@prisma/client';

const ROLE_RANK: Record<Role, number> = {
  OWNER: 50,
  ADMIN: 40,
  ANALYST: 30,
  REVIEWER: 20,
  VIEWER: 10,
};

function isRoleSufficient(actual: Role, required: Role[]) {
  if (required.length === 0) return true;
  const minRank = Math.min(...required.map((r) => ROLE_RANK[r]));
  return ROLE_RANK[actual] >= minRank;
}

@Injectable()
export class WorkspaceRoleGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
    private workspaceResolver: WorkspaceResolverService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<Role[]>(WORKSPACE_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) ?? [];

    const request = context.switchToHttp().getRequest<Request>();
    const userId = (request as any).user?.id as string | undefined;
    if (!userId) throw new ForbiddenException('Missing authenticated user');

    const workspaceParam = (request.params as any)?.workspaceId as string | undefined;
    if (!workspaceParam) {
      // Not a workspace-scoped route.
      return true;
    }

    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceParam);
    const member = await this.prisma.workspaceMember.findUnique({
      where: { userId_workspaceId: { userId, workspaceId: workspace.id } },
      select: { role: true },
    });

    if (!member) throw new ForbiddenException('You do not have access to this workspace');
    if (!isRoleSufficient(member.role as Role, required)) {
      throw new ForbiddenException('Insufficient workspace permissions');
    }

    (request as any).workspace = workspace;
    (request as any).workspaceRole = member.role;
    return true;
  }
}

