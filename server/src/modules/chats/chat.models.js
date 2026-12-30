import mongoose from "mongoose";

const memberSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  role: { type: String, enum: ["owner", "admin", "member"], default: "member" },
  joinedAt: { type: Date, default: Date.now },
  lastReadAt: { type: Date, default: null },
  mutedUntil: { type: Date, default: null },
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  kind: { type: String, enum: ["direct", "group", "room"], required: true },
  title: { type: String, trim: true, maxlength: 100, default: "" },
  directKey: { type: String, default: undefined, unique: true, sparse: true },
  members: { type: [memberSchema], validate: value => value.length >= 2 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  lastMessageAt: { type: Date, default: Date.now },
  archivedAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false });
conversationSchema.index({ "members.userId": 1, lastMessageAt: -1 });

const attachmentSchema = new mongoose.Schema({
  kind: { type: String, enum: ["image", "video", "audio", "document"], required: true },
  assetId: { type: String, required: true, maxlength: 160 },
  fileName: { type: String, trim: true, maxlength: 180, default: "" },
  mimeType: { type: String, trim: true, maxlength: 120, default: "" },
  sizeBytes: { type: Number, min: 0, max: 50 * 1024 * 1024, default: 0 },
  url: { type: String, required: true, maxlength: 2048 },
}, { _id: false });

const reactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  emoji: { type: String, required: true, maxlength: 16 },
}, { _id: false });

const messageSchema = new mongoose.Schema({
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "ChatConversation", required: true, index: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, trim: true, maxlength: 5000, default: "" },
  attachments: { type: [attachmentSchema], default: [] },
  replyToId: { type: mongoose.Schema.Types.ObjectId, ref: "ChatMessage", default: null },
  reactions: { type: [reactionSchema], default: [] },
  editedAt: { type: Date, default: null },
  deletedAt: { type: Date, default: null },
  deliveredAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false });
messageSchema.index({ conversationId: 1, createdAt: -1 });

const typingSchema = new mongoose.Schema({
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "ChatConversation", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { timestamps: true, versionKey: false });
typingSchema.index({ conversationId: 1, userId: 1 }, { unique: true });

export const ChatConversation = mongoose.models.ChatConversation || mongoose.model("ChatConversation", conversationSchema);
export const ChatMessage = mongoose.models.ChatMessage || mongoose.model("ChatMessage", messageSchema);
export const ChatTyping = mongoose.models.ChatTyping || mongoose.model("ChatTyping", typingSchema);
