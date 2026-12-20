import { getWorldById, isWorldId } from "./world-registry.js";

export const WORLD_HASH_PREFIX = "#world/";

export function getWorldHash(id) {
  if (!isWorldId(id)) throw new Error(`Unknown E-WORLD destination: ${id}`);
  return `${WORLD_HASH_PREFIX}${id}`;
}

export function getWorldIdFromHash(hash = "") {
  if (!hash.startsWith(WORLD_HASH_PREFIX)) return null;
  const id = hash.slice(WORLD_HASH_PREFIX.length).split(/[/?]/)[0];
  return isWorldId(id) ? id : null;
}

/**
 * Hash-based navigation is intentionally used in this first foundation
 * to coexist with the current application while a full route layer is built.
 */
export function navigateToWorld(id, options = {}) {
  const world = getWorldById(id);
  if (!world) return false;

  const nextHash = getWorldHash(id);
  if (typeof window === "undefined") return false;

  if (options.replace) {
    window.history.replaceState(null, "", nextHash);
  } else if (window.location.hash !== nextHash) {
    window.history.pushState(null, "", nextHash);
  }

  window.dispatchEvent(new PopStateEvent("popstate"));
  window.dispatchEvent(new CustomEvent("eworld:worldchange", {
    detail: { worldId: id, world },
  }));
  return true;
}
