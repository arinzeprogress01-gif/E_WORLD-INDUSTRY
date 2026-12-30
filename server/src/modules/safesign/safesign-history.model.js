import mongoose from "mongoose";

const safeSignHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  action: { type: String, enum: ["transaction_verify", "payment_match", "token_security", "link_scan", "wallet_check", "sign_guard"], required: true, index: true },
  title: { type: String, trim: true, maxlength: 180, required: true },
  network: { type: String, trim: true, maxlength: 40, default: "" },
  input: { type: mongoose.Schema.Types.Mixed, default: {} },
  result: { type: mongoose.Schema.Types.Mixed, required: true },
  verdict: { type: String, trim: true, maxlength: 120, default: "Completed" },
}, { timestamps: true, versionKey: false, collection: "safesign_history" });

safeSignHistorySchema.index({ userId: 1, createdAt: -1 });
safeSignHistorySchema.index({ userId: 1, action: 1, createdAt: -1 });

export default mongoose.models.SafeSignHistory || mongoose.model("SafeSignHistory", safeSignHistorySchema);
