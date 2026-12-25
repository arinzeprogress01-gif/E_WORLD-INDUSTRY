import crypto from "node:crypto";
import mongoose from "mongoose";
import AppError from "../../utils/AppError.js";
import User from "../identity/users/user.model.js";
import Profile from "../identity/profiles/profile.model.js";
import { SocialFollow, SocialPost, SocialProfile } from "./social.models.js";
import { SocialBlock, SocialMute } from "./social-safety.models.js";
import { SocialMediaAsset, SocialCreatorProfile, SocialVideo, SocialVideoReaction, SocialVideoComment } from "./social-media.models.js";
import { assertSocialRelationshipAllowed, getSocialSafetyContext } from "./social-safety.service.js";
import { normalizeVideoDuration } from "./social-media-duration.js";

const PAGE_SIZE = 12;
const validId = (value) => mongoose.isValidObjectId(value);
const toId = (value) => new mongoose.Types.ObjectId(value);
const cloudinaryConfig = () => ({ cloudName: process.env.CLOUDINARY_CLOUD_NAME, apiKey: process.env.CLOUDINARY_API_KEY, apiSecret: process.env.CLOUDINARY_API_SECRET });
const cloudinaryReady = () => { const value = cloudinaryConfig(); return Boolean(value.cloudName && value.apiKey && value.apiSecret); };

async function assertSocialAllowed(userId) {
  const profile = await Profile.findOne({ userId }).select("ageGroup").lean();
  if (profile?.ageGroup === "Under 13") throw new AppError("E-Socials is not available for this age group.", 403, "SOCIAL_AGE_RESTRICTED");
  return profile?.ageGroup || null;
}

function signCloudinaryParams(params) {
  const serialized = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join("&");
  return crypto.createHash("sha1").update(`${serialized}${cloudinaryConfig().apiSecret}`).digest("hex");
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
  for (const row of profiles) assetByUser.set(String(row.userId), row.avatarAssetId);
  if (!assetByUser.size) return new Map();
  const assets = await SocialMediaAsset.find({ _id: { $in: [...assetByUser.values()] }, resourceType: "image", status: "ready" })
    .select("_id secureUrl").lean();
  const urlByAsset = new Map(assets.map((item) => [String(item._id), item.secureUrl]));
  return new Map([...assetByUser].map(([userId, assetId]) => [userId, urlByAsset.get(String(assetId)) || null]));
}

function serializeAsset(asset, trim = null) {
  let url = asset.secureUrl || null;
  if (url && trim && Number.isFinite(trim.start) && Number.isFinite(trim.end) && trim.end > trim.start) {
    url = url.replace("/video/upload/", `/video/upload/so_${trim.start.toFixed(2)},eo_${trim.end.toFixed(2)}/`);
  }
  const thumbnailStart = trim?.start || 0;
  const thumbnailUrl = asset.resourceType === "video" && asset.secureUrl
    ? asset.secureUrl.replace("/video/upload/", `/video/upload/so_${thumbnailStart.toFixed(2)},f_auto,q_auto/`).replace(/\.(mp4|webm|mov)(\?.*)?$/i, ".jpg")
    : null;
  return {
    id: String(asset._id), resourceType: asset.resourceType, url,
    thumbnailUrl, format: asset.format, bytes: asset.bytes, width: asset.width, height: asset.height,
    duration: asset.duration,
  };
}

async function getOwnedReadyImage(userId, assetId) {
  if (assetId === null) return null;
  if (!validId(assetId)) throw new AppError("The selected image is invalid.", 400, "INVALID_MEDIA_ASSET");
  const asset = await SocialMediaAsset.findOne({ _id: assetId, ownerId: userId, resourceType: "image", status: "ready" });
  if (!asset) throw new AppError("The selected image is unavailable.", 400, "MEDIA_ASSET_UNAVAILABLE");
  return asset;
}

async function ensureCreatorProfile(userId) {
  return SocialCreatorProfile.findOneAndUpdate(
    { userId }, { $setOnInsert: { userId } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, runValidators: true }
  );
}

function safeUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : "";
  } catch { return ""; }
}

