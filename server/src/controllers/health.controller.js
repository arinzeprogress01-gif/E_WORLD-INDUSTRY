import { getHealthStatus } from "../services/health.service.js";

export const checkHealth = (req, res) => {
    res.status(200).json({
        success: true,
        ...getHealthStatus(),
    });
};