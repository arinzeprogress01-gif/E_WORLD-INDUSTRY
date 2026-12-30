import mongoose from "mongoose";
import AppError from "../../utils/AppError.js";
import User from "../identity/users/user.model.js";
import { ChatConversation, ChatMessage, ChatTyping } from "./chat.models.js";

const id = value => String(value?._id || value);
const memberOf = (conversation, userId) => conversation.members.some(member => id(member.userId) === id(userId));
function requireMember(conversation, userId) {
  if (!conversation || !memberOf(conversation, userId)) throw new AppError("This conversation is unavailable.", 404, "CONVERSATION_NOT_FOUND");
}
function serializeConversation(conversation, userId) {
  const own = conversation.members.find(member => id(member.userId) === id(userId));
  const others = conversation.members.filter(member => id(member.userId) !== id(userId)).map(member => ({
    id: id(member.userId?._id || member.userId),
    username: member.userId?.username || "member",
    displayName: member.userId?.displayName || "E-WORLD member",
  }));
  return {
    id: id(conversation), kind: conversation.kind, title: conversation.title,
    members: others, memberCount: conversation.members.length,
    role: own?.role || "member", lastMessageAt: conversation.lastMessageAt,
    createdAt: conversation.createdAt,
  };
}

export async function listConversations(userId) {
  const rows = await ChatConversation.find({ "members.userId": userId, archivedAt: null })
    .sort({ lastMessageAt: -1 }).limit(100)
    .populate("members.userId", "username displayName").lean();
  const ids = rows.map(row => row._id);
  const latest = await ChatMessage.aggregate([
    { $match: { conversationId: { $in: ids }, deletedAt: null } },
    { $sort: { createdAt: -1 } },
    { $group: { _id: "$conversationId", message: { $first: "$$ROOT" } } },
  ]);
  const byConversation = new Map(latest.map(row => [id(row._id), row.message]));
  return rows.map(row => {
    const message = byConversation.get(id(row._id));
    return { ...serializeConversation(row, userId), lastMessage: message ? {
      id: id(message._id), senderId: id(message.senderId), text: message.text,
      attachmentCount: message.attachments?.length || 0, createdAt: message.createdAt,
    } : null };
  });
}

export async function createConversation(userId, input) {
  const participantIds = [...new Set([...input.participantIds.map(id), id(userId)])];
  if (input.kind === "direct" && participantIds.length !== 2) throw new AppError("A direct conversation must have exactly two members.", 400, "INVALID_DIRECT_MEMBERS");
  if (input.kind !== "direct" && participantIds.length < 2) throw new AppError("A conversation needs at least two members.", 400, "INVALID_MEMBERS");
  const users = await User.find({ _id: { $in: participantIds }, status: "active", emailVerifiedAt: { $ne: null } }).select("_id").lean();
  if (users.length !== participantIds.length) throw new AppError("One or more members could not be added.", 404, "MEMBER_NOT_FOUND");
  const directKey = input.kind === "direct" ? participantIds.sort().join(":") : null;
  if (directKey) {
    const existing = await ChatConversation.findOne({ directKey }).populate("members.userId", "username displayName");
    if (existing) return serializeConversation(existing, userId);
  }
  try {
    const conversation = await ChatConversation.create({
      kind: input.kind, title: input.title, ...(directKey ? { directKey } : {}), createdBy: userId,
      members: participantIds.map(memberId => ({ userId: memberId, role: memberId === id(userId) ? "owner" : "member" })),
    });
    await conversation.populate("members.userId", "username displayName");
    return serializeConversation(conversation, userId);
  } catch (error) {
    if (error?.code === 11000 && directKey) {
      const existing = await ChatConversation.findOne({ directKey }).populate("members.userId", "username displayName");
      if (existing) return serializeConversation(existing, userId);
    }
    throw error;
  }
}

export async function getMessages(userId, conversationId, before, limit = 50) {
  if (!mongoose.isValidObjectId(conversationId)) throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
  const conversation = await ChatConversation.findById(conversationId);
  requireMember(conversation, userId);
  const query = { conversationId, ...(before ? { createdAt: { $lt: new Date(before) } } : {}) };
  const messages = await ChatMessage.find(query).sort({ createdAt: -1 }).limit(Math.min(100, Math.max(1, Number(limit) || 50)))
    .populate("senderId", "username displayName").populate("replyToId", "text senderId").lean();
  await ChatMessage.updateMany({ conversationId, senderId: { $ne: userId }, deliveredAt: null, _id: { $in: messages.map(message => message._id) } }, { $set: { deliveredAt: new Date() } });
  return messages.reverse().map(message => ({
    id: id(message._id), conversationId: id(message.conversationId), currentUserId: id(userId),
    sender: { id: id(message.senderId?._id), username: message.senderId?.username, displayName: message.senderId?.displayName },
    text: message.deletedAt ? "This message was deleted." : message.text,
    attachments: message.deletedAt ? [] : message.attachments,
    replyTo: message.replyToId ? { id: id(message.replyToId._id), text: message.replyToId.text } : null,
    reactions: message.reactions.map(reaction => ({ userId: id(reaction.userId), emoji: reaction.emoji })),
    editedAt: message.editedAt, deliveredAt: message.deliveredAt, deleted: Boolean(message.deletedAt), createdAt: message.createdAt,
  }));
}

