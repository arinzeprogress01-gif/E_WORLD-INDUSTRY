
import { useState } from "react";
import { useAuth } from "../context/useAuth.js";
import LanguageSwitcher from "./LanguageSwitcher.jsx";
import InstallAppButton from "./InstallAppButton.jsx";
import WorldUniverseExperience from "../worlds/WorldUniverseExperience.jsx";
import WorldExperience from "../worlds/WorldExperience.jsx";
import SocialWorld from "../worlds/SocialWorld.jsx";
import { useWorldNavigation } from "../worlds/use-world-navigation.js";

import "./adaptive-dashboard.css";
import "./dashboard-tools.css";
import "./universe-dashboard.css";
import "../worlds/world-experience.css";

export default function AdaptiveDashboard() {
  const { user, profile, logout, updateProfile } = useAuth();

  const {
    activeWorld,
    activeWorldId,
    navigate,
  } = useWorldNavigation();

  const [menuOpen, setMenuOpen] = useState(false);

  const displayName =
    user?.displayName ||
    user?.username ||
    "Explorer";

  const initials = displayName.slice(0, 1).toUpperCase();

  // Open the dedicated E-Socials experience.
  if (activeWorld?.id === "social") {
    return (
      <SocialWorld
        onBack={() => navigate(null)}
        onNavigate={(id) => navigate(id)}
      />
    );
  }

  // Open the experience for other registered worlds.
  if (activeWorld) {
    return (
      <WorldExperience
        worldId={activeWorld.id}
        onBack={() => navigate(null)}
        onNavigate={(id) => navigate(id)}
      />
    );
  }

  // Default authenticated home: the 3D universe.
  return (
    <div className="eworld-universe-app">
      <div className="eworld-universe-account-tools">
        <LanguageSwitcher />

        <InstallAppButton />

        <div className="eworld-universe-account">
          <button
            type="button"
            className="eworld-universe-avatar"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-label="Account menu"
          >
            {initials}
          </button>

          {menuOpen && (
            <div className="eworld-universe-account-menu">
              <strong>{displayName}</strong>
              <span>{user?.email}</span>

              <button
                type="button"
                onClick={() => logout()}
              >
                Sign out ↗
              </button>
            </div>
          )}
        </div>
      </div>

      <WorldUniverseExperience
        activeWorldId={activeWorldId || undefined}
        profile={profile}
        user={user}
        onUpdateProfile={updateProfile}
        onSelectWorld={() => {}}
        onEnterWorld={(id) => navigate(id)}
      />
    </div>
  );
}
