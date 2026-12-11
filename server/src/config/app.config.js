
import { environment } from "./environment.js";

export const config = {
    port: environment.PORT,
    nodeEnv: environment.NODE_ENV,
    isProduction: environment.NODE_ENV === "production",

    clientUrl: environment.CLIENT_URL,

    clientOrigins: environment.CLIENT_URL
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),

    mongoUri: environment.MONGODB_URI,
    mongoTestUri: environment.MONGODB_TEST_URI,

    accessTokenSecret: Buffer.from(
        environment.ACCESS_TOKEN_SECRET,
        "base64url"
    ),

    accessTokenTtl: environment.ACCESS_TOKEN_TTL,

    refreshTokenTtlDays: environment.REFRESH_TOKEN_TTL_DAYS,

    emailProvider:
        environment.EMAIL_PROVIDER ??
        (environment.NODE_ENV === "production"
            ? "resend"
            : "development-mailbox"),

    resendApiKey: environment.RESEND_API_KEY,
    emailFrom: environment.EMAIL_FROM,
};