async function serializeCreator(user, creator, socialProfile, counts = {}) {
  const [avatar, cover, featuredRows] = await Promise.all([
    creator?.avatarAssetId ? SocialMediaAsset.findOne({ _id: creator.avatarAssetId, status: "ready" }).select("secureUrl").lean() : null,
    creator?.coverAssetId ? SocialMediaAsset.findOne({ _id: creator.coverAssetId, status: "ready" }).select("secureUrl").lean() : null,
    SocialVideo.find({ authorId: user._id, status: "published" }).sort({ createdAt: -1 }).limit(3).populate("mediaAssetId").lean(),
  ]);
  return {
    id: String(user._id), username: user.username, displayName: user.displayName,
    bio: socialProfile?.bio || "", visibility: socialProfile?.visibility || "public",
    headline: creator?.headline || "", category: creator?.category || "",
    website: safeUrl(creator?.website), location: creator?.location || "",
    avatarUrl: avatar?.secureUrl || null, coverUrl: cover?.secureUrl || null,
    creatorEnabled: Boolean(creator?.creatorEnabled),
    featuredVideos: featuredRows.filter((row) => row.mediaAssetId?.status === "ready").map((row) => ({ id: String(row._id), caption: row.caption, media: serializeAsset(row.mediaAssetId) })),
    followers: counts.followers ?? 0, following: counts.following ?? 0,
    posts: counts.posts ?? 0, videos: counts.videos ?? 0,
  };
}

export async function createMediaUploadSignature(userId, resourceType) {
  await assertSocialAllowed(userId);
  if (!cloudinaryReady()) throw new AppError("Media uploads are not configured yet. Add the Cloudinary environment settings to enable uploads.", 503, "MEDIA_PROVIDER_NOT_CONFIGURED");
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `eworld/social/${userId}`;
  const shortId = crypto.randomUUID().replaceAll("-", "");
  const publicId = `${folder}/${shortId}`;
  const params = { folder, public_id: shortId, timestamp };
  const asset = await SocialMediaAsset.create({ ownerId: userId, resourceType, publicId, status: "pending" });
  return {
    assetId: String(asset._id), cloudName: cloudinaryConfig().cloudName,
    apiKey: cloudinaryConfig().apiKey, timestamp, folder, publicId: shortId,
    resourceType, signature: signCloudinaryParams(params),
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudinaryConfig().cloudName}/${resourceType}/upload`,
  };
}

export async function completeMediaUpload(userId, assetId, version, durationHint) {
  if (!validId(assetId)) throw new AppError("The media upload could not be found.", 404, "MEDIA_NOT_FOUND");
  if (!cloudinaryReady()) throw new AppError("Media storage is not configured.", 503, "MEDIA_PROVIDER_NOT_CONFIGURED");
  const asset = await SocialMediaAsset.findOne({ _id: assetId, ownerId: userId, status: "pending" });
  if (!asset) throw new AppError("The media upload is no longer available.", 404, "MEDIA_NOT_FOUND");
  const credentials = Buffer.from(`${cloudinaryConfig().apiKey}:${cloudinaryConfig().apiSecret}`).toString("base64");
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudinaryConfig().cloudName}/resources/${asset.resourceType}/upload/${asset.publicId.split("/").map(encodeURIComponent).join("/")}`;
  const response = await fetch(endpoint, { headers: { Authorization: `Basic ${credentials}` }, signal: AbortSignal.timeout(10000) });
  if (!response.ok) {
    if (response.status === 404) throw new AppError("The uploaded file could not be verified. Please try again.", 400, "MEDIA_UPLOAD_NOT_FOUND");
    throw new AppError("The media provider could not verify the upload. Please try again.", 502, "MEDIA_PROVIDER_ERROR");
  }
  const remote = await response.json();
  const maxBytes = asset.resourceType === "image" ? 12 * 1024 * 1024 : 150 * 1024 * 1024;
  const allowedFormats = asset.resourceType === "image" ? ["jpg", "jpeg", "png", "webp", "avif"] : ["mp4", "webm", "mov"];
  if (remote.public_id !== asset.publicId || remote.resource_type !== asset.resourceType || Number(remote.version) !== Number(version) || !allowedFormats.includes(String(remote.format).toLowerCase()) || remote.bytes > maxBytes || !safeUrl(remote.secure_url)) {
    throw new AppError("The uploaded file does not meet E-Socials media requirements.", 400, "MEDIA_VALIDATION_FAILED");
  }
  let verifiedDuration = null;
  if (asset.resourceType === "video") {
    const duration = normalizeVideoDuration(remote.duration, durationHint);
    if (duration === null) {
      throw new AppError("The video duration could not be verified. Please try uploading it again.", 400, "VIDEO_DURATION_UNVERIFIED");
    }
    if (duration > 180) {
      throw new AppError("Videos must be no longer than 180 seconds.", 400, "VIDEO_DURATION_LIMIT");
    }
    verifiedDuration = duration;
  }
  asset.status = "ready";
  asset.secureUrl = safeUrl(remote.secure_url);
  asset.format = remote.format;
  asset.bytes = remote.bytes;
  asset.width = remote.width || null;
  asset.height = remote.height || null;
  asset.duration = verifiedDuration ?? (Number(remote.duration) || null);
  asset.cloudAssetId = remote.asset_id || null;
  asset.expiresAt = null;
  await asset.save();
  return serializeAsset(asset);
}

