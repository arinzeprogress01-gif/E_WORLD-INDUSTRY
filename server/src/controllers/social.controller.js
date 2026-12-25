import {
  getMySocialProfile as getProfile,
  updateMySocialProfile as updateProfile,
  getFeed as loadFeed,
  createPost as publishPost,
  toggleReaction as reactToPost,
  createComment as addComment,
  getComments as loadComments,
  followUser as followMember,
  unfollowUser as unfollowMember,
  searchPeople as findPeople,
  getMemberProfile as loadMemberProfile,
} from "../modules/social/social.service.js";

export async function getMySocialProfile(req, res) {
  const profile = await getProfile(req.auth.userId);
  res.status(200).json({ success: true, message: "Social profile retrieved.", data: { profile }, requestId: req.requestId });
}

export async function updateMySocialProfile(req, res) {
  const profile = await updateProfile(req.auth.userId, req.validatedBody);
  res.status(200).json({ success: true, message: "Social profile updated.", data: { profile }, requestId: req.requestId });
}

export async function getFeed(req, res) {
  const feed = await loadFeed(req.auth.userId, req.query.cursor, req.query.scope === "following" ? "following" : req.query.scope === "for-you" ? "for-you" : "all");
  res.status(200).json({ success: true, message: "Social feed retrieved.", data: feed, requestId: req.requestId });
}

export async function createPost(req, res) {
  const post = await publishPost(req.auth.userId, req.validatedBody);
  res.status(201).json({ success: true, message: "Post published.", data: { post }, requestId: req.requestId });
}

export async function toggleReaction(req, res) {
  const reaction = await reactToPost(req.auth.userId, req.params.postId, req.validatedBody.type);
  res.status(200).json({ success: true, message: "Reaction updated.", data: { reaction }, requestId: req.requestId });
}

export async function createComment(req, res) {
  const comment = await addComment(req.auth.userId, req.params.postId, req.validatedBody);
  res.status(201).json({ success: true, message: "Comment published.", data: { comment }, requestId: req.requestId });
}

export async function getComments(req, res) {
  const comments = await loadComments(req.auth.userId, req.params.postId);
  res.status(200).json({ success: true, message: "Comments retrieved.", data: { comments }, requestId: req.requestId });
}

export async function followUser(req, res) {
  const result = await followMember(req.auth.userId, req.validatedBody.userId);
  res.status(200).json({ success: true, message: "Member followed.", data: result, requestId: req.requestId });
}

export async function unfollowUser(req, res) {
  const result = await unfollowMember(req.auth.userId, req.params.userId);
  res.status(200).json({ success: true, message: "Member unfollowed.", data: result, requestId: req.requestId });
}

export async function searchPeople(req, res) {
  const result = await findPeople(req.auth.userId, String(req.query.q || ""), req.query.cursor || null);
  res.status(200).json({ success: true, message: "Members retrieved.", data: result, requestId: req.requestId });
}

export async function getMemberProfile(req, res) {
  const profile = await loadMemberProfile(req.auth.userId, req.params.username);
  res.status(200).json({ success: true, message: "Member profile retrieved.", data: { profile }, requestId: req.requestId });
}
