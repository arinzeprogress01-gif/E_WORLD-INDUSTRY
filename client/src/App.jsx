
import { useMemo, useRef, useState } from "react";
import "./App.css";
import "./immersive-world.css";

import WorldPortals from "./components/WorldPortals.jsx";
import WorldPlayers from "./components/WorldPlayers.jsx";
import WorldNavigation from "./components/WorldNavigation.jsx";
import CosmicThemePicker from "./components/CosmicThemePicker.jsx";
import WorldIcon from "./components/WorldIcon.jsx";

const districts = [
  {
    id: "discover",
    icon: "discover",
    name: "Discover",
    detail: "Explore what's possible",
    color: "violet",
  },
  {
    id: "learning",
    icon: "learning",
    name: "Learning",
    detail: "Build your next skill",
    color: "blue",
  },
  {
    id: "entertainment",
    icon: "entertainment",
    name: "Entertainment",
    detail: "Watch, listen, experience",
    color: "pink",
  },
  {
    id: "social",
    icon: "social",
    name: "Social",
    detail: "People and communities",
    color: "orange",
  },
  {
    id: "opportunities",
    icon: "opportunities",
    name: "Careers & Gigs",
    detail: "Find your next opportunity",
    color: "green",
  },
  {
    id: "marketplace",
    icon: "marketplace",
    name: "Marketplace",
    detail: "Explore things worth having",
    color: "gold",
  },
];

const initialCards = [
  {
    id: 1,
    type: "YOUR NEXT CHAPTER",
    title: "The world is bigger than your routine.",
    description:
      "Discover experiences, ideas and opportunities beyond your usual horizon.",
    action: "Explore the world",
    icon: "✳",
    className: "feature-card",
    district: "discover",
  },
  {
    id: 2,
    type: "LEARNING SPACE",
    title: "A skill can change everything.",
    description:
      "Find something worth learning. Start at your own pace.",
    action: "Enter learning",
    icon: "⌘",
    className: "learning-card",
    district: "learning",
  },
  {
    id: 3,
    type: "OPEN OPPORTUNITIES",
    title: "Your next opportunity is out there.",
    description:
      "Explore projects, gigs and ways to put your abilities to work.",
    action: "Find opportunities",
    icon: "↗",
    className: "opportunity-card",
    district: "opportunities",
  },
];

const quickLinks = [
  { icon: "◷", label: "Continue exploring" },
  { icon: "✧", label: "Ideas for you" },
  { icon: "⌖", label: "Your saved spaces" },
];

const perspectives = [
  "A world of experiences, ideas and possibilities — shaped around what matters to you.",
  "Discover new directions, meet new people and find experiences beyond your routine.",
  "Your next idea, skill, connection or opportunity could begin right here.",
  "Explore freely. Learn continuously. Find your place in a bigger world.",
];

/* =========================================================
   PROFILE AND PERSONALIZATION ENGINE
========================================================= */

