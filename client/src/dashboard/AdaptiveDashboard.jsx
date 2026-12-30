
import { lazy, Suspense, useState } from "react";
import { useAuth } from "../context/useAuth.js";
import LanguageSwitcher from "./LanguageSwitcher.jsx";
import InstallAppButton from "./InstallAppButton.jsx";
import CosmicThemePicker from "../components/CosmicThemePicker.jsx";
import { useWorldNavigation } from "../worlds/use-world-navigation.js";

const WorldUniverseExperience = lazy(() => import("../worlds/WorldUniverseExperience.jsx"));
const WorldExperience = lazy(() => import("../worlds/WorldExperience.jsx"));
const SocialWorld = lazy(() => import("../worlds/SocialWorld.jsx"));
const ChatWorld = lazy(() => import("../worlds/ChatWorld.jsx"));
const SafeSignWorld = lazy(() => import("../worlds/SafeSignWorld.jsx"));

function ExperienceLoading({ label = "Opening your world…" }) {
  return <div className="eworld-experience-loading" role="status" aria-live="polite">{label}</div>;
}

import "./adaptive-dashboard.css";
import "./dashboard-tools.css";
import "./universe-dashboard.css";
import "../worlds/world-experience.css";
import "../human-interface.css";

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
      <Suspense fallback={<ExperienceLoading label="Opening E-Socials…" />}>
        <SocialWorld
          onBack={() => navigate(null)}
          onNavigate={(id) => navigate(id)}
        />
      </Suspense>
    );
  }

  // E-WORLD Chats has its own dedicated conversation workspace.
  if (activeWorld?.id === "chats") {
    return (
      <Suspense fallback={<ExperienceLoading label="Opening E-WORLD Chats…" />}>
        <ChatWorld onBack={() => navigate(null)} onNavigate={(id) => navigate(id)} />
      </Suspense>
    );
  }

  // SafeSign connects its six live security operations to the separately deployed SafeSign API.
  if (activeWorld?.id === "safesign") {
    return (
      <Suspense fallback={<ExperienceLoading label="Opening SafeSign…" />}>
        <SafeSignWorld onBack={() => navigate(null)} onNavigate={(id) => navigate(id)} />
      </Suspense>
    );
  }

  // Open the experience for other registered worlds.
  if (activeWorld) {
    return (
      <Suspense fallback={<ExperienceLoading />}>
        <WorldExperience
          worldId={activeWorld.id}
          onBack={() => navigate(null)}
          onNavigate={(id) => navigate(id)}
        />
      </Suspense>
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
              <div className="eworld-account-settings">
                <span className="eworld-account-settings-label">APPEARANCE</span>
                <CosmicThemePicker />
              </div>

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

      <Suspense fallback={<ExperienceLoading label="Forming your personal universe…" />}>
        <WorldUniverseExperience
          activeWorldId={activeWorldId || undefined}
          profile={profile}
          user={user}
          onUpdateProfile={updateProfile}
          onSelectWorld={() => {}}
          onEnterWorld={(id) => navigate(id)}
        />
      </Suspense>
    </div>
  );
}
