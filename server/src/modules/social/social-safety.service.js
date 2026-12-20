import mongoose from "mongoose";
import AppError from "../../utils/AppError.js";
import User from "../identity/users/user.model.js";
import Profile from "../identity/profiles/profile.model.js";
import { SocialPost, SocialComment, SocialFollow, SocialReaction } from "./social.models.js";
import { SocialBlock, SocialMute, SocialFollowRequest, SocialReport } from "./social-safety.models.js";
import { SocialVideo } from "./social-media.models.js";

const validId = (id) => mongoose.isValidObjectId(id);
const asId = (id) => new mongoose.Types.ObjectId(id);
async function assertSocialAccess(userId) {
  const profile = await Profile.findOne({ userId }).select("ageGroup").lean();
  if (profile?.ageGroup === "Under 13") throw new AppError("E-Socials is not available for this age group.", 403, "SOCIAL_AGE_RESTRICTED");
}
function assertId(id, message = "This member could not be found.") {
  if (!validId(id)) throw new AppError(message, 404, "RESOURCE_NOT_FOUND");
}
async function activeMember(id) {
  const user = await User.findOne({ _id: id, status: "active" }).select("_id").lean();
  if (!user) throw new AppError("This member could not be found.", 404, "MEMBER_NOT_FOUND");
  return user;
}
async function assertNotBlocked(firstId, secondId) {
  const blocked = await SocialBlock.exists({ $or: [
    { blockerId: firstId, blockedId: secondId },
    { blockerId: secondId, blockedId: firstId },
  ] });
  if (blocked) throw new AppError("This action is unavailable for this member relationship.", 403, "SOCIAL_RELATIONSHIP_RESTRICTED");
}

export async function blockMember(blockerId, targetId) {
  await assertSocialAccess(blockerId);
  assertId(targetId);
  if (String(blockerId) === String(targetId)) throw new AppError("You cannot block your own account.", 400, "SELF_BLOCK_NOT_ALLOWED");
  await activeMember(targetId);
  try { await SocialBlock.create({ blockerId, blockedId: targetId }); }
  catch (error) { if (error?.code !== 11000) throw error; }
  await Promise.all([
    SocialFollow.deleteMany({ $or: [{ followerId: blockerId, followingId: targetId }, { followerId: targetId, followingId: blockerId }] }),
    SocialFollowRequest.updateMany({ $or: [{ requesterId: blockerId, recipientId: targetId }, { requesterId: targetId, recipientId: blockerId }], status: "pending" }, { $set: { status: "cancelled", respondedAt: new Date() } }),
  ]);
  return { blocked: true, userId: String(targetId) };
}

export async function unblockMember(blockerId, targetId) {
  await assertSocialAccess(blockerId);
  assertId(targetId);
  await SocialBlock.findOneAndDelete({ blockerId, blockedId: targetId });
  return { blocked: false, userId: String(targetId) };
}

export async function muteMember(muterId, targetId) {
  await assertSocialAccess(muterId);
  assertId(targetId);
  if (String(muterId) === String(targetId)) throw new AppError("You cannot mute your own account.", 400, "SELF_MUTE_NOT_ALLOWED");
  await activeMember(targetId);
  try { await SocialMute.create({ muterId, mutedId: targetId }); }
  catch (error) { if (error?.code !== 11000) throw error; }
  return { muted: true, userId: String(targetId) };
}

export async function unmuteMember(muterId, targetId) {
  await assertSocialAccess(muterId);
  assertId(targetId);
  await SocialMute.findOneAndDelete({ muterId, mutedId: targetId });
  return { muted: false, userId: String(targetId) };
}

export async function listBlockedMembers(userId) {
  await assertSocialAccess(userId);
  const rows = await SocialBlock.find({ blockerId: userId }).sort({ createdAt: -1 }).populate("blockedId", "username displayName").lean();
  return rows.filter((row) => row.blockedId).map((row) => ({ id: row.blockedId._id.toString(), username: row.blockedId.username, displayName: row.blockedId.displayName, blockedAt: row.createdAt }));
}

export async function listMutedMembers(userId) {
  await assertSocialAccess(userId);
  const rows = await SocialMute.find({ muterId: userId }).sort({ createdAt: -1 }).populate("mutedId", "username displayName").lean();
  return rows.filter((row) => row.mutedId).map((row) => ({ id: row.mutedId._id.toString(), username: row.mutedId.username, displayName: row.mutedId.displayName, mutedAt: row.createdAt }));
}

