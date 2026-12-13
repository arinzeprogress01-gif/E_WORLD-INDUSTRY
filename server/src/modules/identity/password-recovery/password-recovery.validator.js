
import { z } from "zod";

const passwordSchema = z
    .string()
    .min(12, "Password must contain at least 12 characters.")
    .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        "Password must not exceed 72 bytes."
    );

export const forgotPasswordSchema = z.object({
    email: z
        .string()
        .trim()
        .toLowerCase()
        .email("A valid email address is required.")
        .max(254),
});

export const resetPasswordSchema = z.object({
    token: z
        .string()
        .regex(/^[A-Za-z0-9_-]{64}$/, "Invalid password reset token."),

    password: passwordSchema,

    confirmPassword: z.string(),
}).refine(
    (data) => data.password === data.confirmPassword,
    {
        message: "Passwords do not match.",
        path: ["confirmPassword"],
    }
);
