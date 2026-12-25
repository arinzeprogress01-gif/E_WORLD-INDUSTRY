import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const safeWebsite = z.string().trim().max(240).refine((value) => !value || /^https:\/\//i.test(value), "Website must use HTTPS.");

export const mediaSignatureSchema = z.object({
  resourceType: z.enum(["image", "video"]),
}).strict();

export const mediaCompleteSchema = z.object({
  version: z.number().int().positive(),
  duration: z.number().positive().max(180000).optional(),
}).strict();

export const creatorProfileUpdateSchema = z.object({
  headline: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  website: safeWebsite.optional(),
  location: z.string().trim().max(80).optional(),
  avatarAssetId: objectId.nullable().optional(),
  coverAssetId: objectId.nullable().optional(),
  creatorEnabled: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0);

export const createVideoSchema = z.object({
  mediaAssetId: objectId,
  coverAssetId: objectId.optional(),
  videoType: z.enum(["short", "video"]).default("video"),
  caption: z.string().trim().max(1800).default(""),
  visibility: z.enum(["public", "followers"]).default("followers"),
  status: z.enum(["draft", "published"]).default("published"),
  trimStart: z.number().min(0).max(180).default(0),
  trimEnd: z.number().min(0).max(180).optional(),
}).strict().refine((value) => value.trimEnd === undefined || value.trimEnd > value.trimStart, { message: "Trim end must be after trim start.", path: ["trimEnd"] });

export const updateVideoSchema = z.object({
  videoType: z.enum(["short", "video"]).optional(),
  coverAssetId: objectId.nullable().optional(),
  caption: z.string().trim().max(1800).optional(),
  visibility: z.enum(["public", "followers"]).optional(),
  status: z.enum(["draft", "published"]).optional(),
  trimStart: z.number().min(0).max(180).optional(),
  trimEnd: z.number().min(0).max(180).optional(),
}).strict().refine((value) => Object.keys(value).length > 0).refine((value) => value.trimStart === undefined || value.trimEnd === undefined || value.trimEnd > value.trimStart, { message: "Trim end must be after trim start.", path: ["trimEnd"] });

export const videoCommentSchema = z.object({
  text: z.string().trim().min(1).max(800),
}).strict();

export const videoReactionSchema = z.object({
  type: z.enum(["like", "love", "support"]).default("like"),
}).strict();
