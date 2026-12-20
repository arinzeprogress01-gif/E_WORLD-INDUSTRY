import mongoose from "mongoose";

const blockSchema = new mongoose.Schema({
  blockerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  blockedId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
}, { timestamps: true, versionKey: false });
blockSchema.index({ blockerId: 1, blockedId: 1 }, { unique: true });

const muteSchema = new mongoose.Schema({
  muterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  mutedId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
}, { timestamps: true, versionKey: false });
muteSchema.index({ muterId: 1, mutedId: 1 }, { unique: true });

const followRequestSchema = new mongoose.Schema({
  requesterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  status: { type: String, enum: ["pending", "accepted", "declined", "cancelled"], default: "pending", required: true },
  respondedAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false });
followRequestSchema.index({ requesterId: 1, recipientId: 1 }, { unique: true });
followRequestSchema.index({ recipientId: 1, status: 1, createdAt: -1 });

const reportSchema = new mongoose.Schema({
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  targetType: { type: String, enum: ["member", "post", "comment", "video"], required: true, immutable: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true },
  reason: { type: String, enum: ["spam", "harassment", "hate", "violence", "sexual_content", "impersonation", "scam", "underage_safety", "other"], required: true },
  details: { type: String, trim: true, maxlength: 1000, default: "" },
  status: { type: String, enum: ["open", "reviewing", "actioned", "dismissed"], default: "open", required: true },
}, { timestamps: true, versionKey: false });
reportSchema.index({ reporterId: 1, targetType: 1, targetId: 1 }, { unique: true });
reportSchema.index({ status: 1, createdAt: 1 });

export const SocialBlock = mongoose.models.SocialBlock || mongoose.model("SocialBlock", blockSchema);
export const SocialMute = mongoose.models.SocialMute || mongoose.model("SocialMute", muteSchema);
export const SocialFollowRequest = mongoose.models.SocialFollowRequest || mongoose.model("SocialFollowRequest", followRequestSchema);
export const SocialReport = mongoose.models.SocialReport || mongoose.model("SocialReport", reportSchema);
