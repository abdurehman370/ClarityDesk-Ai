import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ComparisonsService } from './comparisons.service';
import { ComparisonsController } from './comparisons.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { ActivitiesModule } from '../activities/activities.module';

@Module({
  imports: [
    PrismaModule,
    WorkspacesModule,
    ActivitiesModule,
    BullModule.registerQueue({
      name: 'comparison-queue',
    }),
  ],
  controllers: [ComparisonsController],
  providers: [ComparisonsService],
  exports: [ComparisonsService],
})
export class ComparisonsModule {}
