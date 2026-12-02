import express from "express";
import cors from "cors";

import { config } from "./config/app.config.js";
import healthRoutes from "./routes/health.routes.js";

const app = express();

// Middlewares
app.use(cors({
    origin: config.clientUrl,
}));

app.use(express.json());

// Root endpoint
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "E-World API is running",
        version: "1.0.0",
    });
});

// API routes
app.use("/api/health", healthRoutes);

export default app;