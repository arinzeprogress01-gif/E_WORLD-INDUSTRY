import mongoose from "mongoose";
import AppError from "../../utils/AppError.js";
import User from "../identity/users/user.model.js";
import Profile from "../identity/profiles/profile.model.js";
import { SocialProfile, SocialPost, SocialFollow, SocialReaction, SocialComment } from "./social.models.js";
import { SocialFollowRequest, SocialBlock } from "./social-safety.models.js";
import { SocialCreatorProfile, SocialMediaAsset } from "./social-media.models.js";
import { assertSocialRelationshipAllowed, getSocialSafetyContext } from "./social-safety.service.js";

const PAGE_SIZE = 20;
const objectId = (value) => new mongoose.Types.ObjectId(value);

async function getAgeGroup(userId) {
  const profile = await Profile.findOne({ userId }).select("ageGroup").lean();
  return profile?.ageGroup || null;
}

async function assertSocialAccess(userId) {
  if (await getAgeGroup(userId) === "Under 13") {
    throw new AppError("E-Socials is not available for this age group.", 403, "SOCIAL_AGE_RESTRICTED");
  }
}

async function ensureSocialProfile(userId) {
  return SocialProfile.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, runValidators: true }
  );
}

async function getMemberAvatarMap(userIds) {
  const ids = [...new Set(userIds.filter(Boolean).map(String))];
  if (!ids.length) return new Map();
  const creators = await SocialCreatorProfile.find({ userId: { $in: ids }, avatarAssetId: { $ne: null } })
    .select("userId avatarAssetId").lean();
  if (!creators.length) return new Map();
  const assetIds = creators.map((item) => item.avatarAssetId);
  const assets = await SocialMediaAsset.find({ _id: { $in: assetIds }, resourceType: "image", status: "ready" })
    .select("_id secureUrl").lean();
  const urlByAsset = new Map(assets.map((item) => [String(item._id), item.secureUrl]));
  return new Map(creators.map((item) => [String(item.userId), urlByAsset.get(String(item.avatarAssetId)) || null]));
}

function serializePost(post, viewerReaction, reactionCount, commentCount, avatarMap = new Map()) {
  const author = post.authorId;
  return {
    id: post._id.toString(),
    text: post.text,
    visibility: post.visibility,
    createdAt: post.createdAt,
    author: author ? {
      id: author._id.toString(),
      username: author.username,
      displayName: author.displayName,
      accountType: author.accountType,
      avatarUrl: avatarMap.get(String(author._id)) || null,
    } : null,
    viewerReaction: viewerReaction?.type || null,
    reactionCount,
    commentCount,
  };
}

export async function getMySocialProfile(userId) {
  const [socialProfile, user, profile] = await Promise.all([
    ensureSocialProfile(userId),
    User.findById(userId).select("username displayName accountType").lean(),
    Profile.findOne({ userId }).select("ageGroup interests").lean(),
  ]);
  const avatarMap = await getMemberAvatarMap([userId]);
  return {
    bio: socialProfile.bio,
    avatarUrl: avatarMap.get(String(userId)) || null,
    visibility: socialProfile.visibility || "public",
    username: user?.username,
    displayName: user?.displayName,
    accountType: user?.accountType,
    ageGroup: profile?.ageGroup || null,
    interests: profile?.interests || [],
  };
}

export async function updateMySocialProfile(userId, updates) {
  await assertSocialAccess(userId);
  const profile = await ensureSocialProfile(userId);
  if (updates.bio !== undefined) profile.bio = updates.bio;
  if (updates.visibility !== undefined) profile.visibility = updates.visibility;
  profile.updatedAt = new Date();
  await profile.save();
  return getMySocialProfile(userId);
}

