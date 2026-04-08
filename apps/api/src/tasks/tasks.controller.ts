import { Controller, Post, Get, Body, Param, Patch, Delete, Req, UseGuards } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { AuthGuard } from '../auth/auth.guard';
import { WorkspaceRoleGuard } from '../rbac/workspace-role.guard';
import { RequireWorkspaceRole } from '../rbac/workspace-role.decorator';

@Controller('workspaces/:workspaceId/tasks')
@UseGuards(AuthGuard, WorkspaceRoleGuard)
export class TasksController {
  constructor(private tasksService: TasksService) {}

  @Post()
  @RequireWorkspaceRole('ANALYST', 'ADMIN', 'OWNER')
  async create(@Req() req: any, @Param('workspaceId') workspaceId: string, @Body() body: any) {
    return this.tasksService.createTask(req.user.id, workspaceId, body);
  }

  @Get()
  @RequireWorkspaceRole('VIEWER', 'REVIEWER', 'ANALYST', 'ADMIN', 'OWNER')
  async list(@Param('workspaceId') workspaceId: string) {
    return this.tasksService.getWorkspaceTasks(workspaceId);
  }

  @Patch(':id')
  @RequireWorkspaceRole('ANALYST', 'ADMIN', 'OWNER')
  async update(@Req() req: any, @Param('id') taskId: string, @Body('status') status: any) {
    return this.tasksService.updateTaskStatus(req.user.id, taskId, status);
  }

  @Delete(':id')
  @RequireWorkspaceRole('ADMIN', 'OWNER')
  async delete(@Req() req: any, @Param('id') taskId: string) {
    return this.tasksService.deleteTask(req.user.id, taskId);
  }

  @Post('from-contradiction/:contradictionId')
  @RequireWorkspaceRole('ANALYST', 'ADMIN', 'OWNER')
  async fromContradiction(
    @Req() req: any,
    @Param('workspaceId') workspaceId: string,
    @Param('contradictionId') contradictionId: string
  ) {
    return this.tasksService.createFromContradiction(req.user.id, workspaceId, contradictionId);
  }
}
