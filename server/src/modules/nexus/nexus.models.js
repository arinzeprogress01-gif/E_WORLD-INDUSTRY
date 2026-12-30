import mongoose from "mongoose";

const accessSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  permission: { type: String, enum: ["view", "edit"], default: "view" },
  grantedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  grantedAt: { type: Date, default: Date.now },
}, { _id: false });
const ecosystemObjectSchema = new mongoose.Schema({
  objectType: { type: String, enum: ["person", "business", "product", "transaction", "opportunity", "event", "credential", "project"], required: true },
  title: { type: String, trim: true, required: true, maxlength: 180 },
  summary: { type: String, trim: true, maxlength: 1000, default: "" },
  payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  originWorld: { type: String, trim: true, maxlength: 40, default: "discover" },
  visibility: { type: String, enum: ["private", "shared", "public"], default: "private" },
  access: { type: [accessSchema], default: [] },
  sourceObjectId: { type: mongoose.Schema.Types.ObjectId, ref: "EcosystemObject", default: null },
  version: { type: Number, min: 1, default: 1 },
  archivedAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false });
ecosystemObjectSchema.index({ ownerId: 1, updatedAt: -1 });
ecosystemObjectSchema.index({ "access.userId": 1, updatedAt: -1 });
ecosystemObjectSchema.index({ objectType: 1, visibility: 1, updatedAt: -1 });
const ecosystemEventSchema = new mongoose.Schema({
  objectId: { type: mongoose.Schema.Types.ObjectId, ref: "EcosystemObject", required: true, index: true },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  eventType: { type: String, enum: ["created", "updated", "shared", "archived"], required: true },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true, versionKey: false });
ecosystemEventSchema.index({ objectId: 1, createdAt: -1 });
export const EcosystemObject = mongoose.models.EcosystemObject || mongoose.model("EcosystemObject", ecosystemObjectSchema);
export const EcosystemEvent = mongoose.models.EcosystemEvent || mongoose.model("EcosystemEvent", ecosystemEventSchema);
