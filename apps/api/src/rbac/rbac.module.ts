import { Global, Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { WorkspaceRoleGuard } from './workspace-role.guard';

@Global()
@Module({
  imports: [PrismaModule, WorkspacesModule],
  providers: [WorkspaceRoleGuard],
  exports: [WorkspaceRoleGuard],
})
export class RbacModule {}

