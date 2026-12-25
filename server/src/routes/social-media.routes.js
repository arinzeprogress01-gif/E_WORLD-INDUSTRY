import express from "express";
import { rateLimit } from "express-rate-limit";
import { authenticate } from "../middleware/authenticate.js";
import { requireTrustedOrigin } from "../middleware/requireTrustedOrigin.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  mediaSignatureSchema, mediaCompleteSchema, creatorProfileUpdateSchema,
  createVideoSchema, updateVideoSchema, videoCommentSchema, videoReactionSchema,
} from "../modules/social/social-media.validator.js";
import {
  createUploadSignature, completeUpload, getMyCreator, updateMyCreator, getCreator,
  discoverCreatorList, publishShortVideo, loadShortVideoFeed, reactShortVideo,
  commentShortVideo, loadShortVideoComments, removeShortVideo, editShortVideo,
} from "../controllers/social-media.controller.js";

const router = express.Router();
const writeLimit = rateLimit({ windowMs: 60_000, limit: 12, standardHeaders: true, legacyHeaders: false });
const readLimit = rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: true, legacyHeaders: false });
router.use(authenticate);

router.post("/media/signatures", writeLimit, requireTrustedOrigin, validateRequest(mediaSignatureSchema), createUploadSignature);
router.post("/media/:assetId/complete", writeLimit, requireTrustedOrigin, validateRequest(mediaCompleteSchema), completeUpload);

router.get("/creators/me", readLimit, getMyCreator);
router.patch("/creators/me", writeLimit, requireTrustedOrigin, validateRequest(creatorProfileUpdateSchema), updateMyCreator);
router.get("/creators/discover", readLimit, discoverCreatorList);
router.get("/creators/:username", readLimit, getCreator);

router.get("/videos/feed", readLimit, loadShortVideoFeed);
router.post("/videos", writeLimit, requireTrustedOrigin, validateRequest(createVideoSchema), publishShortVideo);
router.post("/videos/:videoId/reactions", writeLimit, requireTrustedOrigin, validateRequest(videoReactionSchema), reactShortVideo);
router.get("/videos/:videoId/comments", readLimit, loadShortVideoComments);
router.post("/videos/:videoId/comments", writeLimit, requireTrustedOrigin, validateRequest(videoCommentSchema), commentShortVideo);
router.patch("/videos/:videoId", writeLimit, requireTrustedOrigin, validateRequest(updateVideoSchema), editShortVideo);
router.delete("/videos/:videoId", writeLimit, requireTrustedOrigin, removeShortVideo);

export default router;
