import mongoose from "mongoose";

const mediaAssetSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true, index: true },
  resourceType: { type: String, enum: ["image", "video"], required: true, immutable: true },
  publicId: { type: String, required: true, unique: true, immutable: true },
  status: { type: String, enum: ["pending", "ready", "failed"], default: "pending", required: true, index: true },
  secureUrl: { type: String, default: null },
  format: { type: String, default: null },
  bytes: { type: Number, default: 0 },
  width: { type: Number, default: null },
  height: { type: Number, default: null },
  duration: { type: Number, default: null },
  cloudAssetId: { type: String, default: null },
  expiresAt: { type: Date, default: () => new Date(Date.now() + 60 * 60 * 1000), index: { expires: 0 } },
}, { timestamps: true, versionKey: false });
mediaAssetSchema.index({ ownerId: 1, status: 1, createdAt: -1 });

const creatorProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, immutable: true },
  headline: { type: String, trim: true, maxlength: 100, default: "" },
  category: { type: String, trim: true, maxlength: 60, default: "" },
  website: { type: String, trim: true, maxlength: 240, default: "" },
  location: { type: String, trim: true, maxlength: 80, default: "" },
  avatarAssetId: { type: mongoose.Schema.Types.ObjectId, ref: "SocialMediaAsset", default: null },
  coverAssetId: { type: mongoose.Schema.Types.ObjectId, ref: "SocialMediaAsset", default: null },
  featuredVideoIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "SocialVideo" }],
  creatorEnabled: { type: Boolean, default: false },
}, { timestamps: true, versionKey: false });

const videoSchema = new mongoose.Schema({
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true, index: true },
  mediaAssetId: { type: mongoose.Schema.Types.ObjectId, ref: "SocialMediaAsset", required: true, immutable: true },
  coverAssetId: { type: mongoose.Schema.Types.ObjectId, ref: "SocialMediaAsset", default: null },
  caption: { type: String, trim: true, maxlength: 1800, default: "" },
  videoType: { type: String, enum: ["short", "video"], default: "video", required: true, index: true },
  trimStart: { type: Number, min: 0, default: 0 },
  trimEnd: { type: Number, min: 0, default: null },
  visibility: { type: String, enum: ["public", "followers"], default: "followers", required: true },
  status: { type: String, enum: ["draft", "processing", "published", "removed"], default: "published", required: true },
}, { timestamps: true, versionKey: false });
videoSchema.index({ status: 1, visibility: 1, createdAt: -1 });
videoSchema.index({ authorId: 1, createdAt: -1 });

const videoReactionSchema = new mongoose.Schema({
  videoId: { type: mongoose.Schema.Types.ObjectId, ref: "SocialVideo", required: true, immutable: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  type: { type: String, enum: ["like", "love", "support"], default: "like" },
}, { timestamps: true, versionKey: false });
videoReactionSchema.index({ videoId: 1, userId: 1 }, { unique: true });

const videoCommentSchema = new mongoose.Schema({
  videoId: { type: mongoose.Schema.Types.ObjectId, ref: "SocialVideo", required: true, immutable: true, index: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  text: { type: String, trim: true, required: true, minlength: 1, maxlength: 800 },
}, { timestamps: true, versionKey: false });
videoCommentSchema.index({ videoId: 1, createdAt: 1 });

export const SocialMediaAsset = mongoose.models.SocialMediaAsset || mongoose.model("SocialMediaAsset", mediaAssetSchema);
export const SocialCreatorProfile = mongoose.models.SocialCreatorProfile || mongoose.model("SocialCreatorProfile", creatorProfileSchema);
export const SocialVideo = mongoose.models.SocialVideo || mongoose.model("SocialVideo", videoSchema);
export const SocialVideoReaction = mongoose.models.SocialVideoReaction || mongoose.model("SocialVideoReaction", videoReactionSchema);
export const SocialVideoComment = mongoose.models.SocialVideoComment || mongoose.model("SocialVideoComment", videoCommentSchema);
