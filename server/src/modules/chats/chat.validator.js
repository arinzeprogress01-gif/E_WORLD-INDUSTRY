import { z } from "zod";
const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const attachment = z.object({
  kind: z.enum(["image", "video", "audio", "document"]),
  assetId: z.string().trim().min(1).max(160),
  fileName: z.string().trim().max(180).optional().default(""),
  mimeType: z.string().trim().max(120).optional().default(""),
  sizeBytes: z.number().int().min(0).max(50 * 1024 * 1024).optional().default(0),
  url: z.string().url().max(2048).refine(value => { try { const parsed = new URL(value); return parsed.protocol === "https:" && (parsed.hostname === "res.cloudinary.com" || parsed.hostname.endsWith(".cloudinary.com")); } catch { return false; } }, "Attachment URL must be an approved HTTPS media URL."),
}).strict();
export const createConversationSchema = z.object({
  kind: z.enum(["direct", "group", "room"]),
  participantIds: z.array(objectId).min(1).max(100),
  title: z.string().trim().max(100).optional().default(""),
}).strict();
export const sendMessageSchema = z.object({
  text: z.string().trim().max(5000).optional().default(""),
  attachments: z.array(attachment).max(8).optional().default([]),
  replyToId: objectId.nullable().optional().default(null),
}).strict().refine(value => value.text.length > 0 || value.attachments.length > 0, { message: "A message needs text or an attachment." });
export const editMessageSchema = z.object({ text: z.string().trim().min(1).max(5000) }).strict();
export const reactionSchema = z.object({ emoji: z.string().trim().min(1).max(16) }).strict();
export const typingSchema = z.object({ typing: z.boolean() }).strict();
export const addMemberSchema = z.object({ userId: objectId, role: z.enum(["admin", "member"]).optional().default("member") }).strict();
