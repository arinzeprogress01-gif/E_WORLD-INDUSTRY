
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import "./App.css";
import "./immersive-world.css";

import WorldPortals from "./components/WorldPortals.jsx";
import WorldPlayers from "./components/WorldPlayers.jsx";
import WorldNavigation from "./components/WorldNavigation.jsx";
import CosmicThemePicker from "./components/CosmicThemePicker.jsx";
import WorldIcon from "./components/WorldIcon.jsx";

import AuthEntryActions from "./components/auth/AuthEntryActions.jsx";
import { useAuth } from "./context/useAuth.js";
import AuthGateway from "./components/auth/AuthGateway.jsx";
//import { toast } from "./components/notifications/notificationStore.js";
import CosmicReturnExperience from "./components/cosmic/CosmicReturnExperience.jsx";
import OnboardingExperience from "./components/onboarding/OnboardingExperience.jsx";
import AdaptiveDashboard from "./dashboard/AdaptiveDashboard.jsx";
import LegalDocument from "./legal/LegalDocument.jsx";

const districts = [
  { id: "discover", icon: "discover", color: "violet" },
  { id: "learning", icon: "learning", color: "blue" },
  { id: "entertainment", icon: "entertainment", color: "pink" },
  { id: "social", icon: "social", color: "orange" },
  { id: "opportunities", icon: "opportunities", color: "green" },
  { id: "marketplace", icon: "marketplace", color: "gold" },
];

