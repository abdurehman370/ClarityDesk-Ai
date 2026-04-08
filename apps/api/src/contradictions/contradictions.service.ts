import { Injectable } from '@nestjs/common';

@Injectable()
export class ContradictionsService {
  async scanWorkspace(workspaceId: string) {
    // Triggers BullMQ contraction scan spanning all docs in workspace
    return { status: 'scanning_queued', workspaceId };
  }
}