export async function getFeed(userId, cursor) {
  await assertSocialAccess(userId);
  const followed = await SocialFollow.find({ followerId: userId }).distinct("followingId");
  const safety = await getSocialSafetyContext(userId);
  const privateProfiles = await SocialProfile.find({ visibility: "private" }).distinct("userId");
  const visibleAuthors = [objectId(userId), ...followed];
  const publicAuthors = privateProfiles.length ? { $nin: privateProfiles } : { $exists: true };
  const filter = { $and: [
    { $or: [ { authorId: { $in: visibleAuthors } }, { visibility: "public", authorId: publicAuthors } ] },
    { authorId: { $nin: safety.excludedAuthorIds } },
  ] };
  if (cursor) {
    const [datePart, idPart] = cursor.split("|");
    const cursorDate = new Date(datePart);
    if (Number.isNaN(cursorDate.getTime()) || !mongoose.isValidObjectId(idPart)) {
      throw new AppError("The feed cursor is invalid.", 400, "INVALID_CURSOR");
    }
    filter.$and.push({ $or: [
      { createdAt: { $lt: cursorDate } },
      { createdAt: cursorDate, _id: { $lt: objectId(idPart) } },
    ] });
  }
  const posts = await SocialPost.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(PAGE_SIZE + 1)
    .populate("authorId", "username displayName accountType")
    .lean();
  const hasMore = posts.length > PAGE_SIZE;
  const page = posts.slice(0, PAGE_SIZE);
  const ids = page.map((post) => post._id);
  const [reactions, reactionCounts, commentCounts, avatarMap] = await Promise.all([
    SocialReaction.find({ postId: { $in: ids }, userId }).select("postId type").lean(),
    SocialReaction.aggregate([{ $match: { postId: { $in: ids } } }, { $group: { _id: "$postId", count: { $sum: 1 } } }]),
    SocialComment.aggregate([{ $match: { postId: { $in: ids }, authorId: { $nin: safety.excludedAuthorIds } } }, { $group: { _id: "$postId", count: { $sum: 1 } } }]),
    getMemberAvatarMap(page.map((post) => post.authorId?._id)),
  ]);
  const reactionByPost = new Map(reactions.map((item) => [item.postId.toString(), item]));
  const reactionCountByPost = new Map(reactionCounts.map((item) => [item._id.toString(), item.count]));
  const commentCountByPost = new Map(commentCounts.map((item) => [item._id.toString(), item.count]));
  return {
    posts: page.map((post) => serializePost(
      post,
      reactionByPost.get(post._id.toString()),
      reactionCountByPost.get(post._id.toString()) || 0,
      commentCountByPost.get(post._id.toString()) || 0,
      avatarMap
    )),
    nextCursor: hasMore ? `${page[page.length - 1].createdAt.toISOString()}|${page[page.length - 1]._id.toString()}` : null,
  };
}

export async function createPost(userId, data) {
  const ageGroup = await getAgeGroup(userId);
  if (ageGroup === "Under 13") {
    throw new AppError("Posting is not available for this age group.", 403, "SOCIAL_AGE_RESTRICTED");
  }
  if (ageGroup === "13–17" && data.visibility === "public") {
    throw new AppError("Public posts are not available for teen accounts.", 403, "SOCIAL_VISIBILITY_RESTRICTED");
  }
  const post = await SocialPost.create({ authorId: userId, text: data.text, visibility: data.visibility });
  await post.populate("authorId", "username displayName accountType");
  const avatarMap = await getMemberAvatarMap([userId]);
  return serializePost(post.toObject(), null, 0, 0, avatarMap);
}

async function ensureCanViewPost(userId, post) {
  if (post.authorId.toString() === userId) return;
  await assertSocialRelationshipAllowed(userId, post.authorId);
  const [followsAuthor, authorProfile] = await Promise.all([
    SocialFollow.exists({ followerId: userId, followingId: post.authorId }),
    SocialProfile.findOne({ userId: post.authorId }).select("visibility").lean(),
  ]);
  if (authorProfile?.visibility === "private" && !followsAuthor) throw new AppError("This member's profile is private.", 403, "PRIVATE_PROFILE");
  if (post.visibility !== "public" && !followsAuthor) throw new AppError("You do not have access to this post.", 403, "POST_ACCESS_DENIED");
}

