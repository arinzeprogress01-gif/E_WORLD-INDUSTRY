
import {
  getHealthStatus,
  getReadinessStatus,
} from "../services/health.service.js";

export function checkHealth(req, res) {
  return res.status(200).json({
    success: true,
    ...getHealthStatus(),
  });
}

export function checkReadiness(req, res) {
  const result = getReadinessStatus();

  return res.status(
    result.status === "ready" ? 200 : 503
  ).json({
    success: result.status === "ready",
    ...result,
  });
}