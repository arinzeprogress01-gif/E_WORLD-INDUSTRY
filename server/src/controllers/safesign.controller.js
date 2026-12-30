import mongoose from "mongoose";
import AppError from "../utils/AppError.js";
import SafeSignHistory from "../modules/safesign/safesign-history.model.js";
import { extractSafeSignVerdict, sanitizeSafeSignInput, sanitizeSafeSignResult } from "../modules/safesign/history.utils.js";

const ACTIONS = new Set(["transaction_verify", "payment_match", "token_security", "link_scan", "wallet_check", "sign_guard"]);

export async function createHistory(req, res) {
  const body = req.validatedBody;
  if (!ACTIONS.has(body.action)) throw new AppError("Unsupported SafeSign history action.", 400, "SAFESIGN_ACTION_INVALID");
  const resultBytes = Buffer.byteLength(JSON.stringify(body.result));
  if (resultBytes > 450_000) throw new AppError("This SafeSign result is too large to store in history.", 413, "SAFESIGN_RESULT_TOO_LARGE");
  const item = await SafeSignHistory.create({
    userId: req.auth.userId,
    action: body.action,
    title: body.title,
    network: body.network || "",
    input: sanitizeSafeSignInput(body.action, body.input),
    result: sanitizeSafeSignResult(body.action, body.result),
    verdict: extractSafeSignVerdict(body.result),
  });
  return res.status(201).json({ success: true, data: { item }, requestId: req.requestId });
}

export async function listHistory(req, res) {
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
  const filter = { userId: req.auth.userId };
  if (req.query.action && ACTIONS.has(String(req.query.action))) filter.action = String(req.query.action);
  const items = await SafeSignHistory.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
  return res.json({ success: true, data: { items }, requestId: req.requestId });
}

export async function getHistoryItem(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("History item not found.", 404, "SAFESIGN_HISTORY_NOT_FOUND");
  const item = await SafeSignHistory.findOne({ _id: req.params.id, userId: req.auth.userId }).lean();
  if (!item) throw new AppError("History item not found.", 404, "SAFESIGN_HISTORY_NOT_FOUND");
  return res.json({ success: true, data: { item }, requestId: req.requestId });
}

export async function deleteHistoryItem(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("History item not found.", 404, "SAFESIGN_HISTORY_NOT_FOUND");
  const result = await SafeSignHistory.deleteOne({ _id: req.params.id, userId: req.auth.userId });
  if (!result.deletedCount) throw new AppError("History item not found.", 404, "SAFESIGN_HISTORY_NOT_FOUND");
  return res.json({ success: true, data: { deleted: true }, requestId: req.requestId });
}
