
import { useEffect, useMemo, useRef, useState } from "react";
import "./WorldNavigation.css";
import DistrictExperiences from "./DistrictExperiences.jsx";

const destinations = [
  {
    id: "discover",
    name: "Discover",
    icon: "✦",
    category: "Your world",
    description: "Explore experiences, people and ideas selected around your interests.",
    activities: ["Trending worlds", "Recommended experiences", "What's happening"],
    color: "violet",
  },
  {
    id: "learning",
    name: "Learning",
    icon: "◈",
    category: "Knowledge",
    description: "Build skills, explore subjects and turn curiosity into real ability.",
    activities: ["Skill pathways", "Learning rooms", "Personal growth"],
    color: "blue",
  },
  {
    id: "entertainment",
    name: "Entertainment",
    icon: "▶",
    category: "Experiences",
    description: "Discover stories, games, creators and experiences worth your time.",
    activities: ["Watch and explore", "Games and challenges", "Creator spaces"],
    color: "pink",
  },
  {
    id: "social",
    name: "Social",
    icon: "◎",
    category: "Community",
    description: "Find communities, meet people and share experiences.",
    activities: ["Communities", "Conversations", "Shared experiences"],
    color: "green",
  },
  {
    id: "opportunities",
    name: "Opportunities",
    icon: "↗",
    category: "Your future",
    description: "Discover careers, gigs, projects and ways to contribute.",
    activities: ["Careers and gigs", "Projects", "Creator opportunities"],
    color: "orange",
  },
  {
    id: "marketplace",
    name: "Marketplace",
    icon: "◇",
    category: "Commerce",
    description: "Explore products, services and trusted digital commerce.",
    activities: ["Explore products", "Services", "Digital creators"],
    color: "gold",
  },
];

const validIds = destinations.map((item) => item.id);

function getDistrictFromHash() {
  if (typeof window === "undefined") return "home";

  const hash = window.location.hash;

  if (hash === "#home" || !hash) return "home";

  const id = hash.replace("#district/", "");

  return validIds.includes(id) ? id : "home";
}

function getInitialHistory() {
  const initialId = getDistrictFromHash();

  return initialId === "home"
    ? ["home"]
    : ["home", initialId];
}

