import mongoose from "mongoose";
const trustRecordSchema = new mongoose.Schema({
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  issuerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  recordType: { type: String, enum: ["identity", "qualification", "business", "transaction", "contribution", "project", "other"], required: true },
  title: { type: String, trim: true, required: true, maxlength: 180 },
  claims: { type: mongoose.Schema.Types.Mixed, default: {} },
  evidence: [{ type: String, trim: true, maxlength: 2048 }],
  status: { type: String, enum: ["pending", "verified", "revoked", "rejected"], default: "pending", index: true },
  visibility: { type: String, enum: ["private", "shared", "public"], default: "private" },
  issuedAt: { type: Date, default: null },
  revokedAt: { type: Date, default: null },
  issuerReference: { type: String, trim: true, maxlength: 160, default: "" },
}, { timestamps: true, versionKey: false });
trustRecordSchema.index({ subjectId: 1, status: 1, createdAt: -1 });
export const TrustRecord = mongoose.models.TrustRecord || mongoose.model("TrustRecord", trustRecordSchema);