export async function updateCreatorProfile(userId, updates) {
  await assertSocialAllowed(userId);
  const creator = await ensureCreatorProfile(userId);
  if (updates.avatarAssetId !== undefined) {
    const asset = await getOwnedReadyImage(userId, updates.avatarAssetId);
    creator.avatarAssetId = asset?._id || null;
    const memberProfile = await Profile.findOneAndUpdate(
      { userId },
      { $set: { avatarAssetId: asset?._id || null } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, runValidators: true }
    );
    if (!memberProfile) throw new AppError("Your member profile could not be updated.", 500, "PROFILE_UPDATE_FAILED");
  }
  if (updates.coverAssetId !== undefined) {
    const asset = await getOwnedReadyImage(userId, updates.coverAssetId);
    creator.coverAssetId = asset?._id || null;
  }
  for (const field of ["headline", "category", "website", "location", "creatorEnabled"]) {
    if (updates[field] !== undefined) creator[field] = updates[field];
  }
  await creator.save();
  return getMyCreatorProfile(userId);
}

export async function getMyCreatorProfile(userId) {
  await assertSocialAllowed(userId);
  const [user, social, creator, followers, following, posts, videos] = await Promise.all([
    User.findById(userId).select("username displayName").lean(),
    SocialProfile.findOne({ userId }).select("bio visibility").lean(),
    ensureCreatorProfile(userId),
    SocialFollow.countDocuments({ followingId: userId }),
    SocialFollow.countDocuments({ followerId: userId }),
    SocialPost.countDocuments({ authorId: userId }),
    SocialVideo.countDocuments({ authorId: userId, status: "published" }),
  ]);
  return serializeCreator(user, creator, social, { followers, following, posts, videos });
}

export async function getCreatorProfile(viewerId, username) {
  await assertSocialAllowed(viewerId);
  const user = await User.findOne({ username: String(username).toLowerCase(), status: "active" }).select("username displayName").lean();
  if (!user) throw new AppError("This creator could not be found.", 404, "CREATOR_NOT_FOUND");
  if (String(user._id) !== String(viewerId)) await assertSocialRelationshipAllowed(viewerId, user._id);
  const [social, creator, follows, counts] = await Promise.all([
    SocialProfile.findOne({ userId: user._id }).select("bio visibility").lean(),
    SocialCreatorProfile.findOne({ userId: user._id }).lean(),
    SocialFollow.exists({ followerId: viewerId, followingId: user._id }),
    Promise.all([
      SocialFollow.countDocuments({ followingId: user._id }), SocialFollow.countDocuments({ followerId: user._id }),
      SocialPost.countDocuments({ authorId: user._id }), SocialVideo.countDocuments({ authorId: user._id, status: "published" }),
    ]),
  ]);
  if (social?.visibility === "private" && !follows && String(user._id) !== String(viewerId)) throw new AppError("This member's profile is private.", 403, "PRIVATE_PROFILE");
  const profile = await serializeCreator(user, creator, social, { followers: counts[0], following: counts[1], posts: counts[2], videos: counts[3] });
  return { ...profile, isFollowing: Boolean(follows) };
}

