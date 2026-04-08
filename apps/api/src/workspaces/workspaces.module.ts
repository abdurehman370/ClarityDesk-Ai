import { Module } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service';
import { WorkspacesController } from './workspaces.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { MembershipsModule } from '../memberships/memberships.module';
import { WorkspaceResolverService } from './workspace-resolver.service';

@Module({
  imports: [PrismaModule, MembershipsModule],
  controllers: [WorkspacesController],
  providers: [WorkspacesService, WorkspaceResolverService],
  exports: [WorkspacesService, WorkspaceResolverService],
})
export class WorkspacesModule {}
