import { Injectable } from '@nestjs/common';

@Injectable()
export class ExtractionService {
  async queueExtractionJob(documentId: string) {
    return { queued: true, documentId };
  }
}
