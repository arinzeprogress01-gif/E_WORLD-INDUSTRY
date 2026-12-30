import { apiRequest } from "./api-client.js";

export async function getChatConversations() {
  const result = await apiRequest("/api/chats/conversations", { authenticated: true });
  return result.data.conversations;
}
export async function createChatConversation(kind, participantIds, title = "") {
  const result = await apiRequest("/api/chats/conversations", { method: "POST", authenticated: true, body: { kind, participantIds, title } });
  return result.data.conversation;
}
export async function getChatMessages(conversationId) {
  const result = await apiRequest(`/api/chats/conversations/${conversationId}/messages?limit=80`, { authenticated: true });
  return result.data.messages;
}
export async function sendChatMessage(conversationId, text, replyToId = null) {
  const result = await apiRequest(`/api/chats/conversations/${conversationId}/messages`, { method: "POST", authenticated: true, body: { text, replyToId } });
  return result.data.message;
}
export async function markChatRead(conversationId) {
  return apiRequest(`/api/chats/conversations/${conversationId}/read`, { method: "POST", authenticated: true });
}
export async function setChatTyping(conversationId, typing) {
  return apiRequest(`/api/chats/conversations/${conversationId}/typing`, { method: "POST", authenticated: true, body: { typing } });
}
export async function getChatTyping(conversationId) {
  const result = await apiRequest(`/api/chats/conversations/${conversationId}/typing`, { authenticated: true });
  return result.data.typing;
}
export async function reactToChatMessage(messageId, emoji) {
  const result = await apiRequest(`/api/chats/messages/${messageId}/reactions`, { method: "POST", authenticated: true, body: { emoji } });
  return result.data.reactions;
}

export async function editChatMessage(messageId, text) {
  const result = await apiRequest(`/api/chats/messages/${messageId}`, { method: "PATCH", authenticated: true, body: { text } });
  return result.data.message;
}
export async function deleteChatMessage(messageId) {
  const result = await apiRequest(`/api/chats/messages/${messageId}`, { method: "DELETE", authenticated: true });
  return result.data;
}

export async function getChatReadReceipts(conversationId) {
  const result = await apiRequest(`/api/chats/conversations/${conversationId}/receipts`, { authenticated: true });
  return result.data.receipts;
}