export async function discoverCreators(viewerId, query = "") {
  await assertSocialAllowed(viewerId);
  const safe = String(query).trim().slice(0, 40);
  const [blockedOut, blockedIn, muted] = await Promise.all([
    SocialBlock.find({ blockerId: viewerId }).distinct("blockedId"),
    SocialBlock.find({ blockedId: viewerId }).distinct("blockerId"),
    SocialMute.find({ muterId: viewerId }).distinct("mutedId"),
  ]);
  const excluded = [...blockedOut, ...blockedIn, ...muted, toId(viewerId)];
  const creatorRows = await SocialCreatorProfile.find({ creatorEnabled: true, userId: { $nin: excluded } }).sort({ updatedAt: -1 }).limit(200).lean();
  const ids = creatorRows.map((row) => row.userId);
  const userFilter = { status: "active", _id: { $in: ids } };
  if (safe.length >= 2) {
    const escaped = safe.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    userFilter.$or = [{ username: { $regex: escaped, $options: "i" } }, { displayName: { $regex: escaped, $options: "i" } }];
  }
  const users = await User.find(userFilter).select("username displayName").limit(40).lean();
  const byId = new Map(users.map((user) => [String(user._id), user]));
  const socialRows = await SocialProfile.find({ userId: { $in: ids } }).select("userId bio visibility").lean();
  const socialById = new Map(socialRows.map((row) => [String(row.userId), row]));
  const visible = creatorRows.filter((row) => byId.has(String(row.userId)) && (socialById.get(String(row.userId))?.visibility !== "private"));
  return Promise.all(visible.slice(0, 12).map(async (row) => {
    const user = byId.get(String(row.userId));
    const [followers, avatar] = await Promise.all([
      SocialFollow.countDocuments({ followingId: row.userId }),
      row.avatarAssetId ? SocialMediaAsset.findById(row.avatarAssetId).select("secureUrl").lean() : null,
    ]);
    return { id: String(user._id), username: user.username, displayName: user.displayName, headline: row.headline, category: row.category, followers, avatarUrl: avatar?.secureUrl || null };
  }));
}

export async function createShortVideo(userId, data) {
  const ageGroup = await assertSocialAllowed(userId);
  if (ageGroup === "13–17" && data.visibility === "public") throw new AppError("Public videos are not available for teen accounts.", 403, "SOCIAL_VISIBILITY_RESTRICTED");
  const asset = await SocialMediaAsset.findOne({ _id: data.mediaAssetId, ownerId: userId, resourceType: "video", status: "ready" });
  if (!asset) throw new AppError("The uploaded video is unavailable.", 400, "MEDIA_ASSET_UNAVAILABLE");
  const coverAsset = data.coverAssetId ? await getOwnedReadyImage(userId, data.coverAssetId) : null;
  const duration = Number(asset.duration || 0);
  const trimStart = Number(data.trimStart || 0);
  const trimEnd = data.trimEnd === undefined ? duration : Number(data.trimEnd);
  if (trimStart >= duration || trimEnd > duration || trimEnd - trimStart < 0.5) throw new AppError("Choose a valid video trim range of at least half a second.", 400, "INVALID_VIDEO_TRIM");
  const video = await SocialVideo.create({ authorId: userId, mediaAssetId: asset._id, coverAssetId: coverAsset?._id || null, caption: data.caption, videoType: data.videoType || "video", visibility: data.visibility, status: data.status || "published", trimStart, trimEnd });
  const [author, avatarMap] = await Promise.all([
    User.findById(userId).select("username displayName").lean(),
    getMemberAvatarMap([userId]),
  ]);
  return {
    id: String(video._id), caption: video.caption, videoType: video.videoType || "video", visibility: video.visibility, status: video.status, trimStart, trimEnd, createdAt: video.createdAt,
    author: { id: String(userId), username: author.username, displayName: author.displayName, avatarUrl: avatarMap.get(String(userId)) || null },
    media: { ...serializeAsset(asset, { start: trimStart, end: trimEnd }), sourceUrl: asset.secureUrl, thumbnailUrl: coverAsset?.secureUrl || serializeAsset(asset, { start: trimStart, end: trimEnd }).thumbnailUrl }, coverAssetId: coverAsset ? String(coverAsset._id) : null, reactionCount: 0, commentCount: 0, viewerReaction: null,
  };
}

function parseCursor(cursor) {
  if (!cursor) return null;
  const [datePart, idPart] = String(cursor).split("|");
  const date = new Date(datePart);
  if (Number.isNaN(date.getTime()) || !validId(idPart)) throw new AppError("The video feed cursor is invalid.", 400, "INVALID_CURSOR");
  return { date, id: toId(idPart) };
}

