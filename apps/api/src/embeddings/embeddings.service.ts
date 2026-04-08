import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { pipeline } from '@xenova/transformers';

@Injectable()
export class EmbeddingsService {
  private embedder: any = null;

  constructor(private prisma: PrismaService) {}

  private async getEmbedder() {
    if (!this.embedder) {
      this.embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    }
    return this.embedder;
  }

  async generateEmbedding(text: string): Promise<number[]> {
    const embedder = await this.getEmbedder();
    const output = await embedder(text, { pooling: 'mean', normalize: true });
    return Array.from(output.data);
  }

  async search(query: string, workspaceId: string) {
    const vector = await this.generateEmbedding(query);
    const vectorString = `[${vector.join(',')}]`;

    // Vector similarity search using pgvector
    const results: any[] = await this.prisma.$queryRawUnsafe(`
      SELECT 
        dc."content", 
        dc."documentId", 
        d."title" as "documentTitle",
        1 - (dc."embedding" <=> $1::vector) as "similarity"
      FROM "DocumentChunk" dc
      JOIN "Document" d ON d."id" = dc."documentId"
      WHERE d."workspaceId" = $2
      ORDER BY dc."embedding" <=> $1::vector
      LIMIT 10
    `, vectorString, workspaceId);

    return results;
  }
}
