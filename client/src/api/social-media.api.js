import { apiRequest } from "./api-client.js";

const IMAGE_LIMIT = 12 * 1024 * 1024;
const VIDEO_LIMIT = 150 * 1024 * 1024;

export async function uploadSocialMedia(file, resourceType) {
  if (!(file instanceof File)) throw new Error("Choose a file to upload.");
  const isVideo = resourceType === "video";
  const allowed = isVideo ? ["video/mp4", "video/webm", "video/quicktime"] : ["image/jpeg", "image/png", "image/webp", "image/avif"];
  if (!allowed.includes(file.type)) throw new Error(isVideo ? "Choose an MP4, WebM or MOV video." : "Choose a JPG, PNG, WebP or AVIF image.");
  if (file.size > (isVideo ? VIDEO_LIMIT : IMAGE_LIMIT)) throw new Error(isVideo ? "Videos must be 150 MB or smaller." : "Images must be 12 MB or smaller.");

  const signatureResponse = await apiRequest("/api/social/media/signatures", {
    method: "POST", authenticated: true, body: { resourceType },
  });
  const upload = signatureResponse.data.upload;
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", upload.apiKey);
  form.append("timestamp", String(upload.timestamp));
  form.append("folder", upload.folder);
  form.append("public_id", upload.publicId);
  form.append("signature", upload.signature);
  const cloudResponse = await fetch(upload.uploadUrl, { method: "POST", body: form });
  const cloudResult = await cloudResponse.json().catch(() => ({}));
  if (!cloudResponse.ok) throw new Error(cloudResult.error?.message || "The media provider could not upload this file.");

  const completeResponse = await apiRequest(`/api/social/media/${upload.assetId}/complete`, {
    method: "POST", authenticated: true,
    body: {
      version: Number(cloudResult.version),
      ...(Number.isFinite(Number(cloudResult.duration)) && Number(cloudResult.duration) > 0
        ? { duration: Number(cloudResult.duration) }
        : {}),
    },
  });
  return completeResponse.data.asset;
}

export async function getMyCreatorProfile() {
  const result = await apiRequest("/api/social/creators/me", { authenticated: true });
  return result.data.profile;
}
export async function updateMyCreatorProfile(updates) {
  const result = await apiRequest("/api/social/creators/me", { method: "PATCH", authenticated: true, body: updates });
  return result.data.profile;
}
export async function discoverSocialCreators(query = "") {
  const result = await apiRequest(`/api/social/creators/discover?q=${encodeURIComponent(query)}`, { authenticated: true });
  return result.data.creators;
}
export async function getSocialCreator(username) {
  const result = await apiRequest(`/api/social/creators/${encodeURIComponent(username)}`, { authenticated: true });
  return result.data.profile;
}
export async function getShortVideoFeed(cursor, scope = "discovery", videoType) {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  if (scope !== "discovery") params.set("scope", scope);
  if (videoType) params.set("videoType", videoType);
  const query = params.size ? `?${params.toString()}` : "";
  const result = await apiRequest(`/api/social/videos/feed${query}`, { authenticated: true });
  return result.data;
}
export async function publishShortVideo(mediaAssetId, caption, visibility, trimStart = 0, trimEnd, status = "published", coverAssetId, videoType = "video") {
  const result = await apiRequest("/api/social/videos", { method: "POST", authenticated: true, body: { mediaAssetId, caption, visibility, trimStart, status, videoType, ...(coverAssetId ? { coverAssetId } : {}), ...(trimEnd === undefined ? {} : { trimEnd }) } });
  return result.data.video;
}
export async function reactToShortVideo(videoId, type = "like") {
  const result = await apiRequest(`/api/social/videos/${videoId}/reactions`, { method: "POST", authenticated: true, body: { type } });
  return result.data.reaction;
}
export async function commentOnShortVideo(videoId, text) {
  const result = await apiRequest(`/api/social/videos/${videoId}/comments`, { method: "POST", authenticated: true, body: { text } });
  return result.data.comment;
}
export async function updateShortVideo(videoId, updates) {
  const result = await apiRequest(`/api/social/videos/${videoId}`, { method: "PATCH", authenticated: true, body: updates });
  return result.data.video;
}
export async function deleteShortVideo(videoId) {
  const result = await apiRequest(`/api/social/videos/${videoId}`, { method: "DELETE", authenticated: true });
  return result.data;
}

export async function getShortVideoComments(videoId) {
  const result = await apiRequest(`/api/social/videos/${videoId}/comments`, { authenticated: true });
  return result.data.comments;
}
