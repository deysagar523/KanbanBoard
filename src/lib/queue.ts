import { Queue, Worker, Job } from "bullmq";
import { redis, isRedisAvailable } from "./redis";
import { prisma } from "./prisma";

export interface CardEnrichmentJob {
  cardId: string;
  taskId: string;
  ttlMs: number;
}

let cardQueue: Queue<CardEnrichmentJob> | null = null;

// Only create queue if Redis is available
if (redis) {
  try {
    cardQueue = new Queue<CardEnrichmentJob>("card-enrichment", {
      connection: redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 2000, // 2s, 4s, 8s
        },
        removeOnComplete: {
          count: 100,
          age: 3600, // Keep completed jobs for 1 hour
        },
        removeOnFail: {
          count: 100,
        },
      },
    });
  } catch (error) {
    console.warn("Failed to create queue - Redis not available");
  }
}

export const createCardEnrichmentJob = async (
  cardId: string,
  taskId: string,
  ttlMs: number
): Promise<string | null> => {
  if (!cardQueue || !isRedisAvailable()) {
    console.warn("Queue not available - card will remain in QUEUED state");
    return null;
  }

  try {
    const job = await cardQueue.add(
      "enrich-card",
      { cardId, taskId, ttlMs },
      {
        jobId: taskId,
        removeOnComplete: false,
        removeOnFail: false,
      }
    );
    return job.id!;
  } catch (error) {
    console.warn("Failed to enqueue job:", error);
    return null;
  }
};

// This will be used in a separate worker process
export const createCardWorker = () => {
  if (!redis) {
    throw new Error("Redis not available - worker cannot be created");
  }

  return new Worker<CardEnrichmentJob>(
    "card-enrichment",
    async (job: Job<CardEnrichmentJob>) => {
      const { cardId, taskId, ttlMs } = job.data;

      console.log(`🔄 Processing card ${cardId}, task ${taskId}`);

      // Update task state to PROCESSING
      await prisma.task.update({
        where: { id: taskId },
        data: { state: "PROCESSING", startedAt: new Date() },
      });

      try {
        // Simulate enrichment process (tagging, sentiment analysis, notifications, etc.)
        // In a real scenario, this would call external APIs or perform complex operations
        await simulateEnrichment(ttlMs);

        // Update task state to COMPLETED
        await prisma.task.update({
          where: { id: taskId },
          data: { state: "COMPLETED", completedAt: new Date() },
        });

        console.log(`Completed card ${cardId}, task ${taskId}`);
      } catch (error) {
        console.error(`Failed to process card ${cardId}:`, error);

        // Update task state to FAILED
        await prisma.task.update({
          where: { id: taskId },
          data: { state: "FAILED", completedAt: new Date() },
        });

        throw error;
      }
    },
    {
      connection: redis,
      concurrency: 5,
      limiter: {
        max: 10,
        duration: 1000, // 10 jobs per second
      },
    }
  );
};

// Simulate enrichment with random duration
async function simulateEnrichment(ttlMs: number): Promise<void> {
  // Simulate work that takes 20-80% of TTL
  const processingTime = Math.floor(ttlMs * (0.2 + Math.random() * 0.6));
  await new Promise((resolve) => setTimeout(resolve, processingTime));
}
