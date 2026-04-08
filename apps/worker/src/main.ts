import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { PrismaClient, DocumentStatus } from '../../api/src/generated/client';

import { summarizeDocument, callOpenRouterAI, runComparisonAI, detectContradictionsAI, generateMemoAI } from './lib/openrouter';
import { getEmbedding, chunkText } from './lib/embeddings';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';

const prisma = new PrismaClient();
const connection = new IORedis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  maxRetriesPerRequest: null,
});

async function logSystem(action: string, details: any, documentId?: string) {
  try {
    await prisma.activityLog.create({
      data: {
        userId: null,
        documentId: documentId || null,
        action,
        details,
      },
    });
  } catch (e) {
    // Never fail jobs due to audit logging.
    console.error('[ActivityLog] Failed to write log', action, e);
  }
}

async function extractTextFromFile(filePath: string, mimetype: string): Promise<string> {
  if (mimetype === 'text/plain' || mimetype === 'text/csv' || filePath.endsWith('.txt')) {
    return fs.promises.readFile(filePath, 'utf-8');
  }
  if (mimetype === 'application/pdf' || filePath.endsWith('.pdf')) {
    try {
      const pdfParse = require('pdf-parse');
      const dataBuffer = await fs.promises.readFile(filePath);
      const data = await pdfParse(dataBuffer);
      return data.text;
    } catch (err) {
      return fs.promises.readFile(filePath, 'utf-8');
    }
  }
  return "Could not automatically parse text for " + mimetype;
}

async function runStructuredExtraction(documentId: string, text: string) {
  console.log(`[Extraction] Running structured extraction for ${documentId}...`);
  const prompt = `
    Extract structured intelligence from the following text. 
    Return a JSON object with:
    - entities: list of names and companies
    - dates: list of important dates and deadlines
    - metrics: list of prices, percentages, or key numbers
    - risks: list of potential risks or liabilities
    Format: { "entities": [], "dates": [], "metrics": [], "risks": [] }
  `;

  try {
    const result = await callOpenRouterAI([
      { role: 'system', content: 'You are an expert document analyst. Return only raw JSON.' },
      { role: 'user', content: prompt + "\n\nTEXT:\n" + text.slice(0, 10000) }
    ]);

    const data = JSON.parse(result.content.replace(/```json|```/g, ''));
    
    // Flatten and save as facts
    const facts = [
      ...(data.entities || []).map((e: string) => ({ fact: e, category: 'Entity' })),
      ...(data.dates || []).map((d: string) => ({ fact: d, category: 'Date' })),
      ...(data.metrics || []).map((m: string) => ({ fact: m, category: 'Metric' })),
      ...(data.risks || []).map((r: string) => ({ fact: r, category: 'Risk' })),
    ];

    for (const f of facts) {
      await prisma.extractedFact.create({
        data: { documentId, fact: f.fact, category: f.category }
      });
    }
  } catch (e) {
    console.error("Extraction failed", e);
  }
}

async function generateChunksAndEmbeddings(documentId: string, text: string) {
  console.log(`[Embeddings] Chunking and embedding for ${documentId}...`);
  const chunks = chunkText(text);
  
  for (let i = 0; i < chunks.length; i++) {
    const content = chunks[i];
    const vector = await getEmbedding(content);

    // Manual SQL for pgvector insertion
    await prisma.$executeRawUnsafe(
      `INSERT INTO "DocumentChunk" ("id", "documentId", "content", "index", "embedding") 
       VALUES ($1, $2, $3, $4, $5::vector)`,
      randomUUID(), documentId, content, i, `[${vector.join(',')}]`
    );
  }
}

