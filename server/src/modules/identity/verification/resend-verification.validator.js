import { z } from "zod";

export const resendVerificationSchema = z.object({
    email: z
        .string()
        .trim()
        .toLowerCase()
        .email("A valid email address is required.")
        .max(254),
});