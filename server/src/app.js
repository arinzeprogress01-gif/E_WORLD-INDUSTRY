import express from "express";
import cors from "cors";

import { config } from "./config/app.config.js";
import { corsOptions } from "./config/cors.js";
import { securityMiddleware } from "./config/security.js";
import { requestId } from "./middleware/requestId.js";
import { requestLogger } from "./utils/logger.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";

import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import developmentMailboxRoutes from "./routes/development-mailbox.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import socialRoutes from "./routes/social.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import nexusRoutes from "./routes/nexus.routes.js";
import trustRoutes from "./routes/trust.routes.js";

const app = express();

if (config.isProduction) app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(requestId);
app.use(requestLogger);
app.use(cors(corsOptions));
app.use(securityMiddleware);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

app.get("/", (req, res) => res.status(200).json({
  success: true,
  message: "Welcome to E-WORLD API",
  version: "1.0.0",
  requestId: req.requestId,
}));

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/social", socialRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/nexus", nexusRoutes);
app.use("/api/safesign", trustRoutes);
if (!config.isProduction) app.use("/api/dev/mailbox", developmentMailboxRoutes);

app.use(notFound);
app.use(errorHandler);
export default app;
