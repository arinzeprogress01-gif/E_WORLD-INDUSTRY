import { z } from "zod";

export const createPostSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  visibility: z.enum(["public", "followers"]).default("followers"),
}).strict();

export const updateSocialProfileSchema = z.object({
  bio: z.string().trim().max(280).optional(),
  visibility: z.enum(["public", "private"]).optional(),
}).strict().refine((value) => Object.keys(value).length > 0);

export const createCommentSchema = z.object({
  text: z.string().trim().min(1).max(1000),
  parentId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
}).strict();

export const createReactionSchema = z.object({
  type: z.enum(["like", "love", "celebrate", "support"]).default("like"),
}).strict();

export const followSchema = z.object({
  userId: z.string().regex(/^[a-f\d]{24}$/i),
}).strict();

export const socialTargetReportSchema = z.object({
  targetType: z.enum(["member", "post", "comment", "video"]),
  targetId: z.string().regex(/^[a-f\d]{24}$/i),
  category: z.enum(["harassment", "impersonation", "fraud", "spam", "threats", "hate_abuse", "sexual_exploitation", "underage_safety", "copyright", "other"]),
  description: z.string().trim().max(2000).optional().default(""),
  evidence: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(5).optional().default([]),
}).strict();

export const followRequestDecisionSchema = z.object({
  decision: z.enum(["accept", "decline"]),
}).strict();
