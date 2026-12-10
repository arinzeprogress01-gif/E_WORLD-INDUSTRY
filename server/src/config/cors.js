
import { config } from "./app.config.js";
import AppError from "../utils/AppError.js";

export const corsOptions = {
    origin(origin, callback) {
        if (!origin || config.clientOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(
            new AppError(
                "Origin is not permitted by the CORS policy.",
                403,
                "UNTRUSTED_ORIGIN"
            )
        );
    },

    credentials: true,

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS",
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "X-CSRF-Token",
    ],
};
