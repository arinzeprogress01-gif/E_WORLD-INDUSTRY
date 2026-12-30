
import { environment } from "./environment.js";

const isTest = environment.NODE_ENV === "test";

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

    emailProvider: isTest
        ? "development-mailbox"
        : environment.EMAIL_PROVIDER ??
          (environment.NODE_ENV === "production"
              ? "mailtrap"
              : "development-mailbox"),

    resendApiKey: environment.RESEND_API_KEY,

    mailtrapHost: environment.SANDBOX_HOST,
    mailtrapPort: environment.SANDBOX_PORT ?? 2525,
    mailtrapUsername: environment.SANDBOX_USERNAME,
    mailtrapPassword: environment.SANDBOX_PASSWORD,

    emailFrom: environment.EMAIL_FROM,

    trustedIssuerUserIds: (environment.TRUSTED_ISSUER_USER_IDS || "").split(",").map(value => value.trim()).filter(Boolean),
};
