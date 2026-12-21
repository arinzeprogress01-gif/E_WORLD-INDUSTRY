import { apiRequest } from "./api-client.js";

export async function getSocialFeed(cursor, scope = "all") {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  if (scope !== "all") params.set("scope", scope);
  const query = params.size ? `?${params.toString()}` : "";
  const result = await apiRequest(`/api/social/feed${query}`, { authenticated: true });
  return result.data;
}

export async function getMySocialProfile() {
  const result = await apiRequest("/api/social/profile/me", { authenticated: true });
  return result.data.profile;
}

export async function updateMySocialProfile(bio, visibility) {
  const result = await apiRequest("/api/social/profile/me", {
    method: "PATCH", authenticated: true, body: { bio, ...(visibility ? { visibility } : {}) },
  });
  return result.data.profile;
}

export async function createSocialPost(text, visibility = "followers") {
  const result = await apiRequest("/api/social/posts", {
    method: "POST", authenticated: true, body: { text, visibility },
  });
  return result.data.post;
}

export async function reactToSocialPost(postId, type = "like") {
  const result = await apiRequest(`/api/social/posts/${postId}/reactions`, {
    method: "POST", authenticated: true, body: { type },
  });
  return result.data.reaction;
}

export async function getSocialComments(postId) {
  const result = await apiRequest(`/api/social/posts/${postId}/comments`, { authenticated: true });
  return result.data.comments;
}

export async function createSocialComment(postId, text) {
  const result = await apiRequest(`/api/social/posts/${postId}/comments`, {
    method: "POST", authenticated: true, body: { text },
  });
  return result.data.comment;
}

export async function searchSocialPeople(query, cursor) {
  const params = new URLSearchParams({ q: query });
  if (cursor) params.set("cursor", cursor);
  const result = await apiRequest(`/api/social/people?${params.toString()}`, { authenticated: true });
  return result.data;
}

export async function getSocialMemberProfile(username) {
  const result = await apiRequest(`/api/social/members/${encodeURIComponent(username)}`, { authenticated: true });
  return result.data.profile;
}

export async function followSocialMember(userId) {
  const result = await apiRequest("/api/social/follows", {
    method: "POST", authenticated: true, body: { userId },
  });
  return result.data;
}

export async function unfollowSocialMember(userId) {
  const result = await apiRequest(`/api/social/follows/${userId}`, {
    method: "DELETE", authenticated: true,
  });
  return result.data;
}

export async function blockSocialMember(userId) {
  const result = await apiRequest("/api/social/blocks", {
    method: "POST", authenticated: true, body: { userId },
  });
  return result.data;
}

export async function unblockSocialMember(userId) {
  const result = await apiRequest(`/api/social/blocks/${userId}`, {
    method: "DELETE", authenticated: true,
  });
  return result.data;
}

export async function getBlockedSocialMembers() {
  const result = await apiRequest("/api/social/blocks", { authenticated: true });
  return result.data.members;
}

export async function muteSocialMember(userId) {
  const result = await apiRequest("/api/social/mutes", {
    method: "POST", authenticated: true, body: { userId },
  });
  return result.data;
}

export async function unmuteSocialMember(userId) {
  const result = await apiRequest(`/api/social/mutes/${userId}`, {
    method: "DELETE", authenticated: true,
  });
  return result.data;
}

export async function getMutedSocialMembers() {
  const result = await apiRequest("/api/social/mutes", { authenticated: true });
  return result.data.members;
}

export async function getSocialFollowRequests() {
  const result = await apiRequest("/api/social/follow-requests", { authenticated: true });
  return result.data.requests;
}

export async function respondToSocialFollowRequest(requestId, decision) {
  const result = await apiRequest(`/api/social/follow-requests/${requestId}/respond`, {
    method: "POST", authenticated: true, body: { decision },
  });
  return result.data;
}

export async function reportSocialTarget(targetType, targetId, category, description = "", evidence = []) {
  const result = await apiRequest("/api/social/reports", {
    method: "POST", authenticated: true,
    body: { targetType, targetId, category, description, evidence },
  });
  return result.data.report;
}

export async function deleteMySocialPost(postId) {
  const result = await apiRequest(`/api/social/posts/${postId}`, {
    method: "DELETE", authenticated: true,
  });
  return result.data;
}

export async function deleteMySocialComment(commentId) {
  const result = await apiRequest(`/api/social/comments/${commentId}`, {
    method: "DELETE", authenticated: true,
  });
  return result.data;
}