export async function toggleReaction(userId, postId, type) {
  await assertSocialAccess(userId);
  if (!mongoose.isValidObjectId(postId)) throw new AppError("This post could not be found.", 404, "POST_NOT_FOUND");
  const post = await SocialPost.findById(postId).select("_id authorId visibility").lean();
  if (!post) throw new AppError("This post could not be found.", 404, "POST_NOT_FOUND");
  await ensureCanViewPost(userId, post);
  const existing = await SocialReaction.findOne({ postId, userId });
  if (existing?.type === type) {
    await existing.deleteOne();
    return { reacted: false, type: null, countDelta: -1 };
  }
  if (existing) existing.type = type;
  else await SocialReaction.create({ postId, userId, type });
  if (existing) await existing.save();
  return { reacted: true, type, countDelta: existing ? 0 : 1 };
}

export async function createComment(userId, postId, data) {
  await assertSocialAccess(userId);
  if (!mongoose.isValidObjectId(postId)) throw new AppError("This post could not be found.", 404, "POST_NOT_FOUND");
  const post = await SocialPost.findById(postId).select("_id authorId visibility").lean();
  if (!post) throw new AppError("This post could not be found.", 404, "POST_NOT_FOUND");
  await ensureCanViewPost(userId, post);
  if (data.parentId) {
    const parent = await SocialComment.findOne({ _id: data.parentId, postId }).select("_id").lean();
    if (!parent) throw new AppError("The reply target is invalid.", 400, "INVALID_REPLY_TARGET");
  }
  const comment = await SocialComment.create({ postId, authorId: userId, text: data.text, parentId: data.parentId || null });
  await comment.populate("authorId", "username displayName");
  const avatarMap = await getMemberAvatarMap([userId]);
  return {
    id: comment._id.toString(), text: comment.text, parentId: comment.parentId?.toString() || null,
    createdAt: comment.createdAt,
    author: { id: comment.authorId._id.toString(), username: comment.authorId.username, displayName: comment.authorId.displayName, avatarUrl: avatarMap.get(String(userId)) || null },
  };
}

export async function getComments(userId, postId) {
  await assertSocialAccess(userId);
  if (!mongoose.isValidObjectId(postId)) throw new AppError("This post could not be found.", 404, "POST_NOT_FOUND");
  const post = await SocialPost.findById(postId).select("_id authorId visibility").lean();
  if (!post) throw new AppError("This post could not be found.", 404, "POST_NOT_FOUND");
  await ensureCanViewPost(userId, post);
  const safety = await getSocialSafetyContext(userId);
  const comments = await SocialComment.find({ postId, authorId: { $nin: safety.excludedAuthorIds } }).sort({ createdAt: 1 }).limit(100)
    .populate("authorId", "username displayName").lean();
  const avatarMap = await getMemberAvatarMap(comments.map((comment) => comment.authorId?._id));
  return comments.map((comment) => ({
    id: comment._id.toString(), text: comment.text, parentId: comment.parentId?.toString() || null,
    createdAt: comment.createdAt,
    author: comment.authorId ? { id: comment.authorId._id.toString(), username: comment.authorId.username, displayName: comment.authorId.displayName, avatarUrl: avatarMap.get(String(comment.authorId._id)) || null } : null,
  }));
}

