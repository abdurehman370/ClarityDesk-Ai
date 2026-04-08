import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { SearchService } from './search.service';
import { AuthGuard } from '../auth/auth.guard';
import { WorkspaceRoleGuard } from '../rbac/workspace-role.guard';
import { RequireWorkspaceRole } from '../rbac/workspace-role.decorator';

@Controller('workspaces/:workspaceId/search')
@UseGuards(AuthGuard, WorkspaceRoleGuard)
export class SearchController {
  constructor(private searchService: SearchService) {}

  @Get()
  @RequireWorkspaceRole('VIEWER', 'REVIEWER', 'ANALYST', 'ADMIN', 'OWNER')
  async search(
    @Param('workspaceId') workspaceId: string,
    @Query('q') query: string,
  ) {
    if (!query) return [];
    return this.searchService.evaluateQuery(workspaceId, query);
  }
}
