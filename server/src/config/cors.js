
import { config } from "./app.config.js";
import AppError from "../utils/AppError.js";

export const corsOptions = {
  origin(origin, callback) {
    // Allow requests without an Origin header, such as server-to-server calls.
    if (!origin || config.clientOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(
      new AppError("Origin is not permitted by the CORS policy.", 403)
    );
  },

  credentials: true,

  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "X-CSRF-Token",
  ],
};