export default function WorldNavigation() {
  const [activeId, setActiveId] = useState(getDistrictFromHash);
  const [search, setSearch] = useState("");
  const [historyStack, setHistoryStack] = useState(getInitialHistory);
  const [historyIndex, setHistoryIndex] = useState(
    () => getInitialHistory().length - 1
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Refs keep browser history synchronized without nested state updates.
  const historyStackRef = useRef(getInitialHistory());
  const historyIndexRef = useRef(getInitialHistory().length - 1);

  const activeDistrict = destinations.find(
    (item) => item.id === activeId
  );

  const filteredDestinations = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return destinations;

    return destinations.filter((item) =>
      [
        item.name,
        item.category,
        item.description,
        ...item.activities,
      ].some((value) => value.toLowerCase().includes(query))
    );
  }, [search]);

  function navigate(id) {
    if (id !== "home" && !validIds.includes(id)) return;

    if (id === activeId) {
      setMobileMenuOpen(false);
      return;
    }

    const nextStack = historyStackRef.current.slice(
      0,
      historyIndexRef.current + 1
    );

    nextStack.push(id);

    const nextIndex = nextStack.length - 1;

    historyStackRef.current = nextStack;
    historyIndexRef.current = nextIndex;

    setHistoryStack(nextStack);
    setHistoryIndex(nextIndex);
    setActiveId(id);
    setMobileMenuOpen(false);

    const nextHash = id === "home"
      ? "#home"
      : `#district/${id}`;

    window.history.pushState(
      { eworld: true, district: id },
      "",
      nextHash
    );
  }

  function goBack() {
    if (historyIndexRef.current > 0) {
      window.history.back();
    }
  }

  function goForward() {
    if (
      historyIndexRef.current <
      historyStackRef.current.length - 1
    ) {
      window.history.forward();
    }
  }

  // Listen for browser back/forward navigation.
  useEffect(() => {
    function handlePopState() {
      const id = getDistrictFromHash();

      setActiveId(id);
      setMobileMenuOpen(false);

      const currentStack = historyStackRef.current;
      const existingIndex = currentStack.lastIndexOf(id);

      let nextStack = currentStack;
      let nextIndex;

      if (existingIndex !== -1) {
        nextIndex = existingIndex;
      } else {
        nextStack = [...currentStack, id];
        nextIndex = nextStack.length - 1;
      }

      historyStackRef.current = nextStack;
      historyIndexRef.current = nextIndex;

      setHistoryStack(nextStack);
      setHistoryIndex(nextIndex);
    }

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  return (
    <section className="world-navigation" id="world-navigation">

      {/* TOP NAVIGATION */}
      <div className="world-navigation-top">

        <button
          className="world-brand"
          type="button"
          onClick={() => navigate("home")}
          aria-label="Return to E-World home"
        >
          <span className="world-brand-symbol">E</span>

          <span>
            <strong>E-WORLD</strong>
            <small>YOUR DIGITAL UNIVERSE</small>
          </span>
        </button>

        <div className="world-search">
          <span>⌕</span>

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Explore your world..."
            aria-label="Search E-World districts"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        <div className="world-history-controls">

          <button
            type="button"
            onClick={goBack}
            disabled={historyIndex <= 0}
            aria-label="Go back"
            title="Back"
          >
            ←
          </button>

          <button
            type="button"
            onClick={goForward}
            disabled={historyIndex >= historyStack.length - 1}
            aria-label="Go forward"
            title="Forward"
          >
            →
          </button>

          <button
            type="button"
            className="world-home-button"
            onClick={() => navigate("home")}
          >
            Home
          </button>

        </div>

        <button
          className="world-mobile-menu-button"
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-label="Toggle district menu"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? "×" : "☰"}
        </button>

      </div>

      {/* NAVIGATION BODY */}
      <div
        className={`world-navigation-body ${mobileMenuOpen ? "menu-open" : ""
          }`}
      >

        <aside className="world-district-sidebar">

          <div className="world-sidebar-heading">
            YOUR UNIVERSE
          </div>

          <button
            type="button"
            className={`world-nav-link ${activeId === "home" ? "active" : ""
              }`}
            onClick={() => navigate("home")}
          >
            <span>⌂</span>
            Home
          </button>

          <div className="world-sidebar-heading world-sidebar-spaced">
            EXPLORE DISTRICTS
          </div>

          {filteredDestinations.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`world-nav-link ${activeId === item.id ? "active" : ""
                }`}
              onClick={() => navigate(item.id)}
            >
              <span>{item.icon}</span>

              {item.name}

              {activeId === item.id && <i />}
            </button>
          ))}

          {filteredDestinations.length === 0 && (
            <p className="world-no-results">
              No matching districts.
            </p>
          )}

          <div className="world-sidebar-footer">
            <span className="world-status-dot" />
            Your world is ready to explore
          </div>

        </aside>

        <main className="world-district-view">

          {activeDistrict ? (

            <div
              key={activeDistrict.id}
              className={`world-district-content district-${activeDistrict.color}`}
            >

              <div className="world-breadcrumb">
                <button
                  type="button"
                  onClick={() => navigate("home")}
                >
                  Home
                </button>

                <span>/</span>
                <span>{activeDistrict.name}</span>
              </div>

              <div className="world-district-hero">

                <div className="world-district-orb">
                  {activeDistrict.icon}
                </div>

                <div className="world-district-copy">

                  <span className="world-eyebrow">
                    {activeDistrict.category}
                  </span>

                  <h2>{activeDistrict.name}</h2>

                  <p>{activeDistrict.description}</p>

                  <span className="world-coming-label">
                    DISTRICT EXPERIENCE
                  </span>

                </div>
              </div>

              <DistrictExperiences
                key={activeDistrict.id}
                district={activeDistrict.id}
                onNavigate={navigate}
              />

              <button
                className="world-return-button"
                type="button"
                onClick={() => navigate("home")}
              >
                ← Return to your world
              </button>

            </div>

          ) : (

            <div className="world-home-view">

              <div className="world-home-glow" />

              <span className="world-eyebrow">
                A WORLD THAT MOVES WITH YOU
              </span>

              <h1>
                Your world.
                <br />
                <span>Your way.</span>
              </h1>

              <p>
                One digital universe. Different paths. Your interests,
                ambitions and imagination decide where you go next.
              </p>

              <div className="world-home-heading">
                <h3>Choose a district to explore</h3>
                <span>{destinations.length} destinations</span>
              </div>

              <div className="world-destination-grid">

                {filteredDestinations.map((item) => (
                  <button
                    type="button"
                    className={`world-destination-card destination-${item.color}`}
                    key={item.id}
                    onClick={() => navigate(item.id)}
                  >
                    <span className="world-destination-icon">
                      {item.icon}
                    </span>

                    <span className="world-destination-category">
                      {item.category}
                    </span>

                    <strong>{item.name}</strong>

                    <span className="world-destination-description">
                      {item.description}
                    </span>

                    <span className="world-destination-enter">
                      Enter district ↗
                    </span>
                  </button>
                ))}

              </div>

              {filteredDestinations.length === 0 && (
                <p className="world-no-results">
                  No districts match that search.
                </p>
              )}

            </div>
          )}

        </main>
      </div>

      {/* MOBILE QUICK NAVIGATION */}
      <nav
        className="world-mobile-bottom-nav"
        aria-label="Quick district navigation"
      >

        <button
          type="button"
          onClick={() => navigate("home")}
          className={activeId === "home" ? "active" : ""}
        >
          <span>⌂</span>
          Home
        </button>

        <button
          type="button"
          onClick={() => navigate("discover")}
          className={activeId === "discover" ? "active" : ""}
        >
          <span>✦</span>
          Discover
        </button>

        <button
          type="button"
          onClick={() => navigate("learning")}
          className={activeId === "learning" ? "active" : ""}
        >
          <span>◈</span>
          Learn
        </button>

        <button
          type="button"
          onClick={() => navigate("social")}
          className={activeId === "social" ? "active" : ""}
        >
          <span>◎</span>
          Social
        </button>

        <button
          type="button"
          onClick={() => navigate("opportunities")}
          className={activeId === "opportunities" ? "active" : ""}
        >
          <span>↗</span>
          Explore
        </button>

      </nav>

    </section>
  );
}
