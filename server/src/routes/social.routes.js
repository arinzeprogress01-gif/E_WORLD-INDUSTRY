import express from "express";
import socialMediaRoutes from "./social-media.routes.js";
import { rateLimit } from "express-rate-limit";
import { authenticate } from "../middleware/authenticate.js";
import { requireTrustedOrigin } from "../middleware/requireTrustedOrigin.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  getMySocialProfile, updateMySocialProfile, getFeed, createPost,
  toggleReaction, createComment, getComments, followUser, unfollowUser, searchPeople, getMemberProfile,
} from "../controllers/social.controller.js";
import {
  createPostSchema, updateSocialProfileSchema, createCommentSchema,
  createReactionSchema, followSchema, socialTargetReportSchema, followRequestDecisionSchema,
} from "../modules/social/social.validator.js";
import {
  blockMember, unblockMember, muteMember, unmuteMember, listBlockedMembers,
  listMutedMembers, listFollowRequests, respondToFollowRequest, reportSocialTarget,
  deleteOwnPost, deleteOwnComment,
} from "../controllers/social-safety.controller.js";

const router = express.Router();
const socialWriteLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: "SOCIAL_RATE_LIMITED", message: "Please slow down and try again shortly." },
  },
});
const socialReportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.auth.userId),
  message: { success: false, error: { code: "REPORT_RATE_LIMITED", message: "You have submitted several reports recently. Please try again later." } },
});
const socialSearchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
});
router.use(authenticate);

router.get("/profile/me", getMySocialProfile);
router.patch("/profile/me", socialWriteLimiter, requireTrustedOrigin, validateRequest(updateSocialProfileSchema), updateMySocialProfile);
router.get("/feed", getFeed);
router.post("/posts", socialWriteLimiter, requireTrustedOrigin, validateRequest(createPostSchema), createPost);
router.post("/posts/:postId/reactions", socialWriteLimiter, requireTrustedOrigin, validateRequest(createReactionSchema), toggleReaction);
router.get("/posts/:postId/comments", getComments);
router.post("/posts/:postId/comments", socialWriteLimiter, requireTrustedOrigin, validateRequest(createCommentSchema), createComment);
router.get("/people", socialSearchLimiter, searchPeople);
router.get("/members/:username", socialSearchLimiter, getMemberProfile);
router.get("/follow-requests", listFollowRequests);
router.post("/follow-requests/:requestId/respond", socialWriteLimiter, requireTrustedOrigin, validateRequest(followRequestDecisionSchema), respondToFollowRequest);
router.post("/follows", socialWriteLimiter, requireTrustedOrigin, validateRequest(followSchema), followUser);
router.delete("/follows/:userId", socialWriteLimiter, requireTrustedOrigin, unfollowUser);
router.post("/blocks", socialWriteLimiter, requireTrustedOrigin, validateRequest(followSchema), blockMember);
router.delete("/blocks/:userId", socialWriteLimiter, requireTrustedOrigin, unblockMember);
router.get("/blocks", listBlockedMembers);
router.post("/mutes", socialWriteLimiter, requireTrustedOrigin, validateRequest(followSchema), muteMember);
router.delete("/mutes/:userId", socialWriteLimiter, requireTrustedOrigin, unmuteMember);
router.get("/mutes", listMutedMembers);
router.post("/reports", socialReportLimiter, requireTrustedOrigin, validateRequest(socialTargetReportSchema), reportSocialTarget);
router.delete("/posts/:postId", socialWriteLimiter, requireTrustedOrigin, deleteOwnPost);
router.delete("/comments/:commentId", socialWriteLimiter, requireTrustedOrigin, deleteOwnComment);

router.use("/", socialMediaRoutes);

export default router;
