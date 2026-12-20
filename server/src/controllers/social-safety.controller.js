import {
  blockMember as block, unblockMember as unblock, muteMember as mute, unmuteMember as unmute,
  listBlockedMembers as blocked, listMutedMembers as muted, listFollowRequests as requests,
  respondToFollowRequest as respond, reportSocialTarget as report, deleteOwnPost as removePost,
  deleteOwnComment as removeComment,
} from "../modules/social/social-safety.service.js";

export async function blockMember(req, res) {
  const result = await block(req.auth.userId, req.validatedBody.userId);
  res.status(200).json({ success: true, message: "Member blocked.", data: result, requestId: req.requestId });
}
export async function unblockMember(req, res) {
  const result = await unblock(req.auth.userId, req.params.userId);
  res.status(200).json({ success: true, message: "Member unblocked.", data: result, requestId: req.requestId });
}
export async function muteMember(req, res) {
  const result = await mute(req.auth.userId, req.validatedBody.userId);
  res.status(200).json({ success: true, message: "Member muted.", data: result, requestId: req.requestId });
}
export async function unmuteMember(req, res) {
  const result = await unmute(req.auth.userId, req.params.userId);
  res.status(200).json({ success: true, message: "Member unmuted.", data: result, requestId: req.requestId });
}
export async function listBlockedMembers(req, res) {
  const members = await blocked(req.auth.userId);
  res.status(200).json({ success: true, data: { members }, requestId: req.requestId });
}
export async function listMutedMembers(req, res) {
  const members = await muted(req.auth.userId);
  res.status(200).json({ success: true, data: { members }, requestId: req.requestId });
}
export async function listFollowRequests(req, res) {
  const followRequests = await requests(req.auth.userId);
  res.status(200).json({ success: true, data: { requests: followRequests }, requestId: req.requestId });
}
export async function respondToFollowRequest(req, res) {
  const result = await respond(req.auth.userId, req.params.requestId, req.validatedBody.decision);
  res.status(200).json({ success: true, message: "Follow request updated.", data: result, requestId: req.requestId });
}
export async function reportSocialTarget(req, res) {
  const result = await report(req.auth.userId, req.validatedBody);
  res.status(201).json({ success: true, message: result.message, data: { report: result }, requestId: req.requestId });
}
export async function deleteOwnPost(req, res) {
  const result = await removePost(req.auth.userId, req.params.postId);
  res.status(200).json({ success: true, message: "Post deleted.", data: result, requestId: req.requestId });
}
export async function deleteOwnComment(req, res) {
  const result = await removeComment(req.auth.userId, req.params.commentId);
  res.status(200).json({ success: true, message: "Comment deleted.", data: result, requestId: req.requestId });
}
