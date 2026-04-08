import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from '../prisma/prisma.module';
import { StatusController } from './status.controller';
import { StatusService } from './status.service';

@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({ name: 'document-ingestion' }),
    BullModule.registerQueue({ name: 'comparison-queue' }),
    BullModule.registerQueue({ name: 'memos-queue' }),
  ],
  controllers: [StatusController],
  providers: [StatusService],
})
export class StatusModule {}

