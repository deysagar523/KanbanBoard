import { Router, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { authenticate, AuthRequest } from "../middleware/authenticate";
import { requireRole } from "../middleware/authorize";

const router = Router();

const createBoardSchema = z.object({
  title: z.string().min(1).max(255),
});

const updateBoardSchema = z.object({
  title: z.string().min(1).max(255).optional(),
});

/**
 * @swagger
 * /boards:
 *   post:
 *     summary: Create a new board
 *     tags: [Boards]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *     responses:
 *       201:
 *         description: Board created successfully
 *       401:
 *         description: Unauthorized
 */
router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { title } = createBoardSchema.parse(req.body);

    const board = await prisma.board.create({
      data: {
        title,
        ownerId: req.user!.userId,
      },
      include: {
        owner: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    res.status(201).json(board);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(422).json({ error: "ValidationError", details: error.errors });
      return;
    }
    throw error;
  }
});

/**
 * @swagger
 * /boards:
 *   get:
 *     summary: Get all boards accessible to the user
 *     tags: [Boards]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of boards
 */
router.get("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const userRole = req.user!.role;

    let boards;

    if (userRole === "ADMIN") {
      // Admins can see all boards
      boards = await prisma.board.findMany({
        where: { deletedAt: null },
        include: {
          owner: {
            select: { id: true, email: true, role: true },
          },
          _count: {
            select: { columns: true, members: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      // Members see only boards they own or are members of
      boards = await prisma.board.findMany({
        where: {
          deletedAt: null,
          OR: [{ ownerId: userId }, { members: { some: { userId } } }],
        },
        include: {
          owner: {
            select: { id: true, email: true, role: true },
          },
          _count: {
            select: { columns: true, members: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    res.json(boards);
  } catch (error) {
    throw error;
  }
});

/**
 * @swagger
 * /boards/{id}:
 *   get:
 *     summary: Get a specific board
 *     tags: [Boards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Board details
 *       404:
 *         description: Board not found
 */
router.get("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;
    const userRole = req.user!.role;

    const board = await prisma.board.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        owner: {
          select: { id: true, email: true, role: true },
        },
        members: {
          include: {
            board: {
              select: { id: true, email: true },
            },
          },
        },
        columns: {
          where: { deletedAt: null },
          orderBy: { position: "asc" },
          include: {
            _count: {
              select: { cards: true },
            },
          },
        },
      },
    });

    if (!board) {
      res.status(404).json({ error: "Not Found", message: "Board not found" });
      return;
    }

    // Check access permissions
    if (userRole !== "ADMIN") {
      const isMember = board.members.some((m) => m.userId === userId);
      const isOwner = board.ownerId === userId;

      if (!isOwner && !isMember) {
        res.status(403).json({ error: "Forbidden", message: "Access denied" });
        return;
      }
    }

    res.json(board);
  } catch (error) {
    throw error;
  }
});

/**
 * @swagger
 * /boards/{id}:
 *   patch:
 *     summary: Update a board
 *     tags: [Boards]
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
 *     responses:
 *       200:
 *         description: Board updated successfully
 */
router.patch("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;
    const userRole = req.user!.role;
    const data = updateBoardSchema.parse(req.body);

    const board = await prisma.board.findFirst({
      where: { id, deletedAt: null },
      include: { members: true },
    });

    if (!board) {
      res.status(404).json({ error: "Not Found", message: "Board not found" });
      return;
    }

    // Check permissions
    if (userRole === "MEMBER") {
      res
        .status(403)
        .json({ error: "Forbidden", message: "Members have read-only access" });
      return;
    }

    if (userRole !== "ADMIN" && board.ownerId !== userId) {
      res
        .status(403)
        .json({ error: "Forbidden", message: "Only board owner can update" });
      return;
    }

    const updatedBoard = await prisma.board.update({
      where: { id },
      data,
      include: {
        owner: {
          select: { id: true, email: true, role: true },
        },
      },
    });

    res.json(updatedBoard);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(422).json({ error: "ValidationError", details: error.errors });
      return;
    }
    throw error;
  }
});

/**
 * @swagger
 * /boards/{id}:
 *   delete:
 *     summary: Soft delete a board
 *     tags: [Boards]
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
 *         description: Board deleted successfully
 */
router.delete("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;
    const userRole = req.user!.role;

    const board = await prisma.board.findFirst({
      where: { id, deletedAt: null },
    });

    if (!board) {
      res.status(404).json({ error: "Not Found", message: "Board not found" });
      return;
    }

    // Check permissions
    if (userRole === "MEMBER") {
      res
        .status(403)
        .json({ error: "Forbidden", message: "Members cannot delete boards" });
      return;
    }

    if (userRole !== "ADMIN" && board.ownerId !== userId) {
      res
        .status(403)
        .json({ error: "Forbidden", message: "Only board owner can delete" });
      return;
    }

    // Soft delete
    await prisma.board.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    res.status(204).send();
  } catch (error) {
    throw error;
  }
});

export default router;
