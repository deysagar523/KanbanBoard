import dotenv from "dotenv";
dotenv.config();

import { createCardWorker } from "../lib/queue";
import { connectDatabase } from "../lib/prisma";

const startWorker = async () => {
  try {
    await connectDatabase();

    const worker = createCardWorker();

    console.log("🔧 Card enrichment worker started");

    worker.on("completed", (job) => {
      console.log(`Job ${job.id} completed successfully`);
    });

    worker.on("failed", (job, err) => {
      console.error(`Job ${job?.id} failed:`, err.message);
    });

    worker.on("error", (err) => {
      console.error("Worker error:", err);
    });

    // Graceful shutdown
    const shutdown = async () => {
      console.log("Shutting down worker...");
      await worker.close();
      process.exit(0);
    };

    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
  } catch (error) {
    console.error("Failed to start worker:", error);
    process.exit(1);
  }
};

startWorker();