export async function followUser(followerId, targetId) {
  if (await getAgeGroup(followerId) === "Under 13") {
    throw new AppError("Following members is not available for this age group.", 403, "SOCIAL_AGE_RESTRICTED");
  }
  if (!mongoose.isValidObjectId(targetId)) throw new AppError("This member could not be found.", 404, "MEMBER_NOT_FOUND");
  if (followerId === targetId) throw new AppError("You cannot follow your own account.", 400, "SELF_FOLLOW_NOT_ALLOWED");
  const target = await User.findOne({ _id: targetId, status: "active" }).select("_id").lean();
  if (!target) throw new AppError("This member could not be found.", 404, "MEMBER_NOT_FOUND");
  await assertSocialRelationshipAllowed(followerId, targetId);
  if (await SocialFollow.exists({ followerId, followingId: targetId })) {
    return { following: true, requestPending: false };
  }
  const targetSocialProfile = await SocialProfile.findOne({ userId: targetId }).select("visibility").lean();
  if (targetSocialProfile?.visibility === "private") {
    const existingRequest = await SocialFollowRequest.findOne({ requesterId: followerId, recipientId: targetId });
    if (existingRequest?.status === "pending") return { following: false, requestPending: true };
    if (existingRequest?.status === "accepted" && await SocialFollow.exists({ followerId, followingId: targetId })) return { following: true, requestPending: false };
    if (existingRequest) { existingRequest.status = "pending"; existingRequest.respondedAt = null; await existingRequest.save(); }
    else await SocialFollowRequest.create({ requesterId: followerId, recipientId: targetId });
    return { following: false, requestPending: true };
  }
  await SocialFollowRequest.updateOne(
    { requesterId: followerId, recipientId: targetId, status: "pending" },
    { $set: { status: "cancelled", respondedAt: new Date() } }
  );
  try {
    await SocialFollow.create({ followerId, followingId: targetId });
  } catch (error) {
    if (error?.code !== 11000) throw error;
  }
  return { following: true, requestPending: false };
}

export async function unfollowUser(followerId, targetId) {
  if (!mongoose.isValidObjectId(targetId)) throw new AppError("This member could not be found.", 404, "MEMBER_NOT_FOUND");
  await SocialFollow.findOneAndDelete({ followerId, followingId: targetId });
  await SocialFollowRequest.updateOne({ requesterId: followerId, recipientId: targetId, status: "pending" }, { $set: { status: "cancelled", respondedAt: new Date() } });
  return { following: false };
}

export async function searchPeople(viewerId, query) {
  if (await getAgeGroup(viewerId) === "Under 13") return [];
  const safeQuery = query.trim().slice(0, 40);
  if (safeQuery.length < 2) return [];
  const blockedOut = await SocialBlock.find({ blockerId: viewerId }).distinct("blockedId");
  const blockedIn = await SocialBlock.find({ blockedId: viewerId }).distinct("blockerId");
  const users = await User.find({
    _id: { $ne: viewerId, $nin: [...blockedOut, ...blockedIn] }, status: "active",
    $or: [
      { username: { $regex: `^${safeQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, $options: "i" } },
      { displayName: { $regex: safeQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
    ],
  }).select("username displayName accountType").limit(12).lean();
  const ids = users.map((user) => user._id);
  const [privateProfiles, pendingRequests] = await Promise.all([
    SocialProfile.find({ userId: { $in: ids }, visibility: "private" }).distinct("userId"),
    SocialFollowRequest.find({ requesterId: viewerId, recipientId: { $in: ids }, status: "pending" }).distinct("recipientId"),
  ]);
  const avatarMap = await getMemberAvatarMap(ids);
  const privateSet = new Set(privateProfiles.map(String));
  const pendingSet = new Set(pendingRequests.map(String));
  const follows = await SocialFollow.find({ followerId: viewerId, followingId: { $in: ids } }).distinct("followingId");
  const following = new Set(follows.map(String));
  return users.map((user) => ({
    id: user._id.toString(), username: user.username, displayName: user.displayName,
    avatarUrl: avatarMap.get(String(user._id)) || null,
    accountType: user.accountType, following: following.has(user._id.toString()), requestPending: pendingSet.has(user._id.toString()), privateProfile: privateSet.has(user._id.toString()),
  }));
}
