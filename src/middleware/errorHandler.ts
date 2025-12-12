import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error("Error:", err);

  if (err instanceof ZodError) {
    res.status(422).json({
      error: "ValidationError",
      message: "Invalid request data",
      details: err.errors,
    });
    return;
  }

  if (err.name === "JsonWebTokenError") {
    res.status(401).json({
      error: "Unauthorized",
      message: "Invalid token",
    });
    return;
  }

  if (err.name === "TokenExpiredError") {
    res.status(401).json({
      error: "Unauthorized",
      message: "Token expired",
    });
    return;
  }

  res.status(500).json({
    error: "Internal Server Error",
    message:
      process.env.NODE_ENV === "development"
        ? err.message
        : "Something went wrong",
  });
};
