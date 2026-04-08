import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StatusService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('document-ingestion') private ingestionQueue: Queue,
    @InjectQueue('comparison-queue') private comparisonQueue: Queue,
    @InjectQueue('memos-queue') private memosQueue: Queue
  ) {}

  private async queueSnapshot(queue: Queue) {
    const [counts, jobs] = await Promise.all([
      queue.getJobCounts('waiting', 'active', 'failed', 'completed', 'delayed'),
      queue.getJobs(['failed'], 0, 10, true),
    ]);
    return {
      name: queue.name,
      counts,
      recentFailed: jobs.map((j) => ({
        id: j.id,
        name: j.name,
        failedReason: j.failedReason,
        timestamp: j.timestamp,
        attemptsMade: j.attemptsMade,
      })),
    };
  }

  async getStatus() {
    const startedAt = Date.now();
    const redisPing = async () => {
      // Use BullMQ's underlying Redis connection (ioredis) without adding a new dependency.
      const client = await this.ingestionQueue.client;
      const res = await client.ping();
      return res === 'PONG';
    };

    const [dbOk, redisOk, queues] = await Promise.all([
      this.prisma
        .$queryRaw`SELECT 1`
        .then(() => true)
        .catch(() => false),
      redisPing().catch(() => false),
      Promise.all([
        this.queueSnapshot(this.ingestionQueue),
        this.queueSnapshot(this.comparisonQueue),
        this.queueSnapshot(this.memosQueue),
      ]),
    ]);

    return {
      status: dbOk && redisOk ? 'ok' : 'degraded',
      db: dbOk ? 'connected' : 'disconnected',
      redis: redisOk ? 'connected' : 'disconnected',
      queues,
      measuredInMs: Date.now() - startedAt,
    };
  }
}

