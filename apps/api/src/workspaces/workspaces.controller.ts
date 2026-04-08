import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('workspaces')
@UseGuards(AuthGuard)
export class WorkspacesController {
  constructor(private workspacesService: WorkspacesService) {}

  @Get()
  async getWorkspaces(@Req() req: any) {
    return this.workspacesService.listWorkspaces(req.user.id);
  }

  @Post()
  async createWorkspace(@Req() req: any, @Body() body: { name: string; organizationId: string }) {
    // organizationId is provided by the caller; membership/role enforcement comes next (RBAC phase).
    return this.workspacesService.createWorkspace(req.user.id, body.name, body.organizationId);
  }

  @Get(':slug')
  async getWorkspaceDetails(@Req() req: any, @Param('slug') slug: string) {
    return this.workspacesService.getWorkspaceOverview(req.user.id, slug);
  }
}