function loadSavedProfile() {
  try {
    const saved = localStorage.getItem("eworld-profile");
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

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
    title: "Learning Orbit",
    category: "YOUR GROWTH",
    description: "Explore skills, ideas and knowledge.",
    icon: "✳",
    className: "space-learning",
    x: 4,
    y: 7,
    district: "learning",
  },
  {
    id: "opportunities",
    title: "Open Opportunities",
    category: "YOUR NEXT MOVE",
    description: "Discover projects, gigs and possibilities.",
    icon: "↗",
    className: "space-opportunities",
    x: 54,
    y: 8,
    district: "opportunities",
  },
  {
    id: "entertainment",
    title: "Entertainment",
    category: "YOUR DOWNTIME",
    description: "Find something worth experiencing.",
    icon: "◉",
    className: "space-entertainment",
    x: 4,
    y: 53,
    district: "entertainment",
  },
  {
    id: "community",
    title: "Community",
    category: "YOUR CONNECTIONS",
    description: "Discover people and shared interests.",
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

    const canvas = canvasRef.current;
    if (!canvas) return;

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
          <span className="eyebrow">YOUR PERSONAL ENVIRONMENT</span>
          <h2>Your Living Space</h2>
          <p>Move things around. Make this space yours.</p>
        </div>

        <button
          className="space-reset-button"
          onClick={resetSpace}
          type="button"
        >
          Reset layout ↺
        </button>
      </div>

      <div className="living-space-canvas" ref={canvasRef}>
        <div className="space-grid-glow" />

        <div className="space-center-orb">
          <span>EW</span>
        </div>

        {livingSpaceItems.map((item) => {
          const position = positions[item.id] || { x: item.x, y: item.y };

          return (
            <article
              key={item.id}
              className={`living-space-object ${item.className} ${
                activeItem === item.id ? "is-dragging" : ""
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
              aria-label={`Enter ${item.title}`}
            >
              <div className="space-object-top">
                <span className="space-object-icon">{item.icon}</span>
                <span className="space-object-category">{item.category}</span>
                <span className="space-drag-indicator">⠿</span>
              </div>

              <h3>{item.title}</h3>
              <p>{item.description}</p>

              <div className="space-object-footer">
                <span>ENTER SPACE</span>
                <span>↗</span>
              </div>
            </article>
          );
        })}

        <span className="space-coordinate-label">PERSONAL SPACE / 001</span>
      </div>

      <div className="living-space-hint">
        <span>✳</span>
        <p>
          Press and drag any space to rearrange your environment.
          Select a space to enter it.
        </p>
      </div>
    </section>
  );
}

/* =========================================================
   MAIN E-WORLD APPLICATION
========================================================= */

function App() {
  const [profile] = useState(loadSavedProfile);
  const [activeDistrict, setActiveDistrict] = useState("home");

  const [search, setSearch] = useState("");
  const [selectedCard, setSelectedCard] = useState(null);
  const [showAllDistricts, setShowAllDistricts] = useState(false);
  const [perspectiveIndex, setPerspectiveIndex] = useState(0);

  const visibleDistricts = useMemo(() => {
    const personalized = getPersonalizedDistricts(profile);

    const filtered = personalized.filter((district) =>
      `${district.name} ${district.detail}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

    return showAllDistricts ? filtered : filtered.slice(0, 4);
  }, [profile, search, showAllDistricts]);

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
      title: card.title,
      description: card.description,
      action: card.action,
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
      <nav className="top-navigation" aria-label="Main navigation">
        <button
          className={`nav-link ${activeDistrict === "home" ? "active" : ""}`}
          onClick={goHome}
          type="button"
        >
          My World
        </button>

        <button
          className={`nav-link ${
            activeDistrict === "discover" ? "active" : ""
          }`}
          onClick={() => openDistrict("discover")}
          type="button"
        >
          Explore
        </button>

        <button
          className={`nav-link ${
            activeDistrict === "opportunities" ? "active" : ""
          }`}
          onClick={() => openDistrict("opportunities")}
          type="button"
        >
          Opportunities
        </button>
      </nav>

      <div className="top-actions">
        <CosmicThemePicker />

        <button
          className="icon-button notification-button"
          aria-label="Notifications"
          onClick={() =>
            setSelectedCard({
              title: "Your notifications",
              description:
                "Your world will keep you updated as new experiences become available.",
              action: "Notifications are not connected yet.",
            })
          }
          type="button"
        >
          ◌<span className="notification-dot" />
        </button>

        <button
          className="profile-button"
          aria-label="Your profile"
          onClick={() =>
            setSelectedCard({
              title: "Your E-World profile",
              description: profile
                ? `Age group: ${profile.ageGroup || "Not specified"}. Experience: ${
                    profile.experienceStyle || "Not specified"
                  }.`
                : "Your personal identity is waiting to be created.",
              action: "Profile management is coming next.",
            })
          }
          type="button"
        >
          {profile?.name?.[0] || "H"}
        </button>
      </div>
    </>
  );

  return (
    <main className="world">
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
                YOUR WORLD. YOUR PERSPECTIVE.
              </div>

              <h1>
                Your world, without limits.
                <br />
                <span>Where do you want to go?</span>
              </h1>

              <p className="welcome-description">
                {perspectives[perspectiveIndex]}
              </p>

              <div className="search-wrap">
                <span className="search-icon">
                  <WorldIcon name="search" size={19} />
                </span>

                <input
                  value={search}
                  onChange={handleSearch}
                  placeholder="Search your world..."
                  aria-label="Search your world"
                />

                <span className="search-shortcut">↵</span>
              </div>

              <div className="welcome-meta">
                <span>
                  <span className="meta-spark">✦</span>
                  A new world is unfolding
                </span>
                <span className="meta-divider" />
                <span>Take your time. Explore freely.</span>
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
                <div className="eyebrow">THE WORLD AROUND YOU</div>
                <h2>
                  Choose your direction<span>.</span>
                </h2>
                <p>
                  Different spaces. Different experiences. One world.
                </p>
              </div>

              <button
                className="text-action"
                onClick={() =>
                  setShowAllDistricts((current) => !current)
                }
                type="button"
              >
                {showAllDistricts ? "Show less" : "View all spaces"}{" "}
                <span>↗</span>
              </button>
            </div>

            <div className="district-grid">
              {visibleDistricts.length ? (
                visibleDistricts.map((district, index) => (
                  <button
                    className={`district-card ${district.color} ${
                      activeDistrict === district.id ? "selected" : ""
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
                      <strong>{district.name}</strong>
                      <small>{district.detail}</small>
                    </span>

                    <span className="district-arrow">↗</span>
                  </button>
                ))
              ) : (
                <div className="empty-search">
                  No spaces match that search. Try another word.
                </div>
              )}
            </div>
          </section>

          {/* POSSIBILITIES */}
          <section className="discover-section">
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  A LITTLE SOMETHING TO BEGIN WITH
                </div>
                <h2>
                  Possibilities for you<span>.</span>
                </h2>
                <p>
                  Your world is waiting. Here are a few places to start.
                </p>
              </div>

              <button
                className="text-action"
                onClick={refreshPerspective}
                type="button"
              >
                Refresh perspective <span>↻</span>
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
                  <span className="possibility-type">{card.type}</span>
                  <strong>{card.title}</strong>
                  <span className="possibility-description">
                    {card.description}
                  </span>
                  <span className="possibility-action">
                    {card.action} <span>↗</span>
                  </span>
                  <span className="card-orb" />
                </button>
              ))}
            </div>
          </section>

          {/* QUICK LINKS */}
          <section className="quick-section">
            <div className="quick-title">
              <span className="eyebrow">YOUR PERSONAL SPACE</span>
              <h2>Pick up where you left off.</h2>
            </div>

            <div className="quick-links">
              {quickLinks.map((link) => (
                <button
                  key={link.label}
                  className="quick-link"
                  onClick={() =>
                    setSelectedCard({
                      title: link.label,
                      description:
                        "Your personal space will grow as you explore E-World.",
                      action: "Coming into view",
                    })
                  }
                  type="button"
                >
                  <span>{link.icon}</span>
                  {link.label}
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

            <span>A world shaped around you.</span>

            <span>
              Explore without limits <b>✦</b>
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
            aria-label={selectedCard.title}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedCard(null)}
              aria-label="Close"
              type="button"
            >
              ×
            </button>

            <span className="modal-symbol">✳</span>
            <div className="eyebrow">YOUR WORLD IS EXPANDING</div>
            <h2>{selectedCard.title}</h2>
            <p>{selectedCard.description}</p>
            <div className="modal-note">{selectedCard.action}</div>

            <button
              className="modal-button"
              onClick={() => setSelectedCard(null)}
              type="button"
            >
              Continue exploring <span>→</span>
            </button>
          </section>
        </div>
      )}
    </main>
  );
}

export default App;