import { config } from "../config/app.config.js";
import AppError from "../utils/AppError.js";

export function requireTrustedOrigin(req, res, next) {
    const origin = req.get("Origin");

    if (!origin || !config.clientOrigins.includes(origin)) {
        return next(
            new AppError(
                "This request origin is not permitted.",
                403,
                "UNTRUSTED_ORIGIN"
            )
        );
    }

    next();
}