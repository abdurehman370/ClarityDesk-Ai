import { Controller, Post, Get, Body, Param, Req, UseGuards } from '@nestjs/common';
import { DraftsService } from './drafts.service';
import { AuthGuard } from '../auth/auth.guard';
import { WorkspaceRoleGuard } from '../rbac/workspace-role.guard';
import { RequireWorkspaceRole } from '../rbac/workspace-role.decorator';

@Controller('workspaces/:workspaceId/drafts')
@UseGuards(AuthGuard, WorkspaceRoleGuard)
export class DraftsController {
  constructor(private draftsService: DraftsService) {}

  @Post('from-contradiction/:id')
  @RequireWorkspaceRole('REVIEWER', 'ANALYST', 'ADMIN', 'OWNER')
  async createDraft(
    @Req() req: any,
    @Param('workspaceId') workspaceId: string,
    @Param('id') contradictionId: string,
    @Body('type') type: 'EMAIL' | 'MESSAGE'
  ) {
    return this.draftsService.generateFollowUp(req.user.id, workspaceId, contradictionId, type || 'EMAIL');
  }

  @Get()
  @RequireWorkspaceRole('VIEWER', 'REVIEWER', 'ANALYST', 'ADMIN', 'OWNER')
  async getDrafts(@Param('workspaceId') workspaceId: string) {
    return this.draftsService.getWorkspaceDrafts(workspaceId);
  }
}
