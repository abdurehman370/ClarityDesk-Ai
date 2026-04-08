import { Module } from '@nestjs/common';
import { SearchService } from './search.service';
import { SearchController } from './search.controller';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';

@Module({
  imports: [EmbeddingsModule, WorkspacesModule],
  controllers: [SearchController],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}
