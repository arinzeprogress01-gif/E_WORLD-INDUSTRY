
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