export async function sendMessage(userId, conversationId, input) {
  const conversation = await ChatConversation.findById(conversationId);
  requireMember(conversation, userId);
  if (input.replyToId) {
    const parent = await ChatMessage.findOne({ _id: input.replyToId, conversationId, deletedAt: null });
    if (!parent) throw new AppError("The message being replied to is unavailable.", 404, "REPLY_NOT_FOUND");
  }
  const message = await ChatMessage.create({ conversationId, senderId: userId, ...input });
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();
  await ChatTyping.deleteOne({ conversationId, userId });
  await message.populate("senderId", "username displayName");
  return { id: id(message), conversationId: id(conversation), currentUserId: id(userId), sender: { id: id(userId), username: message.senderId.username, displayName: message.senderId.displayName }, text: message.text, attachments: message.attachments, reactions: [], editedAt: null, deleted: false, createdAt: message.createdAt };
}

export async function editMessage(userId, messageId, text) {
  const message = await ChatMessage.findOne({ _id: messageId, senderId: userId, deletedAt: null });
  if (!message) throw new AppError("Message not found or you cannot edit it.", 404, "MESSAGE_NOT_FOUND");
  message.text = text; message.editedAt = new Date(); await message.save();
  return { id: id(message), text: message.text, editedAt: message.editedAt };
}
export async function deleteMessage(userId, messageId) {
  const message = await ChatMessage.findOne({ _id: messageId, senderId: userId, deletedAt: null });
  if (!message) throw new AppError("Message not found or you cannot delete it.", 404, "MESSAGE_NOT_FOUND");
  message.text = ""; message.attachments = []; message.deletedAt = new Date(); await message.save();
  return { id: id(message), deleted: true };
}
export async function toggleReaction(userId, messageId, emoji) {
  const message = await ChatMessage.findOne({ _id: messageId, deletedAt: null });
  if (!message) throw new AppError("Message not found.", 404, "MESSAGE_NOT_FOUND");
  const conversation = await ChatConversation.findById(message.conversationId); requireMember(conversation, userId);
  const current = message.reactions.findIndex(reaction => id(reaction.userId) === id(userId));
  if (current >= 0 && message.reactions[current].emoji === emoji) message.reactions.splice(current, 1);
  else if (current >= 0) message.reactions[current].emoji = emoji;
  else message.reactions.push({ userId, emoji });
  await message.save();
  return message.reactions.map(reaction => ({ userId: id(reaction.userId), emoji: reaction.emoji }));
}
export async function markRead(userId, conversationId) {
  const conversation = await ChatConversation.findById(conversationId); requireMember(conversation, userId);
  const member = conversation.members.find(entry => id(entry.userId) === id(userId)); member.lastReadAt = new Date(); await conversation.save();
  return { lastReadAt: member.lastReadAt };
}
export async function setTyping(userId, conversationId, typing) {
  const conversation = await ChatConversation.findById(conversationId); requireMember(conversation, userId);
  if (!typing) { await ChatTyping.deleteOne({ conversationId, userId }); return []; }
  await ChatTyping.findOneAndUpdate({ conversationId, userId }, { $set: { expiresAt: new Date(Date.now() + 8000) } }, { upsert: true, new: true });
  return getTyping(userId, conversationId);
}
export async function getTyping(userId, conversationId) {
  const conversation = await ChatConversation.findById(conversationId); requireMember(conversation, userId);
  const rows = await ChatTyping.find({ conversationId, userId: { $ne: userId }, expiresAt: { $gt: new Date() } }).populate("userId", "username displayName").lean();
  return rows.map(row => ({ id: id(row.userId._id), username: row.userId.username, displayName: row.userId.displayName }));
}
export async function addMember(userId, conversationId, targetId, role = "member") {
  const conversation = await ChatConversation.findById(conversationId); requireMember(conversation, userId);
  const actor = conversation.members.find(member => id(member.userId) === id(userId));
  if (conversation.kind === "direct" || !["owner", "admin"].includes(actor.role)) throw new AppError("You do not have permission to add members.", 403, "CHAT_PERMISSION_DENIED");
  const target = await User.findOne({ _id: targetId, status: "active", emailVerifiedAt: { $ne: null } }).select("_id");
  if (!target) throw new AppError("Member not found.", 404, "MEMBER_NOT_FOUND");
  if (!memberOf(conversation, targetId)) conversation.members.push({ userId: targetId, role });
  await conversation.save(); return { memberCount: conversation.members.length };
}

export async function getReadReceipts(userId,conversationId) {
  const conversation=await ChatConversation.findById(conversationId).populate("members.userId","username displayName");
  requireMember(conversation,userId);
  return conversation.members.map(member=>({userId:id(member.userId?._id||member.userId),username:member.userId?.username||"member",displayName:member.userId?.displayName||"E-WORLD member",lastReadAt:member.lastReadAt||null,role:member.role}));
}
