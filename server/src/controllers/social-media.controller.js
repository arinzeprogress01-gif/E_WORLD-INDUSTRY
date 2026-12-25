import {
  createMediaUploadSignature, completeMediaUpload, updateCreatorProfile, getMyCreatorProfile,
  getCreatorProfile, discoverCreators, createShortVideo, getShortVideoFeed,
  reactToShortVideo, commentOnShortVideo, getShortVideoComments, deleteShortVideo, updateShortVideo,
} from "../modules/social/social-media.service.js";

export async function createUploadSignature(req, res) {
  const result = await createMediaUploadSignature(req.auth.userId, req.validatedBody.resourceType);
  res.status(201).json({ success: true, message: "Secure upload signature created.", data: { upload: result }, requestId: req.requestId });
}
export async function completeUpload(req, res) {
  const asset = await completeMediaUpload(req.auth.userId, req.params.assetId, req.validatedBody.version, req.validatedBody.duration);
  res.status(200).json({ success: true, message: "Media upload verified.", data: { asset }, requestId: req.requestId });
}
export async function getMyCreator(req, res) {
  const profile = await getMyCreatorProfile(req.auth.userId);
  res.status(200).json({ success: true, data: { profile }, requestId: req.requestId });
}
export async function updateMyCreator(req, res) {
  const profile = await updateCreatorProfile(req.auth.userId, req.validatedBody);
  res.status(200).json({ success: true, message: "Creator profile updated.", data: { profile }, requestId: req.requestId });
}
export async function getCreator(req, res) {
  const profile = await getCreatorProfile(req.auth.userId, req.params.username);
  res.status(200).json({ success: true, data: { profile }, requestId: req.requestId });
}
export async function discoverCreatorList(req, res) {
  const creators = await discoverCreators(req.auth.userId, req.query.q || "");
  res.status(200).json({ success: true, data: { creators }, requestId: req.requestId });
}
export async function publishShortVideo(req, res) {
  const video = await createShortVideo(req.auth.userId, req.validatedBody);
  res.status(201).json({ success: true, message: "Short video published.", data: { video }, requestId: req.requestId });
}
export async function loadShortVideoFeed(req, res) {
  const feed = await getShortVideoFeed(req.auth.userId, req.query.cursor, req.query.scope === "mine" ? "mine" : req.query.scope === "following" ? "following" : req.query.scope === "for-you" ? "for-you" : "discovery", req.query.videoType === "short" ? "short" : req.query.videoType === "video" ? "video" : null);
  res.status(200).json({ success: true, data: feed, requestId: req.requestId });
}
export async function reactShortVideo(req, res) {
  const reaction = await reactToShortVideo(req.auth.userId, req.params.videoId, req.validatedBody.type);
  res.status(200).json({ success: true, data: { reaction }, requestId: req.requestId });
}
export async function commentShortVideo(req, res) {
  const comment = await commentOnShortVideo(req.auth.userId, req.params.videoId, req.validatedBody.text);
  res.status(201).json({ success: true, data: { comment }, requestId: req.requestId });
}
export async function removeShortVideo(req, res) {
  const result = await deleteShortVideo(req.auth.userId, req.params.videoId);
  res.status(200).json({ success: true, data: result, requestId: req.requestId });
}

export async function loadShortVideoComments(req, res) {
  const comments = await getShortVideoComments(req.auth.userId, req.params.videoId);
  res.status(200).json({ success: true, data: { comments }, requestId: req.requestId });
}

export async function editShortVideo(req, res) {
  const video = await updateShortVideo(req.auth.userId, req.params.videoId, req.validatedBody);
  res.status(200).json({ success: true, message: "Video updated.", data: { video }, requestId: req.requestId });
}
