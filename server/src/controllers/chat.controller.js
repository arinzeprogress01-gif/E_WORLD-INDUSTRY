import * as chats from "../modules/chats/chat.service.js";
const ok = (res, message, data, status = 200) => res.status(status).json({ success: true, message, data, requestId: res.req.requestId });
export async function listConversations(req,res){ return ok(res,"Conversations retrieved.",{conversations:await chats.listConversations(req.auth.userId)}); }
export async function createConversation(req,res){ return ok(res,"Conversation created.",{conversation:await chats.createConversation(req.auth.userId,req.validatedBody)},201); }
export async function getMessages(req,res){ return ok(res,"Messages retrieved.",{messages:await chats.getMessages(req.auth.userId,req.params.conversationId,req.query.before,req.query.limit)}); }
export async function sendMessage(req,res){ return ok(res,"Message sent.",{message:await chats.sendMessage(req.auth.userId,req.params.conversationId,req.validatedBody)},201); }
export async function editMessage(req,res){ return ok(res,"Message updated.",{message:await chats.editMessage(req.auth.userId,req.params.messageId,req.validatedBody.text)}); }
export async function deleteMessage(req,res){ return ok(res,"Message deleted.",await chats.deleteMessage(req.auth.userId,req.params.messageId)); }
export async function toggleReaction(req,res){ return ok(res,"Reaction updated.",{reactions:await chats.toggleReaction(req.auth.userId,req.params.messageId,req.validatedBody.emoji)}); }
export async function markRead(req,res){ return ok(res,"Conversation marked read.",await chats.markRead(req.auth.userId,req.params.conversationId)); }
export async function setTyping(req,res){ return ok(res,"Typing state updated.",{typing:await chats.setTyping(req.auth.userId,req.params.conversationId,req.validatedBody.typing)}); }
export async function getTyping(req,res){ return ok(res,"Typing state retrieved.",{typing:await chats.getTyping(req.auth.userId,req.params.conversationId)}); }
export async function addMember(req,res){ return ok(res,"Member added.",await chats.addMember(req.auth.userId,req.params.conversationId,req.validatedBody.userId,req.validatedBody.role),201); }

export async function getReadReceipts(req,res){ return ok(res,"Read receipts retrieved.",{receipts:await chats.getReadReceipts(req.auth.userId,req.params.conversationId)}); }
