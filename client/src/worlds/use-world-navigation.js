import { useCallback, useEffect, useState } from "react";
import { getWorldIdFromHash, navigateToWorld } from "./world-navigation.js";
import { getWorldById, WORLD_REGISTRY } from "./world-registry.js";

export function useWorldNavigation(defaultWorldId = "discover") {
  const [activeWorldId, setActiveWorldId] = useState(() => {
    if (typeof window === "undefined") return null;
    return getWorldIdFromHash(window.location.hash);
  });

  useEffect(() => {
    const sync = () => setActiveWorldId(getWorldIdFromHash(window.location.hash));
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    window.addEventListener("eworld:worldchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("eworld:worldchange", sync);
    };
  }, []);

  const activeWorld = activeWorldId ? getWorldById(activeWorldId) : null;
  const navigate = useCallback((id, options) => {
    if (id === null || id === "home") {
      if (typeof window !== "undefined") {
        if (options?.replace) window.history.replaceState(null, "", window.location.pathname + window.location.search);
        else window.history.pushState(null, "", window.location.pathname + window.location.search);
        window.dispatchEvent(new PopStateEvent("popstate"));
        window.dispatchEvent(new CustomEvent("eworld:worldchange", { detail: { worldId: null } }));
      }
      return true;
    }
    return navigateToWorld(id, options);
  }, []);

  return { activeWorld, activeWorldId, navigate, worlds: WORLD_REGISTRY, defaultWorldId };
}
