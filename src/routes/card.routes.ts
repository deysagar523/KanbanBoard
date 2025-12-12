import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { createCardEnrichmentJob } from "../lib/queue";
import { publicRateLimiter } from "../middleware/rateLimiter";
import { authenticate, AuthRequest } from "../middleware/authenticate";

const router = Router();

const createCardSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  columnId: z.string().uuid(),
  ttl: z.number().int().positive().optional().default(60000), // 60 seconds default
});

/**
 * @swagger
 * /cards:
 *   post:
 *     summary: Create a new card (public endpoint with idempotency)
 *     tags: [Cards]
 *     parameters:
 *       - in: header
 *         name: Idempotency-Key
 *         schema:
 *           type: string
 *         required: false
 *         description: Unique key to ensure idempotent requests
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - columnId
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               columnId:
 *                 type: string
 *               ttl:
 *                 type: integer
 *                 description: TTL in milliseconds (default 60000)
 *     responses:
 *       201:
 *         description: Card created successfully
 *       429:
 *         description: Rate limit exceeded
 */
router.post(
  "/cards",
  publicRateLimiter,
  async (req: Request, res: Response) => {
    try {
      const { title, description, columnId, ttl } = createCardSchema.parse(
        req.body
      );
      const idempotencyKey = req.headers["idempotency-key"] as string;

      // Check idempotency key
      if (idempotencyKey) {
        const existing = await prisma.idempotencyKey.findUnique({
          where: { key: idempotencyKey },
        });

        if (existing) {
          // Return cached response
          const cachedResponse = JSON.parse(existing.response);
          res.status(200).json(cachedResponse);
          return;
        }
      }

      // Verify column exists
      const column = await prisma.column.findFirst({
        where: { id: columnId, deletedAt: null },
      });

      if (!column) {
        res
          .status(404)
          .json({ error: "Not Found", message: "Column not found" });
        return;
      }

      // Create card and task in transaction
      const result = await prisma.$transaction(async (tx) => {
        const card = await tx.card.create({
          data: {
            title,
            description,
            columnId,
          },
        });

        const task = await tx.task.create({
          data: {
            cardId: card.id,
            queueId: `queue-${card.id}`,
            ttlMs: ttl,
            state: "QUEUED",
          },
        });

        return { card, task };
      });

      // Enqueue background job
      await createCardEnrichmentJob(result.card.id, result.task.id, ttl);

      const response = {
        cardId: result.card.id,
        queueId: result.task.queueId,
        queueStatus: "queued",
        ttl,
        card: result.card,
      };

      // Store idempotency response (expires in 24 hours)
      if (idempotencyKey) {
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await prisma.idempotencyKey.create({
          data: {
            key: idempotencyKey,
            response: JSON.stringify(response),
            expiresAt,
          },
        });
      }

      res.status(201).json(response);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res
          .status(422)
          .json({ error: "ValidationError", details: error.errors });
        return;
      }
      throw error;
    }
  }
);

/**
 * @swagger
 * /queues/{queueId}/status:
 *   get:
 *     summary: Get queue status with progress information
 *     tags: [Queue]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: queueId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Queue status with phase, percent, and ETA
 */
router.get(
  "/queues/:queueId/status",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const { queueId } = req.params;

      const task = await prisma.task.findUnique({
        where: { queueId },
        include: {
          card: true,
        },
      });

      if (!task) {
        res
          .status(404)
          .json({ error: "Not Found", message: "Queue task not found" });
        return;
      }

      const now = Date.now();
      const enqueuedAt = task.enqueuedAt.getTime();
      const elapsed = now - enqueuedAt;
      const ttlMs = task.ttlMs;

      let phase: string;
      let percent: number;
      let etaSeconds: number;

      if (
        task.state === "COMPLETED" ||
        task.state === "FAILED" ||
        task.state === "TIMED_OUT"
      ) {
        phase = "completed";
        percent = 100;
        etaSeconds = 0;
      } else {
        // Check if timed out first
        if (elapsed > ttlMs) {
          const updatedTask = await prisma.task.update({
            where: { id: task.id },
            data: { state: "TIMED_OUT", completedAt: new Date() },
          });
          task.state = updatedTask.state;
          task.completedAt = updatedTask.completedAt;
          phase = "completed";
          percent = 100;
          etaSeconds = 0;
        } else {
          const percentOfTTL = (elapsed / ttlMs) * 100;

          if (percentOfTTL < 5) {
            phase = "starting";
            percent = percentOfTTL;
          } else if (percentOfTTL < 95) {
            phase = "running";
            percent = percentOfTTL;
          } else {
            phase = "ending";
            percent = Math.min(percentOfTTL, 100);
          }

          // Calculate ETA
          const remainingMs = Math.max(0, ttlMs - elapsed);
          etaSeconds = Math.ceil(remainingMs / 1000);
        }
      }

      res.json({
        queueId: task.queueId,
        cardId: task.cardId,
        state: task.state,
        phase,
        percent: Math.round(percent * 100) / 100,
        etaSeconds,
        enqueuedAt: task.enqueuedAt,
        startedAt: task.startedAt,
        completedAt: task.completedAt,
        ttlMs: task.ttlMs,
      });
    } catch (error) {
      throw error;
    }
  }
);

export default router;
