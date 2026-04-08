import { Injectable } from '@nestjs/common';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { WorkspaceResolverService } from '../workspaces/workspace-resolver.service';

@Injectable()
export class SearchService {
  constructor(
    private embeddingsService: EmbeddingsService,
    private workspaceResolver: WorkspaceResolverService
  ) {}

  async evaluateQuery(workspaceId: string, query: string) {
    const workspace = await this.workspaceResolver.requireBySlugOrId(workspaceId);
    return this.embeddingsService.search(query, workspace.id);
  }
}
