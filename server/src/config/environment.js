
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const mongoUriSchema = z
    .string()
    .min(1)
    .refine(
        (value) =>
            value.startsWith("mongodb://") ||
            value.startsWith("mongodb+srv://"),
        "Must be a valid MongoDB connection string"
    );

const optionalEnvironmentString = z.preprocess(
    (value) =>
        typeof value === "string" && value.trim() === ""
            ? undefined
            : value,
    z.string().optional()
);

const environmentSchema = z.object({
    NODE_ENV: z
        .enum(["development", "production", "test"])
        .default("development"),

    PORT: z.coerce.number().int().min(1).max(65535).default(5000),

    CLIENT_URL: z
        .string()
        .min(1)
        .default("http://localhost:5173"),

    MONGODB_URI: mongoUriSchema,

    MONGODB_TEST_URI: mongoUriSchema.optional(),

    ACCESS_TOKEN_SECRET: z
        .string()
        .min(64, "Access token secret must contain at least 64 characters.")
        .regex(
            /^[A-Za-z0-9_-]+$/,
            "Access token secret must be base64url encoded."
        ),

    ACCESS_TOKEN_TTL: z.string().default("15m"),

    REFRESH_TOKEN_TTL_DAYS: z.coerce
        .number()
        .int()
        .min(1)
        .max(90)
        .default(30),

    EMAIL_PROVIDER: z
        .enum(["development-mailbox", "mailtrap", "resend"])
        .optional(),

    RESEND_API_KEY: optionalEnvironmentString,

    SANDBOX_HOST: optionalEnvironmentString,

    SANDBOX_PORT: z.preprocess(
        (value) =>
            typeof value === "string" && value.trim() === ""
                ? undefined
                : value,
        z.coerce.number().int().min(1).max(65535).optional()
    ),

    SANDBOX_USERNAME: optionalEnvironmentString,

    SANDBOX_PASSWORD: optionalEnvironmentString,

    EMAIL_FROM: optionalEnvironmentString,

    TRUSTED_ISSUER_USER_IDS: optionalEnvironmentString,
});

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
    console.error("Invalid environment configuration:");

    for (const issue of result.error.issues) {
        console.error(`- ${issue.path.join(".")}: ${issue.message}`);
    }

    process.exit(1);
}

export const environment = result.data;
