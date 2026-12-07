
import { getDatabaseStatus } from "../config/database.js";

export function getHealthStatus() {
  return {
    status: "healthy",
    service: "e-world-api",
    timestamp: new Date().toISOString(),
  };
}

export function getReadinessStatus() {
  const database = getDatabaseStatus();
  const ready = database === "connected";

  return {
    status: ready ? "ready" : "not_ready",
    service: "e-world-api",
    database,
    timestamp: new Date().toISOString(),
  };
}