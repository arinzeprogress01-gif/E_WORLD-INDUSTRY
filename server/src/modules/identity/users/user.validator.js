import { z } from "zod";
import {
    TERMS_VERSION,
    PRIVACY_POLICY_VERSION,
} from "../../legal/legal-versions.js";

const legalAcceptanceSchema = z.object({
    accepted: z.literal(true),

    termsVersion: z.literal(TERMS_VERSION),

    privacyVersion: z.literal(PRIVACY_POLICY_VERSION),
});

export const registerUserSchema = z
    .object({
        email: z
            .string()
            .trim()
            .email()
            .max(254)
            .transform((value) => value.toLowerCase()),

        username: z
            .string()
            .trim()
            .toLowerCase()
            .min(3)
            .max(30)
            .regex(
                /^[a-z0-9_]+$/,
                "Username can only contain letters, numbers and underscores."
            ),

        displayName: z
            .string()
            .trim()
            .min(2)
            .max(60),

        password: z
            .string()
            .min(12, "Password must contain at least 12 characters.")
            .refine(
                (value) => Buffer.byteLength(value, "utf8") <= 72,
                "Password must not exceed 72 bytes."
            ),

        confirmPassword: z.string(),

        accountType: z
            .enum(["personal", "organization"])
            .default("personal"),

        legalAcceptance: legalAcceptanceSchema,
    })
    .refine(
        (data) => data.password === data.confirmPassword,
        {
            message: "Passwords do not match.",
            path: ["confirmPassword"],
        }
    );