async function backfillLegacyVideoTypes() {
  const legacy = await SocialVideo.find({ videoType: { $exists: false } })
    .select("_id mediaAssetId")
    .populate("mediaAssetId", "duration")
    .lean();
  if (!legacy.length) return;
  await SocialVideo.bulkWrite(legacy.map((row) => ({
    updateOne: {
      filter: { _id: row._id, videoType: { $exists: false } },
      update: { $set: { videoType: Number(row.mediaAssetId?.duration || 0) > 0 && Number(row.mediaAssetId.duration) <= 60 ? "short" : "video" } },
    },
  })));
}

export async function getShortVideoFeed(viewerId, cursor, scope = "discovery", videoType = null) {
  await assertSocialAllowed(viewerId);
  await backfillLegacyVideoTypes();
  const followed = await SocialFollow.find({ followerId: viewerId }).distinct("followingId");
  const safety = await getSocialSafetyContext(viewerId);
  const privateIds = await SocialProfile.find({ visibility: "private" }).distinct("userId");
  const filter = scope === "mine"
    ? { status: { $in: ["draft", "processing", "published"] }, authorId: toId(viewerId) }
    : scope === "following"
      ? { status: "published", authorId: { $in: [toId(viewerId), ...followed], $nin: safety.excludedAuthorIds } }
      : scope === "for-you"
        ? { status: "published", authorId: { $nin: [...safety.excludedAuthorIds, ...followed] }, $or: [
          { authorId: toId(viewerId) },
          { visibility: "public", authorId: { $nin: privateIds } },
        ] }
        : { status: "published", authorId: { $nin: safety.excludedAuthorIds }, $or: [
          { authorId: { $in: [toId(viewerId), ...followed] } },
          { visibility: "public", authorId: { $nin: privateIds } },
        ] };
  if (videoType === "short") filter.videoType = "short";
  if (videoType === "video") filter.$and = [...(filter.$and || []), { $or: [{ videoType: "video" }, { videoType: { $exists: false } }] }];
  const parsed = parseCursor(cursor);
  if (parsed) filter.$and = [...(filter.$and || []), { $or: [{ createdAt: { $lt: parsed.date } }, { createdAt: parsed.date, _id: { $lt: parsed.id } }] }];
  const rows = await SocialVideo.find(filter).sort({ createdAt: -1, _id: -1 }).limit(PAGE_SIZE + 1).populate("authorId", "username displayName").populate("mediaAssetId").populate("coverAssetId").lean();
  const hasMore = rows.length > PAGE_SIZE;
  const page = rows.slice(0, PAGE_SIZE);
  const ids = page.map((row) => row._id);
  const [reactions, comments, avatarMap] = await Promise.all([
    SocialVideoReaction.aggregate([{ $match: { videoId: { $in: ids }, userId: { $nin: safety.excludedAuthorIds } } }, { $group: { _id: "$videoId", count: { $sum: 1 } } }]),
    SocialVideoComment.aggregate([{ $match: { videoId: { $in: ids }, authorId: { $nin: safety.excludedAuthorIds } } }, { $group: { _id: "$videoId", count: { $sum: 1 } } }]),
    getMemberAvatarMap(page.map((row) => row.authorId?._id)),
  ]);
  const reactionMap = new Map(reactions.map((row) => [String(row._id), row.count]));
  const commentMap = new Map(comments.map((row) => [String(row._id), row.count]));
  const viewerReactions = await SocialVideoReaction.find({ videoId: { $in: ids }, userId: viewerId }).select("videoId type").lean();
  const viewerMap = new Map(viewerReactions.map((row) => [String(row.videoId), row.type]));
  return {
    videos: page.filter((row) => row.mediaAssetId?.status === "ready" && row.authorId).map((row) => ({
      id: String(row._id), caption: row.caption, videoType: row.videoType || "video", visibility: row.visibility, status: row.status, trimStart: row.trimStart || 0, trimEnd: row.trimEnd || row.mediaAssetId?.duration || 0, createdAt: row.createdAt,
      author: { id: String(row.authorId._id), username: row.authorId.username, displayName: row.authorId.displayName, avatarUrl: avatarMap.get(String(row.authorId._id)) || null },
      media: { ...serializeAsset(row.mediaAssetId, { start: row.trimStart || 0, end: row.trimEnd || row.mediaAssetId.duration || 0 }), ...(scope === "mine" ? { sourceUrl: row.mediaAssetId.secureUrl } : {}), thumbnailUrl: row.coverAssetId?.secureUrl || serializeAsset(row.mediaAssetId, { start: row.trimStart || 0, end: row.trimEnd || row.mediaAssetId.duration || 0 }).thumbnailUrl }, coverAssetId: row.coverAssetId?._id ? String(row.coverAssetId._id) : null, reactionCount: reactionMap.get(String(row._id)) || 0,
      commentCount: commentMap.get(String(row._id)) || 0, viewerReaction: viewerMap.get(String(row._id)) || null,
    })),
    nextCursor: hasMore ? `${page[page.length - 1].createdAt.toISOString()}|${page[page.length - 1]._id}` : null,
  };
}

