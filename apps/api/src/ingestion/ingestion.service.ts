import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';

@Injectable()
export class IngestionService {
  constructor(@InjectQueue('document-ingestion') private ingestionQueue: Queue) {}
  
  async queueParseJob(documentId: string) {
    await this.ingestionQueue.add(
      'parse-document',
      { documentId },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5_000 },
        removeOnComplete: { age: 3600, count: 1000 },
        removeOnFail: { age: 24 * 3600, count: 500 },
      }
    );
    return { queued: true, documentId };
  }
}
