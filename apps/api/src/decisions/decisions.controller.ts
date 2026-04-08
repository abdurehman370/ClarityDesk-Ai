import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { WorkspaceRoleGuard } from '../rbac/workspace-role.guard';
import { RequireWorkspaceRole } from '../rbac/workspace-role.decorator';
import { DecisionsService } from './decisions.service';

@Controller('workspaces/:workspaceId/decisions')
@UseGuards(AuthGuard, WorkspaceRoleGuard)
export class DecisionsController {
  constructor(private decisionsService: DecisionsService) {}

  @Get()
  @RequireWorkspaceRole('VIEWER', 'REVIEWER', 'ANALYST', 'ADMIN', 'OWNER')
  async list(@Param('workspaceId') workspaceId: string) {
    return this.decisionsService.list(workspaceId);
  }

  @Post()
  @RequireWorkspaceRole('REVIEWER', 'ANALYST', 'ADMIN', 'OWNER')
  async create(
    @Req() req: any,
    @Param('workspaceId') workspaceId: string,
    @Body() body: { title: string; outcome: 'APPROVED' | 'REJECTED' | 'DEFERRED'; rationale?: string }
  ) {
    return this.decisionsService.create(req.user.id, workspaceId, body);
  }
}