export async function reactToShortVideo(userId, videoId, type) {
  await assertSocialAllowed(userId);
  if (!validId(videoId)) throw new AppError("This video could not be found.", 404, "VIDEO_NOT_FOUND");
  const video = await SocialVideo.findById(videoId).select("authorId visibility status").lean();
  if (!video || video.status !== "published") throw new AppError("This video could not be found.", 404, "VIDEO_NOT_FOUND");
  await assertSocialRelationshipAllowed(userId, video.authorId);
  const follows = await SocialFollow.exists({ followerId: userId, followingId: video.authorId });
  const creator = await SocialProfile.findOne({ userId: video.authorId }).select("visibility").lean();
  if ((video.visibility !== "public" || creator?.visibility === "private") && !follows && String(video.authorId) !== String(userId)) throw new AppError("This video is not available to you.", 403, "VIDEO_ACCESS_DENIED");
  const existing = await SocialVideoReaction.findOne({ videoId, userId });
  if (existing?.type === type) { await existing.deleteOne(); return { reacted: false, type: null, countDelta: -1 }; }
  if (existing) { existing.type = type; await existing.save(); return { reacted: true, type, countDelta: 0 }; }
  await SocialVideoReaction.create({ videoId, userId, type });
  return { reacted: true, type, countDelta: 1 };
}

export async function commentOnShortVideo(userId, videoId, text) {
  await assertSocialAllowed(userId);
  if (!validId(videoId)) throw new AppError("This video could not be found.", 404, "VIDEO_NOT_FOUND");
  const video = await SocialVideo.findById(videoId).select("authorId visibility status").lean();
  if (!video || video.status !== "published") throw new AppError("This video could not be found.", 404, "VIDEO_NOT_FOUND");
  await assertSocialRelationshipAllowed(userId, video.authorId);
  const follows = await SocialFollow.exists({ followerId: userId, followingId: video.authorId });
  const creator = await SocialProfile.findOne({ userId: video.authorId }).select("visibility").lean();
  if ((video.visibility !== "public" || creator?.visibility === "private") && !follows && String(video.authorId) !== String(userId)) throw new AppError("This video is not available to you.", 403, "VIDEO_ACCESS_DENIED");
  const comment = await SocialVideoComment.create({ videoId, authorId: userId, text });
  const [author, avatarMap] = await Promise.all([User.findById(userId).select("username displayName").lean(), getMemberAvatarMap([userId])]);
  return { id: String(comment._id), text: comment.text, createdAt: comment.createdAt, author: { id: String(userId), username: author.username, displayName: author.displayName, avatarUrl: avatarMap.get(String(userId)) || null } };
}

export async function getShortVideoComments(userId, videoId) {
  await assertSocialAllowed(userId);
  if (!validId(videoId)) throw new AppError("This video could not be found.", 404, "VIDEO_NOT_FOUND");
  const video = await SocialVideo.findById(videoId).select("authorId visibility status").lean();
  if (!video || video.status !== "published") throw new AppError("This video could not be found.", 404, "VIDEO_NOT_FOUND");
  await assertSocialRelationshipAllowed(userId, video.authorId);
  const follows = await SocialFollow.exists({ followerId: userId, followingId: video.authorId });
  const creator = await SocialProfile.findOne({ userId: video.authorId }).select("visibility").lean();
  if ((video.visibility !== "public" || creator?.visibility === "private") && !follows && String(video.authorId) !== String(userId)) throw new AppError("This video is not available to you.", 403, "VIDEO_ACCESS_DENIED");
  const safety = await getSocialSafetyContext(userId);
  const rows = await SocialVideoComment.find({ videoId, authorId: { $nin: safety.excludedAuthorIds } }).sort({ createdAt: 1 }).limit(100).populate("authorId", "username displayName").lean();
  const avatarMap = await getMemberAvatarMap(rows.map((row) => row.authorId?._id));
  return rows.filter((row) => row.authorId).map((row) => ({
    id: String(row._id), text: row.text, createdAt: row.createdAt,
    author: { id: String(row.authorId._id), username: row.authorId.username, displayName: row.authorId.displayName, avatarUrl: avatarMap.get(String(row.authorId._id)) || null },
  }));
}