export async function listFollowRequests(userId) {
  await assertSocialAccess(userId);
  const rows = await SocialFollowRequest.find({ recipientId: userId, status: "pending" }).sort({ createdAt: -1 }).populate("requesterId", "username displayName accountType").lean();
  return rows.filter((row) => row.requesterId).map((row) => ({ id: row._id.toString(), createdAt: row.createdAt, requester: { id: row.requesterId._id.toString(), username: row.requesterId.username, displayName: row.requesterId.displayName, accountType: row.requesterId.accountType } }));
}

export async function respondToFollowRequest(userId, requestId, decision) {
  await assertSocialAccess(userId);
  assertId(requestId, "This follow request could not be found.");
  const request = await SocialFollowRequest.findOne({ _id: requestId, recipientId: userId, status: "pending" });
  if (!request) throw new AppError("This follow request is no longer available.", 404, "FOLLOW_REQUEST_NOT_FOUND");
  await assertNotBlocked(userId, request.requesterId);
  request.status = decision === "accept" ? "accepted" : "declined";
  request.respondedAt = new Date();
  await request.save();
  if (decision === "accept") {
    try { await SocialFollow.create({ followerId: request.requesterId, followingId: userId }); }
    catch (error) { if (error?.code !== 11000) throw error; }
  }
  return { status: request.status, following: decision === "accept" };
}

export async function reportSocialTarget(reporterId, data) {
  await assertSocialAccess(reporterId);
  assertId(data.targetId, "The reported content could not be found.");
  let exists = false;
  if (data.targetType === "member") {
    if (String(reporterId) === String(data.targetId)) throw new AppError("You cannot report your own account.", 400, "SELF_REPORT_NOT_ALLOWED");
    exists = Boolean(await User.exists({ _id: data.targetId, status: "active" }));
  } else if (data.targetType === "post") {
    exists = Boolean(await SocialPost.exists({ _id: data.targetId }));
  } else if (data.targetType === "comment") {
    exists = Boolean(await SocialComment.exists({ _id: data.targetId }));
  } else {
    exists = Boolean(await SocialVideo.exists({ _id: data.targetId, status: "published" }));
  }
  if (!exists) throw new AppError("The reported content could not be found.", 404, "REPORT_TARGET_NOT_FOUND");
  try {
    const report = await SocialReport.create({ reporterId, targetType: data.targetType, targetId: data.targetId, reason: data.reason, details: data.details || "" });
    return { id: report._id.toString(), status: report.status, message: "Your report has been submitted for review." };
  } catch (error) {
    if (error?.code === 11000) throw new AppError("You have already reported this item.", 409, "DUPLICATE_REPORT");
    throw error;
  }
}

export async function deleteOwnPost(userId, postId) {
  await assertSocialAccess(userId);
  assertId(postId, "This post could not be found.");
  const post = await SocialPost.findOne({ _id: postId, authorId: userId });
  if (!post) throw new AppError("This post could not be found or is not yours to delete.", 404, "POST_NOT_FOUND");
  await Promise.all([
    SocialComment.deleteMany({ postId }),
    SocialReaction.deleteMany({ postId }),
    SocialPost.deleteOne({ _id: postId, authorId: userId }),
  ]);
  return { deleted: true, postId: String(postId) };
}

export async function deleteOwnComment(userId, commentId) {
  await assertSocialAccess(userId);
  assertId(commentId, "This comment could not be found.");
  const comment = await SocialComment.findOne({ _id: commentId, authorId: userId });
  if (!comment) throw new AppError("This comment could not be found or is not yours to delete.", 404, "COMMENT_NOT_FOUND");
  await SocialComment.updateMany({ parentId: comment._id }, { $set: { parentId: null } });
  await SocialComment.deleteOne({ _id: comment._id, authorId: userId });
  return { deleted: true, commentId: String(commentId), deletedCount: 1, deletedIds: [String(commentId)] };
}

export async function assertSocialRelationshipAllowed(userId, otherId) {
  await assertNotBlocked(userId, otherId);
}

export async function getSocialSafetyContext(userId) {
  await assertSocialAccess(userId);
  const [blockedOut, blockedIn, muted] = await Promise.all([
    SocialBlock.find({ blockerId: userId }).distinct("blockedId"),
    SocialBlock.find({ blockedId: userId }).distinct("blockerId"),
    SocialMute.find({ muterId: userId }).distinct("mutedId"),
  ]);
  return { excludedAuthorIds: [...blockedOut, ...blockedIn, ...muted].map(asId) };
}
