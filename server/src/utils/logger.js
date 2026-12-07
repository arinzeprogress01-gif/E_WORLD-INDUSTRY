
const sensitivePaths = ["/favicon.ico"];

function write(level, message, metadata = {}) {
    const entry = {
        timestamp: new Date().toISOString(),
        level,
        message,
        ...metadata,
    };

    const output = JSON.stringify(entry);

    if (level === "error") {
        console.error(output);
        return;
    }

    if (level === "warn") {
        console.warn(output);
        return;
    }

    console.log(output);
}

export const logger = {
    info: (message, metadata) => write("info", message, metadata),
    warn: (message, metadata) => write("warn", message, metadata),
    error: (message, metadata) => write("error", message, metadata),
};

export function requestLogger(req, res, next) {
    const startedAt = process.hrtime.bigint();
    const requestPath = req.originalUrl.split("?")[0];

    res.on("finish", () => {
        if (sensitivePaths.includes(requestPath)) return;

        const durationMs =
            Number(process.hrtime.bigint() - startedAt) / 1_000_000;

        logger.info("HTTP request completed", {
            requestId: req.requestId,
            method: req.method,
            path: requestPath,
            statusCode: res.statusCode,
            durationMs: Number(durationMs.toFixed(2)),
        });
    });

    next();
}
