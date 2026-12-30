import { z } from "zod";
import { NEXUS_OBJECT_TYPES } from "./object-types.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
export const createObjectSchema = z.object({
  objectType: z.enum(NEXUS_OBJECT_TYPES),
  title: z.string().trim().min(1).max(180),
  summary: z.string().trim().max(1000).optional().default(""),
  payload: z.record(z.string(), z.unknown()).optional().default({}),
  originWorld: z.string().trim().min(2).max(40),
  sourceObjectId: objectId.optional(),
  visibility: z.enum(["private", "shared", "public"]).optional().default("private"),
}).strict();
export const updateObjectSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  summary: z.string().trim().max(1000).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  visibility: z.enum(["private", "shared", "public"]).optional(),
}).strict().refine((value) => Object.keys(value).length > 0);
export const shareObjectSchema = z.object({
  userIds: z.array(objectId).min(1).max(100),
  permission: z.enum(["view", "edit"]).default("view"),
}).strict();
