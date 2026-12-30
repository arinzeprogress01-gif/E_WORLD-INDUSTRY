
import { config } from "./app.config.js";

export const corsOptions = {
    origin(origin, callback) {
        // Allow requests without an Origin header, such as server-to-server
        // requests and local command-line health checks.
        if (!origin || config.clientOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(
            new Error(`Origin not allowed by CORS: ${origin}`)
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
        "X-Request-ID",
    ],

    optionsSuccessStatus: 204,
};
