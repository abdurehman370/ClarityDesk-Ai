import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { MemosService } from './memos.service';
import { MemosController } from './memos.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { ActivitiesModule } from '../activities/activities.module';

@Module({
  imports: [
    PrismaModule,
    WorkspacesModule,
    ActivitiesModule,
    BullModule.registerQueue({
      name: 'memos-queue',
    }),
  ],
  controllers: [MemosController],
  providers: [MemosService],
  exports: [MemosService],
})
export class MemosModule {}
