import mongoose from "mongoose";
import AppError from "../../utils/AppError.js";
import User from "../identity/users/user.model.js";
import Profile from "../identity/profiles/profile.model.js";
import { SocialProfile, SocialPost, SocialFollow, SocialReaction, SocialComment } from "./social.models.js";
import { SocialFollowRequest, SocialBlock, SocialMute } from "./social-safety.models.js";
import { SocialCreatorProfile, SocialMediaAsset, SocialVideo } from "./social-media.models.js";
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
  const [profiles, creators] = await Promise.all([
    Profile.find({ userId: { $in: ids }, avatarAssetId: { $ne: null } }).select("userId avatarAssetId").lean(),
    SocialCreatorProfile.find({ userId: { $in: ids }, avatarAssetId: { $ne: null } }).select("userId avatarAssetId").lean(),
  ]);
  const assetByUser = new Map();
  for (const row of creators) assetByUser.set(String(row.userId), row.avatarAssetId);
  // The shared identity image takes precedence; creator avatars remain a legacy fallback.
  for (const row of profiles) assetByUser.set(String(row.userId), row.avatarAssetId);
  if (!assetByUser.size) return new Map();
  const assets = await SocialMediaAsset.find({ _id: { $in: [...assetByUser.values()] }, resourceType: "image", status: "ready" })
    .select("_id secureUrl").lean();
  const urlByAsset = new Map(assets.map((item) => [String(item._id), item.secureUrl]));
  return new Map([...assetByUser].map(([userId, assetId]) => [userId, urlByAsset.get(String(assetId)) || null]));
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