export async function updateShortVideo(userId, videoId, updates) {
  await assertSocialAllowed(userId);
  if (!validId(videoId)) throw new AppError("This video could not be found.", 404, "VIDEO_NOT_FOUND");
  const video = await SocialVideo.findOne({ _id: videoId, authorId: userId, status: { $in: ["draft", "published"] } });
  if (!video) throw new AppError("This video could not be found or is not yours to edit.", 404, "VIDEO_NOT_FOUND");
  const asset = await SocialMediaAsset.findOne({ _id: video.mediaAssetId, ownerId: userId, resourceType: "video", status: "ready" });
  if (!asset) throw new AppError("The source video is unavailable.", 404, "MEDIA_ASSET_UNAVAILABLE");
  const start = updates.trimStart ?? video.trimStart ?? 0;
  const end = updates.trimEnd ?? video.trimEnd ?? asset.duration;
  if (start < 0 || end > asset.duration || end - start < 0.5) throw new AppError("Choose a valid video trim range of at least half a second.", 400, "INVALID_VIDEO_TRIM");
  const nextVisibility = updates.visibility ?? video.visibility;
  const nextStatus = updates.status ?? video.status;
  if (nextVisibility === "public" && nextStatus === "published") {
    const ageGroup = await Profile.findOne({ userId }).select("ageGroup").lean();
    if (ageGroup?.ageGroup === "13–17") throw new AppError("Public videos are not available for teen accounts.", 403, "SOCIAL_VISIBILITY_RESTRICTED");
  }
  if (updates.coverAssetId !== undefined) {
    const coverAsset = updates.coverAssetId ? await getOwnedReadyImage(userId, updates.coverAssetId) : null;
    video.coverAssetId = coverAsset?._id || null;
  }
  if (updates.caption !== undefined) video.caption = updates.caption;
  if (updates.videoType !== undefined) video.videoType = updates.videoType;
  if (updates.visibility !== undefined) video.visibility = updates.visibility;
  if (updates.status !== undefined) video.status = updates.status;
  video.trimStart = start; video.trimEnd = end;
  await video.save();
  const [author, avatarMap] = await Promise.all([User.findById(userId).select("username displayName").lean(), getMemberAvatarMap([userId])]);
  const coverAsset = video.coverAssetId ? await SocialMediaAsset.findOne({ _id: video.coverAssetId, ownerId: userId, resourceType: "image", status: "ready" }).select("secureUrl").lean() : null;
  const media = { ...serializeAsset(asset, { start, end }), sourceUrl: asset.secureUrl };
  return { id: String(video._id), caption: video.caption, videoType: video.videoType || "video", visibility: video.visibility, status: video.status, trimStart: start, trimEnd: end, coverAssetId: video.coverAssetId ? String(video.coverAssetId) : null, createdAt: video.createdAt, author: { id: String(userId), username: author.username, displayName: author.displayName, avatarUrl: avatarMap.get(String(userId)) || null }, media: { ...media, thumbnailUrl: coverAsset?.secureUrl || media.thumbnailUrl } };
}

export async function deleteShortVideo(userId, videoId) {
  if (!validId(videoId)) throw new AppError("This video could not be found.", 404, "VIDEO_NOT_FOUND");
  const video = await SocialVideo.findOne({ _id: videoId, authorId: userId, status: { $in: ["draft", "published"] } });
  if (!video) throw new AppError("This video could not be found or is not yours to delete.", 404, "VIDEO_NOT_FOUND");
  video.status = "removed";
  await video.save();
  await Promise.all([SocialVideoReaction.deleteMany({ videoId }), SocialVideoComment.deleteMany({ videoId })]);
  return { deleted: true, videoId: String(videoId) };
}
