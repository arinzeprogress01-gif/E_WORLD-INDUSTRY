import { z } from "zod";

export const verifyEmailSchema = z.object({
    token: z
        .string()
        .regex(
            /^[A-Za-z0-9_-]{64}$/,
            "A valid verification token is required."
        ),
});

export const resendVerificationEmailSchema = z.object({
    email: z
        .string()
        .trim()
        .email("A valid email address is required.")
        .max(254)
        .toLowerCase(),
});