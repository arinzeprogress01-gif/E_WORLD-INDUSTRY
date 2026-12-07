
import { config } from "../config/app.config.js";

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = error.statusCode || 500;

  const response = {
    success: false,
    requestId: req.requestId,
    error: {
      code: error.code || "INTERNAL_ERROR",
      message:
        statusCode >= 500 && config.isProduction
          ? "An unexpected server error occurred."
          : error.message || "Something went wrong.",
    },
  };

  if (!config.isProduction) {
    response.error.stack = error.stack;
  }

  if (statusCode >= 500) {
    console.error({
      requestId: req.requestId,
      message: error.message,
      stack: error.stack,
    });
  }

  return res.status(statusCode).json(response);
}