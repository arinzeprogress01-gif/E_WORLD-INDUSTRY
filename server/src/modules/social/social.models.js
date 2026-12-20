import mongoose from "mongoose";

const socialProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, immutable: true },
  bio: { type: String, trim: true, maxlength: 280, default: "" },
  visibility: { type: String, enum: ["public", "private"], default: "public", required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
}, { versionKey: false });

const postSchema = new mongoose.Schema({
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true, index: true },
  text: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
  visibility: { type: String, enum: ["public", "followers"], default: "followers", required: true },
}, { timestamps: true, versionKey: false });
postSchema.index({ visibility: 1, createdAt: -1 });
postSchema.index({ authorId: 1, createdAt: -1 });

const followSchema = new mongoose.Schema({
  followerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  followingId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
}, { timestamps: true, versionKey: false });
followSchema.index({ followerId: 1, followingId: 1 }, { unique: true });
followSchema.index({ followingId: 1, createdAt: -1 });

const reactionSchema = new mongoose.Schema({
  postId: { type: mongoose.Schema.Types.ObjectId, ref: "SocialPost", required: true, immutable: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  type: { type: String, enum: ["like", "love", "celebrate", "support"], default: "like" },
}, { timestamps: true, versionKey: false });
reactionSchema.index({ postId: 1, userId: 1 }, { unique: true });

const commentSchema = new mongoose.Schema({
  postId: { type: mongoose.Schema.Types.ObjectId, ref: "SocialPost", required: true, immutable: true, index: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  text: { type: String, required: true, trim: true, minlength: 1, maxlength: 1000 },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: "SocialComment", default: null },
}, { timestamps: true, versionKey: false });
commentSchema.index({ postId: 1, createdAt: 1 });

export const SocialProfile = mongoose.models.SocialProfile || mongoose.model("SocialProfile", socialProfileSchema);
export const SocialPost = mongoose.models.SocialPost || mongoose.model("SocialPost", postSchema);
export const SocialFollow = mongoose.models.SocialFollow || mongoose.model("SocialFollow", followSchema);
export const SocialReaction = mongoose.models.SocialReaction || mongoose.model("SocialReaction", reactionSchema);
export const SocialComment = mongoose.models.SocialComment || mongoose.model("SocialComment", commentSchema);