async function main() {
  const parseWorker = new Worker('document-ingestion', async (job) => {
    const { documentId } = job.data;
    const doc = await prisma.document.findUnique({ where: { id: documentId } });
    if (!doc) return;

    await prisma.document.update({ where: { id: documentId }, data: { status: DocumentStatus.PROCESSING } });
    await logSystem('DOCUMENT_PROCESSING_STARTED', { documentId, workspaceId: doc.workspaceId, jobId: job.id }, documentId);

    try {
      const repoRoot = path.resolve(__dirname, '../../..');
      const docUrl = (doc.url || '').replace(/^\/+/, '');
      const filePath = path.join(repoRoot, 'apps', 'api', docUrl);
      const text = await extractTextFromFile(filePath, doc.mimetype);

      // 1. Versioning
      const lastVersion = await prisma.documentVersion.findFirst({
        where: { documentId },
        orderBy: { version: 'desc' },
        select: { version: true },
      });
      await prisma.documentVersion.create({ data: { documentId, version: (lastVersion?.version ?? 0) + 1, content: text } });
      await logSystem('DOCUMENT_VERSION_CREATED', { documentId, workspaceId: doc.workspaceId }, documentId);

      // 2. Summary
      const summary = await summarizeDocument(text.slice(0, 20000));
      await prisma.documentSummary.create({ data: { documentId, content: summary } });
      await logSystem('SUMMARY_GENERATED', { documentId, workspaceId: doc.workspaceId }, documentId);

      // 3. Extraction (Entities, Risks, etc)
      await runStructuredExtraction(documentId, text);
      await logSystem('FACTS_EXTRACTED', { documentId, workspaceId: doc.workspaceId }, documentId);

      // 4. Vectorization (Embeddings)
      await generateChunksAndEmbeddings(documentId, text);
      await logSystem('EMBEDDINGS_INDEXED', { documentId, workspaceId: doc.workspaceId }, documentId);

      await prisma.document.update({ where: { id: documentId }, data: { status: DocumentStatus.READY } });
      await logSystem('DOCUMENT_PROCESSING_COMPLETED', { documentId, workspaceId: doc.workspaceId, jobId: job.id }, documentId);
    } catch (err) {
      console.error(err);
      await prisma.document.update({ where: { id: documentId }, data: { status: DocumentStatus.FAILED } });
      await logSystem('DOCUMENT_PROCESSING_FAILED', { documentId, workspaceId: doc.workspaceId, jobId: job.id, error: String((err as any)?.message || err) }, documentId);
      throw err;
    }
  }, { connection });

  const comparisonWorker = new Worker('comparison-queue', async (job) => {
    const { comparisonRunId, documentIds } = job.data;
    console.log(`[Job ${job.id}] Starting comparison analysis for run ${comparisonRunId}`);

    try {
      const runMeta = await prisma.comparisonRun.findUnique({
        where: { id: comparisonRunId },
        select: { workspaceId: true },
      });
      await logSystem('COMPARISON_ANALYSIS_STARTED', {
        comparisonRunId,
        workspaceId: runMeta?.workspaceId,
        jobId: job.id,
        documentIds,
      });

      // 1. Fetch text for all documents
      const docs = await Promise.all(documentIds.map(async (id: string) => {
        const doc = await prisma.document.findUnique({ 
          where: { id },
          include: { versions: { orderBy: { createdAt: 'desc' }, take: 1 } }
        });
        return { 
          id, 
          title: doc?.title || 'Unknown', 
          text: doc?.versions[0]?.content || '' 
        };
      }));

      // 2. Run AI Comparison
      const items = await runComparisonAI(docs);
      for (const item of items) {
        await prisma.comparisonItem.create({
          data: {
            comparisonRunId,
            criteria: item.criteria,
            result: item.result,
            documentIds: item.documentIds
          }
        });
      }

      // 3. Detect Contradictions
      const contradictions = await detectContradictionsAI(docs);
      for (const c of contradictions) {
        await prisma.contradiction.create({
          data: {
            comparisonRunId,
            topic: c.topic,
            description: c.description,
            severity: c.severity,
            sourceAId: c.sourceAId,
            sourceBId: c.sourceBId,
          }
        });
      }

      await logSystem('CONTRADICTIONS_DETECTED', {
        comparisonRunId,
        workspaceId: runMeta?.workspaceId,
        count: contradictions.length,
      });
      console.log(`[Job ${job.id}] Comparison analysis finished for run ${comparisonRunId}`);
      await logSystem('COMPARISON_ANALYSIS_COMPLETED', { comparisonRunId, workspaceId: runMeta?.workspaceId, jobId: job.id });
    } catch (err) {
      console.error(`[Job ${job.id}] Comparison failed`, err);
      await logSystem('COMPARISON_ANALYSIS_FAILED', { comparisonRunId, jobId: job.id, error: String((err as any)?.message || err) });
      throw err;
    }
  }, { connection });

  const memosWorker = new Worker('memos-queue', async (job) => {
    const { memoId, comparisonRunId } = job.data;
    console.log(`[Job ${job.id}] Starting memo synthesis for ID ${memoId}`);

    try {
      const run = await prisma.comparisonRun.findUnique({
        where: { id: comparisonRunId },
        include: { items: true, contradictions: true }
      });
      if (!run) return;

      const memo = await prisma.decisionMemo.findUnique({ where: { id: memoId } });
      if (!memo) return;

      await logSystem('MEMO_GENERATION_STARTED', { memoId, comparisonRunId, workspaceId: memo.workspaceId, jobId: job.id });
      const content = await generateMemoAI(memo.title, run.items, run.contradictions);
      
      await prisma.decisionMemo.update({
        where: { id: memoId },
        data: { content }
      });

      console.log(`[Job ${job.id}] Memo synthesis finished for ID ${memoId}`);
      await logSystem('MEMO_GENERATED', { memoId, comparisonRunId, workspaceId: memo.workspaceId, jobId: job.id });
    } catch (err) {
      console.error(`[Job ${job.id}] Memo synthesis failed`, err);
      await logSystem('MEMO_GENERATION_FAILED', { memoId, comparisonRunId, jobId: job.id, error: String((err as any)?.message || err) });
      throw err;
    }
  }, { connection });
}

main().catch(console.error);
