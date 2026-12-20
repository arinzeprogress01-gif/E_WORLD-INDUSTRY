/**
 * Lightweight capability profile for deciding how much visual work to run.
 * Never use this to block core functionality; it only selects presentation quality.
 */
export function getDeviceProfile() {
  if (typeof window === "undefined") {
    return { tier: "standard", allow3D: false, reducedMotion: true, maxPixelRatio: 1 };
  }

  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const saveData = Boolean(connection?.saveData);
  const memory = Number(navigator.deviceMemory || 0);
  const cores = Number(navigator.hardwareConcurrency || 0);
  const constrained = saveData || (memory > 0 && memory <= 4) || (cores > 0 && cores <= 4);

  if (reducedMotion || constrained) {
    return {
      tier: "lite",
      allow3D: !reducedMotion && !saveData,
      reducedMotion,
      maxPixelRatio: 1,
    };
  }

  return {
    tier: "rich",
    allow3D: true,
    reducedMotion: false,
    maxPixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
  };
}

export function shouldRenderAnimation({ visible = true, documentVisible = true } = {}) {
  if (typeof document === "undefined") return false;
  if (document.hidden || !documentVisible || !visible) return false;
  return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
