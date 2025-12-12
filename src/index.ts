import express from "express";
import cors from "cors";
import { config } from "./config";
import { connectDatabase } from "./lib/prisma";
import { setupSwagger } from "./config/swagger";
import { errorHandler } from "./middleware/errorHandler";

// Routes
import authRoutes from "./routes/auth.routes";
import boardRoutes from "./routes/board.routes";
import columnRoutes from "./routes/column.routes";
import cardRoutes from "./routes/card.routes";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use("/auth", authRoutes);
app.use("/boards", boardRoutes);
app.use("/", columnRoutes); // Includes /boards/:boardId/columns and /columns/:id
app.use("/", cardRoutes); // Includes /cards and /queues/:queueId/status

// Swagger Documentation
setupSwagger(app);

// Error Handler (must be last)
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    await connectDatabase();

    app.listen(config.port, () => {
      console.log(`Server running on port ${config.port}`);
      console.log(`API Documentation: http://localhost:${config.port}/docs`);
      console.log(`Health check: http://localhost:${config.port}/health`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received, shutting down gracefully...");
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("SIGINT received, shutting down gracefully...");
  process.exit(0);
});

export default app;