function getInitialDistrict() {
  if (typeof window === "undefined") return "home";

  const match = window.location.hash.match(/^#district\/([a-z-]+)$/);
  const districtId = match?.[1];

  return districts.some((district) => district.id === districtId)
    ? districtId
    : "home";
}

const initialCards = [
  {
    id: 1,
    titleKey: "experiences.discover.title",
    descriptionKey: "experiences.discover.description",
    actionKey: "experiences.discover.action",
    icon: "✳",
    className: "feature-card",
    district: "discover",
  },
  {
    id: 2,
    titleKey: "experiences.learning.title",
    descriptionKey: "experiences.learning.description",
    actionKey: "experiences.learning.action",
    icon: "⌘",
    className: "learning-card",
    district: "learning",
  },
  {
    id: 3,
    titleKey: "experiences.opportunities.title",
    descriptionKey: "experiences.opportunities.description",
    actionKey: "experiences.opportunities.action",
    icon: "↗",
    className: "opportunity-card",
    district: "opportunities",
  },
];

const quickLinks = [
  { icon: "◷", labelKey: "home.continueExploring" },
  { icon: "✧", labelKey: "home.ideasForYou" },
  { icon: "⌖", labelKey: "home.savedSpaces" },
];

const perspectives = [
  "home.description",
  "home.possibilitiesDescription",
  "home.footer",
  "districts.discover.description",
];


function asArray(value) {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

const interestDistricts = {
  Technology: ["learning"],
  Science: ["learning"],
  Business: ["opportunities", "marketplace"],
  "Art & Design": ["entertainment"],
  Music: ["entertainment"],
  Gaming: ["entertainment"],
  Sports: ["entertainment"],
  Learning: ["learning"],
  Entertainment: ["entertainment"],
  Community: ["social"],
  Fashion: ["marketplace"],
  Travel: ["discover"],
};

const goalDistricts = {
  "Learn new skills": ["learning"],
  "Meet people": ["social"],
  "Find opportunities": ["opportunities"],
  "Build a business": ["opportunities", "marketplace"],
  "Create things": ["entertainment"],
  "Stay informed": ["discover"],
  "Relax and explore": ["entertainment", "discover"],
};

function getPersonalizedDistricts(profile) {
  const priority = new Set();

  asArray(profile?.interests).forEach((interest) => {
    (interestDistricts[interest] || []).forEach((id) => priority.add(id));
  });

  asArray(profile?.goals).forEach((goal) => {
    (goalDistricts[goal] || []).forEach((id) => priority.add(id));
  });

  return [...districts].sort(
    (a, b) => Number(priority.has(b.id)) - Number(priority.has(a.id))
  );
}

/* =========================================================
   LIVING SPACE ENGINE
========================================================= */

const livingSpaceItems = [
  {
    id: "learning",
    icon: "✳",
    className: "space-learning",
    x: 4,
    y: 7,
    district: "learning",
  },
  {
    id: "opportunities",
    icon: "↗",
    className: "space-opportunities",
    x: 54,
    y: 8,
    district: "opportunities",
  },
  {
    id: "entertainment",
    icon: "◉",
    className: "space-entertainment",
    x: 4,
    y: 53,
    district: "entertainment",
  },
  {
    id: "community",
    icon: "⌘",
    className: "space-community",
    x: 54,
    y: 54,
    district: "social",
  },
];

function loadSpacePositions() {
  try {
    const saved = localStorage.getItem("eworld-living-space");
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

function LivingSpace({ onOpenSpace }) {
  const { t } = useTranslation();

  const canvasRef = useRef(null);
  const dragRef = useRef(null);

  const [positions, setPositions] = useState(loadSpacePositions);
  const [activeItem, setActiveItem] = useState(null);

  const persistPositions = (next) => {
    try {
      localStorage.setItem("eworld-living-space", JSON.stringify(next));
    } catch {
      console.warn("Could not save Living Space layout.");
    }
  };

  const startDrag = (event, item) => {
    if (event.button !== 0) return;

    const itemRect = event.currentTarget.getBoundingClientRect();

    dragRef.current = {
      id: item.id,
      pointerId: event.pointerId,
      offsetX: event.clientX - itemRect.left,
      offsetY: event.clientY - itemRect.top,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
    setActiveItem(item.id);
  };

  const moveItem = (event) => {
    if (!dragRef.current || !canvasRef.current) return;

    const drag = dragRef.current;
    const canvasRect = canvasRef.current.getBoundingClientRect();
    const itemRect = event.currentTarget.getBoundingClientRect();

    if (
      Math.abs(event.clientX - drag.startX) > 4 ||
      Math.abs(event.clientY - drag.startY) > 4
    ) {
      drag.moved = true;
    }

    if (!drag.moved) return;

    const maxX = Math.max(0, canvasRect.width - itemRect.width);
    const maxY = Math.max(0, canvasRect.height - itemRect.height);

    const left = Math.min(
      maxX,
      Math.max(0, event.clientX - canvasRect.left - drag.offsetX)
    );

    const top = Math.min(
      maxY,
      Math.max(0, event.clientY - canvasRect.top - drag.offsetY)
    );

    const nextPosition = {
      x: (left / canvasRect.width) * 100,
      y: (top / canvasRect.height) * 100,
    };

    setPositions((previous) => {
      const next = { ...previous, [drag.id]: nextPosition };
      persistPositions(next);
      return next;
    });
  };

  const stopDrag = () => {
    if (!dragRef.current) return;

    dragRef.current = null;
    setActiveItem(null);
  };

  const resetSpace = () => {
    try {
      localStorage.removeItem("eworld-living-space");
    } catch {
      console.warn("Could not reset saved layout.");
    }

    setPositions({});
    setActiveItem(null);
  };

  return (
    <section className="living-space-section">
      <div className="living-space-heading">
        <div>
          <span className="eyebrow">{t("home.savedSpaces")}</span>
          <h2>{t("common.yourWorld")}</h2>
          <p>{t("home.description")}</p>
        </div>

        <button
          className="space-reset-button"
          onClick={resetSpace}
          type="button"
          aria-label={t("common.cancel")}
        >
          {t("common.cancel")} ↺
        </button>
      </div>

      <div className="living-space-canvas" ref={canvasRef}>
        <div className="space-grid-glow" />

        <div className="space-center-orb">
          <span>EW</span>
        </div>

        {livingSpaceItems.map((item) => {
          const position = positions[item.id] || {
            x: item.x,
            y: item.y,
          };

          const districtKey =
            item.district === "social" ? "social" : item.district;

          return (
            <article
              key={item.id}
              className={`living-space-object ${item.className} ${activeItem === item.id ? "is-dragging" : ""
                }`}
              style={{
                left: `${position.x}%`,
                top: `${position.y}%`,
              }}
              onPointerDown={(event) => startDrag(event, item)}
              onPointerMove={moveItem}
              onPointerUp={stopDrag}
              onPointerCancel={stopDrag}
              onClick={() => {
                const moved = dragRef.current?.moved;
                if (!moved) onOpenSpace(item.district);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onOpenSpace(item.district);
                }
              }}
              aria-label={`${t(`districts.${districtKey}.name`)} — ${t(
                "common.explore"
              )}`}
            >
              <div className="space-object-top">
                <span className="space-object-icon">{item.icon}</span>
                <span className="space-object-category">
                  {t(`navigation.categories.${districtKey}`)}
                </span>
                <span className="space-drag-indicator">⠿</span>
              </div>

              <h3>{t(`districts.${districtKey}.name`)}</h3>
              <p>{t(`districts.${districtKey}.description`)}</p>

              <div className="space-object-footer">
                <span>{t("common.explore").toUpperCase()}</span>
                <span>↗</span>
              </div>
            </article>
          );
        })}

        <span className="space-coordinate-label">
          {t("home.savedSpaces").toUpperCase()} / 001
        </span>
      </div>

      <div className="living-space-hint">
        <span>✳</span>
        <p>{t("home.continueExploring")}</p>
      </div>
    </section>
  );
}

/* =========================================================
   MAIN E-WORLD APPLICATION
========================================================= */

function App() {
  const { t } = useTranslation();

const {
    user,
    profile,
    status,
    authError,
    isAuthenticated,
    refreshProfile,
    logout,
} = useAuth();
const handleLogout = async () => {
    const userKey =
        user?.id || user?._id || user?.email || "current-user";

    await logout();

    try {
        localStorage.removeItem(`eworld:last-active:${userKey}`);
        sessionStorage.removeItem(`eworld:entry-handled:${userKey}`);
    } catch {
        console.warn("Could not clear cosmic return session.");
    }
};
  const [activeDistrict, setActiveDistrict] = useState(getInitialDistrict);

  const [authMode, setAuthMode] = useState(null);

const legalRoute = {
    "/terms": "terms",
    "/terms-of-service": "terms",
    "/privacy": "privacy",
    "/privacy-policy": "privacy",
}[window.location.pathname];

const isAuthLink = [
    "/verify-email",
    "/reset-password",
].includes(window.location.pathname);

  const [search, setSearch] = useState("");
  const [selectedCard, setSelectedCard] = useState(null);
  const [showAllDistricts, setShowAllDistricts] = useState(false);
  const [perspectiveIndex, setPerspectiveIndex] = useState(0);

  const visibleDistricts = useMemo(() => {
    const personalized = getPersonalizedDistricts(profile);

    const filtered = personalized.filter((district) => {
      const name = t(`districts.${district.id}.name`);
      const description = t(`districts.${district.id}.description`);

      return `${name} ${description}`
        .toLowerCase()
        .includes(search.toLowerCase());
    });

    return showAllDistricts ? filtered : filtered.slice(0, 4);
  }, [profile, search, showAllDistricts, t]);

  const handleSearch = (event) => {
    setSearch(event.target.value);
    setShowAllDistricts(true);
  };

  const goHome = () => {
    setActiveDistrict("home");
    setSelectedCard(null);
  };

  const openDistrict = (districtId) => {
    const district = districts.find((item) => item.id === districtId);
    if (!district) return;

    setActiveDistrict(district.id);
    setSelectedCard(null);
  };

  const openCard = (card) => {
    if (card.district) {
      openDistrict(card.district);
      return;
    }

    setSelectedCard({
      titleKey: card.titleKey,
      descriptionKey: card.descriptionKey,
      actionKey: card.actionKey,
    });
  };

  const openLivingSpace = (districtId) => {
    openDistrict(districtId);
  };

  const refreshPerspective = () => {
    setPerspectiveIndex(
      (current) => (current + 1) % perspectives.length
    );
  };

  const headerActions = (
    <>
      <nav className="top-navigation" aria-label={t("navigation.brand")}>
        <button
          className={`nav-link ${activeDistrict === "home" ? "active" : ""}`}
          onClick={goHome}
          type="button"
        >
          {t("common.yourWorld")}
        </button>

        <button
          className={`nav-link ${activeDistrict === "discover" ? "active" : ""
            }`}
          onClick={() => openDistrict("discover")}
          type="button"
        >
          {t("common.explore")}
        </button>

        <button
          className={`nav-link ${activeDistrict === "opportunities" ? "active" : ""
            }`}
          onClick={() => openDistrict("opportunities")}
          type="button"
        >
          {t("common.opportunities")}
        </button>
      </nav>

      <div className="top-actions">
        <CosmicThemePicker />

        <button
          className="icon-button notification-button"
          aria-label={t("home.ideasForYou")}
          onClick={() =>
            setSelectedCard({
              titleKey: "home.ideasForYou",
              descriptionKey: "home.possibilitiesDescription",
              actionKey: "common.continue",
            })
          }
          type="button"
        >
          ◌<span className="notification-dot" />
        </button>

        <button
    className="profile-button"
    aria-label={user?.displayName || t("common.yourWorld")}
    onClick={() =>
        setSelectedCard({
            title: user?.displayName || t("common.yourWorld"),
            description: [
                user?.email,
                user?.username ? `@${user.username}` : null,
                profile?.experienceStyle,
            ].filter(Boolean).join(" · ") || t("home.description"),
            action: isAuthenticated ? "Account connected" : "Preview mode",
        })
    }
    type="button"
>
    {user?.displayName?.[0]?.toUpperCase() || "H"}
</button>
      </div>
    </>
  );

    if (legalRoute) {
    return <LegalDocument type={legalRoute} />;
  }

  if (isAuthLink) {
    return <AuthGateway />;
  }

  if (status === "loading") {
    return (
      <main className="world">
        <div className="welcome-section">
          <h1>Entering E-WORLD...</h1>
          <p>Restoring your account and personal world.</p>
        </div>
      </main>
    );
  }
  if (status === "profile_error") {
    return (
        <main className="world">
            <div className="welcome-section">
                <h1>Your world is almost ready.</h1>

                <p>
                    Your account is connected, but we couldn't
                    load your profile. Please try again.
                </p>

                {authError && (
                    <p role="alert">
                        {authError.message ||
                            "Your profile could not be loaded."}
                    </p>
                )}

                <button
                    type="button"
                    onClick={() => refreshProfile().catch(() => {})}
                >
                    Retry profile loading
                </button>

                <button
                    type="button"
                    onClick={() => handleLogout().catch(() => {})}
                >
                    Sign out
                </button>
            </div>
        </main>
    );
}

  // Authenticated members must complete the real profile foundation first.
  // The existing public-facing experience remains a preview, not a dashboard.
  if (isAuthenticated) {
    const onboardingFinished = ["completed", "skipped"].includes(
      profile?.onboardingStatus
    );

    return onboardingFinished
      ? <AdaptiveDashboard />
      : <OnboardingExperience />;
  }
  return (
    <main className="world">
      {isAuthenticated && (
    <CosmicReturnExperience user={user} />
)}
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="ambient ambient-three" />

      <WorldNavigation
        activeDistrict={activeDistrict}
        onDistrictChange={setActiveDistrict}
        headerActions={headerActions}
      >
        <>
          {/* MAIN INTRODUCTION */}
          <section
            className="welcome-section welcome-section-full"
            id="home"
          >
            <div className="welcome-copy">
              <div className="eyebrow">
                <span className="status-dot" />
                {t("home.eyebrow")}
              </div>

              <h1>
                {t("home.title")}
                <br />
                <span>{t("home.welcome")}</span>
              </h1>

              <p className="welcome-description">
                {t(perspectives[perspectiveIndex])}
              </p>

              <div className="search-wrap">
                <span className="search-icon">
                  <WorldIcon name="search" size={19} />
                </span>

                <input
                  value={search}
                  onChange={handleSearch}
                  placeholder={t("home.searchPlaceholder")}
                  aria-label={t("home.searchPlaceholder")}
                />

                <span className="search-shortcut">↵</span>
              </div>

              <div className="welcome-meta">
                <span>
                  <span className="meta-spark">✦</span>
                  {t("navigation.worldReady")}
                </span>
                <span className="meta-divider" />
                <span>{t("home.continueExploring")}</span>
              </div>
            </div>
          </section>

          {/* PERSONAL LIVING SPACE */}
          <LivingSpace onOpenSpace={openLivingSpace} />

          <WorldPortals />
          <WorldPlayers />

          {/* DISTRICTS */}
          <section className="district-section">
            <div className="section-heading">
              <div>
                <div className="eyebrow">{t("home.districtsTitle")}</div>
                <h2>
                  {t("home.districtsTitle")}<span>.</span>
                </h2>
                <p>{t("home.districtsDescription")}</p>
              </div>

              <button
                className="text-action"
                onClick={() =>
                  setShowAllDistricts((current) => !current)
                }
                type="button"
              >
                {showAllDistricts
                  ? t("common.close")
                  : t("home.continueExploring")}{" "}
                <span>↗</span>
              </button>
            </div>

            <div className="district-grid">
              {visibleDistricts.length ? (
                visibleDistricts.map((district, index) => (
                  <button
                    className={`district-card ${district.color} ${activeDistrict === district.id ? "selected" : ""
                      }`}
                    key={district.id}
                    onClick={() => openDistrict(district.id)}
                    style={{ "--delay": `${index * 70}ms` }}
                    type="button"
                  >
                    <span className="district-icon">
                      <WorldIcon name={district.icon} size={22} />
                    </span>

                    <span className="district-info">
                      <strong>{t(`districts.${district.id}.name`)}</strong>
                      <small>
                        {t(`districts.${district.id}.description`)}
                      </small>
                    </span>

                    <span className="district-arrow">↗</span>
                  </button>
                ))
              ) : (
                <div className="empty-search">
                  {t("navigation.noDistricts")}
                </div>
              )}
            </div>
          </section>

          {/* POSSIBILITIES */}
          <section className="discover-section">
            <div className="section-heading">
              <div>
                <div className="eyebrow">{t("home.ideasForYou")}</div>
                <h2>
                  {t("home.possibilitiesTitle")}<span>.</span>
                </h2>
                <p>{t("home.possibilitiesDescription")}</p>
              </div>

              <button
                className="text-action"
                onClick={refreshPerspective}
                type="button"
              >
                {t("common.next")} <span>↻</span>
              </button>
            </div>

            <div className="possibility-grid">
              {initialCards.map((card, index) => (
                <button
                  key={card.id}
                  className={`possibility-card ${card.className}`}
                  onClick={() => openCard(card)}
                  style={{ "--delay": `${index * 100}ms` }}
                  type="button"
                >
                  <span className="possibility-icon">{card.icon}</span>
                  <span className="possibility-type">
                    {t(`districts.${card.district}.name`)}
                  </span>
                  <strong>{t(card.titleKey)}</strong>
                  <span className="possibility-description">
                    {t(card.descriptionKey)}
                  </span>
                  <span className="possibility-action">
                    {t(card.actionKey)} <span>↗</span>
                  </span>
                  <span className="card-orb" />
                </button>
              ))}
            </div>
          </section>

          {/* QUICK LINKS */}
          <section className="quick-section">
            <div className="quick-title">
              <span className="eyebrow">{t("home.quickLinks")}</span>
              <h2>{t("home.continueExploring")}</h2>
            </div>

            <div className="quick-links">
              {quickLinks.map((link) => (
                <button
                  key={link.labelKey}
                  className="quick-link"
                  onClick={() =>
                    setSelectedCard({
                      titleKey: link.labelKey,
                      descriptionKey: "home.description",
                      actionKey: "common.continue",
                    })
                  }
                  type="button"
                >
                  <span>{link.icon}</span>
                  {t(link.labelKey)}
                  <b>↗</b>
                </button>
              ))}
            </div>
          </section>

          {/* FOOTER */}
          <footer className="world-footer">
            <button
              className="footer-brand"
              onClick={goHome}
              type="button"
            >
              E-WORLD<span>.</span>
            </button>

            <span>{t("home.footer")}</span>

            <span>
              {t("common.explore")} <b>✦</b>
            </span>
          </footer>
        </>
      </WorldNavigation>

      {/* INFORMATION MODAL */}
      {selectedCard && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedCard(null)}
        >
          <section
            className="world-modal"
            role="dialog"
            aria-modal="true"
            aria-label={
              selectedCard.titleKey
                ? t(selectedCard.titleKey)
                : selectedCard.title
            }
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedCard(null)}
              aria-label={t("common.close")}
              type="button"
            >
              ×
            </button>

            <span className="modal-symbol">✳</span>
            <div className="eyebrow">{t("common.yourWorld")}</div>

            <h2>
              {selectedCard.titleKey
                ? t(selectedCard.titleKey)
                : selectedCard.title}
            </h2>

            <p>
              {selectedCard.descriptionKey
                ? t(selectedCard.descriptionKey)
                : selectedCard.description}
            </p>

            <div className="modal-note">
              {selectedCard.actionKey
                ? t(selectedCard.actionKey)
                : selectedCard.action}
            </div>

            <button
              className="modal-button"
              onClick={() => setSelectedCard(null)}
              type="button"
            >
              {t("common.continue")} <span>→</span>
            </button>
          </section>
        </div>
      )}

      {!isAuthenticated && (
    <AuthEntryActions
        onSignIn={() => setAuthMode("login")}
        onSignUp={() => setAuthMode("register")}
    />
)}

{authMode && (
    <AuthGateway
        key={authMode}
        initialMode={authMode}
        onClose={() => setAuthMode(null)}
    />
)}
    </main>
  );
}

export default App;
