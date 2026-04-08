import { Controller, Post, Param } from '@nestjs/common';
import { IngestionService } from './ingestion.service';

@Controller('ingestion')
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Post(':documentId/process')
  async process(@Param('documentId') documentId: string) {
    return this.ingestionService.queueParseJob(documentId);
  }
}