export async function getFeed(userId, cursor, scope = "all") {
  await assertSocialAccess(userId);
  const followed = await SocialFollow.find({ followerId: userId }).distinct("followingId");
  const safety = await getSocialSafetyContext(userId);
  const privateProfiles = await SocialProfile.find({ visibility: "private" }).distinct("userId");
  const visibleAuthors = [objectId(userId), ...followed];
  const publicAuthors = privateProfiles.length ? { $nin: privateProfiles } : { $exists: true };
  const visibilityFilter = scope === "following"
    ? { authorId: { $in: visibleAuthors } }
    : scope === "for-you"
      ? { $or: [
        { authorId: objectId(userId) },
        { visibility: "public", authorId: { $nin: [...privateProfiles, ...followed, objectId(userId)] } },
      ] }
      : { $or: [ { authorId: { $in: visibleAuthors } }, { visibility: "public", authorId: publicAuthors } ] };
  const filter = { $and: [ visibilityFilter, { authorId: { $nin: safety.excludedAuthorIds } } ] };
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

export async function searchPeople(viewerId, query, cursor = null) {
  if (await getAgeGroup(viewerId) === "Under 13") return { people: [], nextCursor: null };
  const safeQuery = String(query || "").trim().slice(0, 40);
  if (safeQuery.length < 2) return { people: [], nextCursor: null };
  const escaped = safeQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const [blockedOut, blockedIn, muted] = await Promise.all([
    SocialBlock.find({ blockerId: viewerId }).distinct("blockedId"),
    SocialBlock.find({ blockedId: viewerId }).distinct("blockerId"),
    SocialMute.find({ muterId: viewerId }).distinct("mutedId"),
  ]);
  const filter = {
    _id: { $nin: [...blockedOut, ...blockedIn, ...muted, objectId(viewerId)] },
    status: "active",
    $or: [
      { username: { $regex: escaped, $options: "i" } },
      { displayName: { $regex: escaped, $options: "i" } },
    ],
  };
  const pipeline = [
    { $match: filter },
    { $addFields: { searchRank: { $switch: {
      branches: [
        { case: { $eq: [{ $toLower: "$username" }, safeQuery.toLowerCase()] }, then: 0 },
        { case: { $eq: [{ $toLower: "$displayName" }, safeQuery.toLowerCase()] }, then: 0 },
        { case: { $regexMatch: { input: "$username", regex: `^${escaped}`, options: "i" } }, then: 1 },
        { case: { $regexMatch: { input: "$displayName", regex: `^${escaped}`, options: "i" } }, then: 2 },
        { case: { $regexMatch: { input: "$username", regex: escaped, options: "i" } }, then: 3 },
      ],
      default: 4,
    } } } },
  ];
  if (cursor) {
    const [rankText, idText] = String(cursor).split("|");
    const rank = Number(rankText);
    if (!Number.isInteger(rank) || rank < 0 || rank > 4 || !mongoose.isValidObjectId(idText)) {
      throw new AppError("The search cursor is invalid.", 400, "INVALID_CURSOR");
    }
    pipeline.push({ $match: { $or: [
      { searchRank: { $gt: rank } },
      { searchRank: rank, _id: { $gt: objectId(idText) } },
    ] } });
  }
  pipeline.push({ $sort: { searchRank: 1, _id: 1 } }, { $limit: 21 }, { $project: { username: 1, displayName: 1, accountType: 1, searchRank: 1 } });
  const rows = await User.aggregate(pipeline);
  const hasMore = rows.length > 20;
  const page = rows.slice(0, 20);
  const ids = page.map((user) => user._id);
  const [privateProfiles, pendingRequests, follows, avatarMap] = await Promise.all([
    SocialProfile.find({ userId: { $in: ids }, visibility: "private" }).distinct("userId"),
    SocialFollowRequest.find({ requesterId: viewerId, recipientId: { $in: ids }, status: "pending" }).distinct("recipientId"),
    SocialFollow.find({ followerId: viewerId, followingId: { $in: ids } }).distinct("followingId"),
    getMemberAvatarMap(ids),
  ]);
  const privateSet = new Set(privateProfiles.map(String));
  const pendingSet = new Set(pendingRequests.map(String));
  const followingSet = new Set(follows.map(String));
  const people = page.map((user) => ({
    id: user._id.toString(), username: user.username, displayName: user.displayName,
    avatarUrl: avatarMap.get(String(user._id)) || null,
    accountType: user.accountType, following: followingSet.has(user._id.toString()),
    requestPending: pendingSet.has(user._id.toString()), privateProfile: privateSet.has(user._id.toString()),
  }));
  const last = page[page.length - 1];
  return { people, nextCursor: hasMore && last ? `${last.searchRank}|${last._id}` : null };
}

export async function getMemberProfile(viewerId, username) {
  await assertSocialAccess(viewerId);
  const escaped = String(username || "").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const user = await User.findOne({ username: { $regex: `^${escaped}$`, $options: "i" }, status: "active" })
    .select("username displayName accountType").lean();
  if (!user) throw new AppError("This member could not be found.", 404, "MEMBER_NOT_FOUND");
  const isSelf = String(user._id) === String(viewerId);
  if (!isSelf) await assertSocialRelationshipAllowed(viewerId, user._id);
  const [social, creator, follows, pendingRequest, followerCount, followingCount, postCount, videoCount] = await Promise.all([
    SocialProfile.findOne({ userId: user._id }).select("bio visibility").lean(),
    SocialCreatorProfile.findOne({ userId: user._id }).select("headline category coverAssetId").lean(),
    SocialFollow.exists({ followerId: viewerId, followingId: user._id }),
    SocialFollowRequest.exists({ requesterId: viewerId, recipientId: user._id, status: "pending" }),
    SocialFollow.countDocuments({ followingId: user._id }),
    SocialFollow.countDocuments({ followerId: user._id }),
    SocialPost.countDocuments({ authorId: user._id }),
    SocialVideo.countDocuments({ authorId: user._id, status: "published" }),
  ]);
  const isPrivate = social?.visibility === "private";
  const canViewPosts = isSelf || !isPrivate || Boolean(follows);
  const postFilter = { authorId: user._id, $or: [{ visibility: "public" }] };
  if (canViewPosts && (isSelf || follows)) postFilter.$or.push({ visibility: "followers" });
  const [postRows, followerRows, followingRows, avatarMap, cover] = await Promise.all([
    canViewPosts ? SocialPost.find(postFilter).sort({ createdAt: -1, _id: -1 }).limit(20).lean() : [],
    canViewPosts ? SocialFollow.find({ followingId: user._id }).sort({ createdAt: -1 }).limit(20).populate("followerId", "username displayName accountType").lean() : [],
    canViewPosts ? SocialFollow.find({ followerId: user._id }).sort({ createdAt: -1 }).limit(20).populate("followingId", "username displayName accountType").lean() : [],
    getMemberAvatarMap([user._id]),
    creator?.coverAssetId ? SocialMediaAsset.findOne({ _id: creator.coverAssetId, resourceType: "image", status: "ready" }).select("secureUrl").lean() : null,
  ]);
  const safety = await getSocialSafetyContext(viewerId);
  const excludedConnections = new Set(safety.excludedAuthorIds.map(String));
  const visibleFollowerRows = followerRows.filter((row) => row.followerId && !excludedConnections.has(String(row.followerId._id)));
  const visibleFollowingRows = followingRows.filter((row) => row.followingId && !excludedConnections.has(String(row.followingId._id)));
  const connectionIds = [
    ...visibleFollowerRows.map((row) => row.followerId._id),
    ...visibleFollowingRows.map((row) => row.followingId._id),
  ];
  const connectionAvatarMap = await getMemberAvatarMap(connectionIds);
  const postIds = postRows.map((post) => post._id);
  const [reactionRows, commentRows, viewerReactions] = postIds.length ? await Promise.all([
    SocialReaction.aggregate([{ $match: { postId: { $in: postIds } } }, { $group: { _id: "$postId", count: { $sum: 1 } } }]),
    SocialComment.aggregate([{ $match: { postId: { $in: postIds } } }, { $group: { _id: "$postId", count: { $sum: 1 } } }]),
    SocialReaction.find({ postId: { $in: postIds }, userId: viewerId }).select("postId type").lean(),
  ]) : [[], [], []];
  const reactionMap = new Map(reactionRows.map((row) => [String(row._id), row.count]));
  const commentMap = new Map(commentRows.map((row) => [String(row._id), row.count]));
  const viewerReactionMap = new Map(viewerReactions.map((row) => [String(row.postId), row.type]));
  const posts = postRows.map((post) => ({
    id: String(post._id), text: post.text, visibility: post.visibility, createdAt: post.createdAt,
    author: { id: String(user._id), username: user.username, displayName: user.displayName, accountType: user.accountType, avatarUrl: avatarMap.get(String(user._id)) || null },
    reactionCount: reactionMap.get(String(post._id)) || 0, commentCount: commentMap.get(String(post._id)) || 0,
    viewerReaction: viewerReactionMap.get(String(post._id)) || null,
  }));
  const connection = (row, field) => {
    const person = row[field];
    if (!person) return null;
    return { id: String(person._id), username: person.username, displayName: person.displayName, accountType: person.accountType, avatarUrl: connectionAvatarMap.get(String(person._id)) || null };
  };
  return {
    member: {
      id: String(user._id), username: user.username, displayName: user.displayName, accountType: user.accountType,
      bio: canViewPosts ? social?.bio || "" : "", visibility: isPrivate ? "private" : "public",
      headline: creator?.headline || "", category: creator?.category || "",
      avatarUrl: avatarMap.get(String(user._id)) || null, coverUrl: cover?.secureUrl || null,
    },
    stats: { followers: followerCount, following: followingCount, posts: postCount, videos: videoCount },
    isSelf, isFollowing: Boolean(follows), requestPending: Boolean(pendingRequest), isPrivate,
    canViewPosts, posts,
    followers: visibleFollowerRows.map((row) => connection(row, "followerId")).filter(Boolean),
    following: visibleFollowingRows.map((row) => connection(row, "followingId")).filter(Boolean),
  };
}
