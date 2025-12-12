import { Router, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { authenticate, AuthRequest } from "../middleware/authenticate";

const router = Router();

const createColumnSchema = z.object({
  title: z.string().min(1).max(255),
  position: z.number().int().min(0),
});

const updateColumnSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  position: z.number().int().min(0).optional(),
});

/**
 * @swagger
 * /boards/{boardId}/columns:
 *   post:
 *     summary: Create a new column in a board
 *     tags: [Columns]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: boardId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - position
 *             properties:
 *               title:
 *                 type: string
 *               position:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Column created successfully
 */
router.post(
  "/boards/:boardId/columns",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const { boardId } = req.params;
      const { title, position } = createColumnSchema.parse(req.body);
      const userId = req.user!.userId;
      const userRole = req.user!.role;

      const board = await prisma.board.findFirst({
        where: { id: boardId, deletedAt: null },
        include: { members: true },
      });

      if (!board) {
        res
          .status(404)
          .json({ error: "Not Found", message: "Board not found" });
        return;
      }

      // Check permissions
      if (userRole === "MEMBER") {
        res
          .status(403)
          .json({
            error: "Forbidden",
            message: "Members have read-only access",
          });
        return;
      }

      if (userRole !== "ADMIN") {
        const isMember = board.members.some((m) => m.userId === userId);
        const isOwner = board.ownerId === userId;

        if (!isOwner && !isMember) {
          res
            .status(403)
            .json({ error: "Forbidden", message: "Access denied" });
          return;
        }
      }

      const column = await prisma.column.create({
        data: {
          title,
          position,
          boardId,
        },
        include: {
          _count: {
            select: { cards: true },
          },
        },
      });

      res.status(201).json(column);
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
 * /columns/{id}:
 *   patch:
 *     summary: Update a column
 *     tags: [Columns]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               position:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Column updated successfully
 */
router.patch(
  "/columns/:id",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const data = updateColumnSchema.parse(req.body);
      const userId = req.user!.userId;
      const userRole = req.user!.role;

      const column = await prisma.column.findFirst({
        where: { id, deletedAt: null },
        include: {
          board: {
            include: { members: true },
          },
        },
      });

      if (!column) {
        res
          .status(404)
          .json({ error: "Not Found", message: "Column not found" });
        return;
      }

      // Check permissions
      if (userRole === "MEMBER") {
        res
          .status(403)
          .json({
            error: "Forbidden",
            message: "Members have read-only access",
          });
        return;
      }

      if (userRole !== "ADMIN") {
        const isMember = column.board.members.some((m) => m.userId === userId);
        const isOwner = column.board.ownerId === userId;

        if (!isOwner && !isMember) {
          res
            .status(403)
            .json({ error: "Forbidden", message: "Access denied" });
          return;
        }
      }

      const updatedColumn = await prisma.column.update({
        where: { id },
        data,
        include: {
          _count: {
            select: { cards: true },
          },
        },
      });

      res.json(updatedColumn);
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
 * /columns/{id}:
 *   delete:
 *     summary: Soft delete a column
 *     tags: [Columns]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Column deleted successfully
 */
router.delete(
  "/columns/:id",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const userId = req.user!.userId;
      const userRole = req.user!.role;

      const column = await prisma.column.findFirst({
        where: { id, deletedAt: null },
        include: {
          board: {
            include: { members: true },
          },
        },
      });

      if (!column) {
        res
          .status(404)
          .json({ error: "Not Found", message: "Column not found" });
        return;
      }

      // Check permissions
      if (userRole === "MEMBER") {
        res
          .status(403)
          .json({
            error: "Forbidden",
            message: "Members cannot delete columns",
          });
        return;
      }

      if (userRole !== "ADMIN") {
        const isMember = column.board.members.some((m) => m.userId === userId);
        const isOwner = column.board.ownerId === userId;

        if (!isOwner && !isMember) {
          res
            .status(403)
            .json({ error: "Forbidden", message: "Access denied" });
          return;
        }
      }

      // Soft delete
      await prisma.column.update({
        where: { id },
        data: { deletedAt: new Date() },
      });

      res.status(204).send();
    } catch (error) {
      throw error;
    }
  }
);

export default router;
