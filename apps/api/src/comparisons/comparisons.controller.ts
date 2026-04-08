import { Controller, Post, Get, Body, Param, Req, UseGuards } from '@nestjs/common';
import { ComparisonsService } from './comparisons.service';
import { AuthGuard } from '../auth/auth.guard';
import { WorkspaceRoleGuard } from '../rbac/workspace-role.guard';
import { RequireWorkspaceRole } from '../rbac/workspace-role.decorator';

@Controller('workspaces/:workspaceId/comparisons')
@UseGuards(AuthGuard, WorkspaceRoleGuard)
export class ComparisonsController {
  constructor(private comparisonsService: ComparisonsService) {}

  @Post()
  @RequireWorkspaceRole('ANALYST', 'ADMIN', 'OWNER')
  async triggerComparison(
    @Req() req: any,
    @Param('workspaceId') workspaceId: string,
    @Body() body: { documentIds: string[]; title?: string }
  ) {
    return this.comparisonsService.createComparisonRun(
      req.user.id,
      workspaceId,
      body.documentIds,
      body.title || 'Multi-Doc Comparison'
    );
  }

  @Get()
  @RequireWorkspaceRole('VIEWER', 'REVIEWER', 'ANALYST', 'ADMIN', 'OWNER')
  async getRuns(@Param('workspaceId') workspaceId: string) {
    return this.comparisonsService.getWorkspaceRuns(workspaceId);
  }

  @Get(':id')
  @RequireWorkspaceRole('VIEWER', 'REVIEWER', 'ANALYST', 'ADMIN', 'OWNER')
  async getRun(@Param('id') runId: string) {
    return this.comparisonsService.getRunDetails(runId);
  }
}
