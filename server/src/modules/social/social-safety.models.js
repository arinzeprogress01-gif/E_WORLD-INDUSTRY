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

const reportAuditSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  action: { type: String, required: true, maxlength: 80 },
  fromStatus: { type: String, default: null },
  toStatus: { type: String, default: null },
  note: { type: String, trim: true, maxlength: 500, default: "" },
  createdAt: { type: Date, default: Date.now },
}, { _id: false });

const reportSchema = new mongoose.Schema({
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  reportedUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  targetType: { type: String, enum: ["member", "post", "comment", "video"], required: true, immutable: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true },
  category: { type: String, enum: ["harassment", "impersonation", "fraud", "spam", "threats", "hate_abuse", "sexual_exploitation", "copyright", "other", "violence", "sexual_content", "underage_safety"], required: true },
  reason: { type: String, default: "other" },
  description: { type: String, trim: true, maxlength: 2000, default: "" },
  details: { type: String, trim: true, maxlength: 2000, default: "" },
  evidence: [{ type: mongoose.Schema.Types.ObjectId, ref: "SocialMediaAsset" }],
  evidenceRetentionUntil: { type: Date, default: null },
  status: { type: String, enum: ["pending", "reviewing", "resolved", "dismissed", "open", "actioned"], default: "pending", required: true },
  priority: { type: String, enum: ["low", "normal", "high", "urgent"], default: "normal", required: true },
  auditHistory: { type: [reportAuditSchema], default: [] },
}, { timestamps: true, versionKey: false });
reportSchema.index({ reporterId: 1, targetType: 1, targetId: 1 }, { unique: true });
reportSchema.index({ status: 1, priority: -1, createdAt: 1 });
reportSchema.index({ reportedUserId: 1, createdAt: -1 });

export const SocialBlock = mongoose.models.SocialBlock || mongoose.model("SocialBlock", blockSchema);
export const SocialMute = mongoose.models.SocialMute || mongoose.model("SocialMute", muteSchema);
export const SocialFollowRequest = mongoose.models.SocialFollowRequest || mongoose.model("SocialFollowRequest", followRequestSchema);
export const SocialReport = mongoose.models.SocialReport || mongoose.model("SocialReport", reportSchema);
