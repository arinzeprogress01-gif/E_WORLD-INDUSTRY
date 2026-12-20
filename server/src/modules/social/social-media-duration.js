export function normalizeVideoDuration(providerDurationValue, uploadDurationValue) {
  const providerDuration = Number(providerDurationValue);
  const uploadDuration = Number(uploadDurationValue);
  let duration = Number.isFinite(providerDuration) && providerDuration > 0
    ? providerDuration
    : uploadDuration;

  // Corroborate a millisecond provider value against Cloudinary's direct
  // upload response before converting it to seconds.
  if (providerDuration > 180 && uploadDuration > 0 && uploadDuration <= 180
    && Math.abs((providerDuration / 1000) - uploadDuration) < 0.5) {
    duration = uploadDuration;
  }

  return Number.isFinite(duration) && duration > 0 ? duration : null;
}
