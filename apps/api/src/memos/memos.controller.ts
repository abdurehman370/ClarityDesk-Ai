import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { MemosService } from './memos.service';
import { AuthGuard } from '../auth/auth.guard';
import { WorkspaceRoleGuard } from '../rbac/workspace-role.guard';
import { RequireWorkspaceRole } from '../rbac/workspace-role.decorator';

@Controller('workspaces/:workspaceId/memos')
@UseGuards(AuthGuard, WorkspaceRoleGuard)
export class MemosController {
  constructor(private memosService: MemosService) {}

  @Post()
  @RequireWorkspaceRole('ANALYST', 'ADMIN', 'OWNER')
  async generateMemo(
    @Req() req: any,
    @Param('workspaceId') workspaceId: string,
    @Body() body: { comparisonRunId: string; title?: string }
  ) {
    return this.memosService.triggerMemoGeneration(req.user.id, workspaceId, body.comparisonRunId, body.title);
  }

  @Get()
  @RequireWorkspaceRole('VIEWER', 'REVIEWER', 'ANALYST', 'ADMIN', 'OWNER')
  async listMemos(@Param('workspaceId') workspaceId: string) {
    return this.memosService.getWorkspaceMemos(workspaceId);
  }

  @Get(':id')
  @RequireWorkspaceRole('VIEWER', 'REVIEWER', 'ANALYST', 'ADMIN', 'OWNER')
  async getMemo(@Param('id') id: string) {
    return this.memosService.getMemo(id);
  }
}
