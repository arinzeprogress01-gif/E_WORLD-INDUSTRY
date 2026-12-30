import mongoose from "mongoose";
import AppError from "../../utils/AppError.js";
import User from "../identity/users/user.model.js";
import { EcosystemEvent, EcosystemObject } from "./nexus.models.js";
const sid = value => String(value?._id || value);
function canView(record, userId) { return sid(record.ownerId) === sid(userId) || record.visibility === "public" || record.access.some(item => sid(item.userId) === sid(userId)); }
function canEdit(record, userId) { return sid(record.ownerId) === sid(userId) || record.access.some(item => sid(item.userId) === sid(userId) && item.permission === "edit"); }
function assertView(record, userId) { if (!record || !canView(record, userId)) throw new AppError("This E-WORLD object is unavailable.", 404, "OBJECT_NOT_FOUND"); }
function assertEdit(record, userId) { assertView(record, userId); if (!canEdit(record, userId)) throw new AppError("You do not have permission to change this object.", 403, "OBJECT_EDIT_DENIED"); }
function safePayload(payload) { try { if (Buffer.byteLength(JSON.stringify(payload ?? {}), "utf8") > 65536) throw new Error(); } catch { throw new AppError("Object data must be valid JSON under 64 KB.", 400, "OBJECT_PAYLOAD_TOO_LARGE"); } return payload ?? {}; }
export async function createObject(userId, input) {
  const record = await EcosystemObject.create({ ...input, payload: safePayload(input.payload), ownerId: userId });
  await EcosystemEvent.create({ objectId: record._id, actorId: userId, eventType: "created", metadata: { originWorld: record.originWorld } });
  return record.toObject();
}
export async function listObjects(userId, type) {
  const filter = { archivedAt: null, $or: [{ ownerId: userId }, { visibility: "public" }, { "access.userId": userId }] };
  if (type) filter.objectType = type;
  return EcosystemObject.find(filter).sort({ updatedAt: -1 }).limit(100).lean();
}
export async function getObject(userId, objectId) {
  if (!mongoose.isValidObjectId(objectId)) throw new AppError("Object not found.", 404, "OBJECT_NOT_FOUND");
  const record = await EcosystemObject.findById(objectId).lean(); assertView(record, userId); return record;
}
export async function updateObject(userId, objectId, changes) {
  const record = await EcosystemObject.findById(objectId); assertEdit(record, userId);
  if (changes.payload) changes.payload = safePayload(changes.payload);
  Object.assign(record, changes); record.version += 1; await record.save();
  await EcosystemEvent.create({ objectId: record._id, actorId: userId, eventType: "updated", metadata: { version: record.version } });
  return record.toObject();
}
export async function shareObject(userId, objectId, userIds, permission) {
  const record = await EcosystemObject.findById(objectId); assertEdit(record, userId);
  const unique = [...new Set(userIds.map(sid).filter(value => value !== sid(userId)))];
  const users = await User.find({ _id: { $in: unique }, status: "active", emailVerifiedAt: { $ne: null } }).select("_id").lean();
  if (users.length !== unique.length) throw new AppError("One or more recipients are unavailable.", 404, "SHARE_RECIPIENT_NOT_FOUND");
  for (const recipient of users) {
    const existing = record.access.find(entry => sid(entry.userId) === sid(recipient._id));
    if (existing) { existing.permission = permission; existing.grantedBy = userId; existing.grantedAt = new Date(); }
    else record.access.push({ userId: recipient._id, permission, grantedBy: userId });
  }
  record.visibility = "shared"; record.version += 1; await record.save();
  await EcosystemEvent.create({ objectId: record._id, actorId: userId, eventType: "shared", metadata: { recipients: users.length, permission } });
  return { id: sid(record), visibility: record.visibility, sharedWith: record.access.length, version: record.version };
}
export async function getObjectEvents(userId, objectId) {
  const record = await EcosystemObject.findById(objectId).lean(); assertView(record, userId);
  return EcosystemEvent.find({ objectId }).sort({ createdAt: -1 }).limit(50).lean();
}
