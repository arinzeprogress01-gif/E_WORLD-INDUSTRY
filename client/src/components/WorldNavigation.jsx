
import { useEffect, useMemo, useRef, useState } from "react";
import "./WorldNavigation.css";
import DistrictExperiences from "./DistrictExperiences.jsx";
import WorldIcon from "./WorldIcon.jsx";

const destinations = [
  {
    id: "discover",
    name: "Discover",
    icon: "discover",
    category: "Your world",
    description:
      "Explore experiences, people and ideas selected around your interests.",
    activities: ["Trending worlds", "Recommended experiences", "What's happening"],
    color: "violet",
  },
  {
    id: "learning",
    name: "Learning",
    icon: "learning",
    category: "Knowledge",
    description:
      "Build skills, explore subjects and turn curiosity into real ability.",
    activities: ["Skill pathways", "Learning rooms", "Personal growth"],
    color: "blue",
  },
  {
    id: "entertainment",
    name: "Entertainment",
    icon: "entertainment",
    category: "Experiences",
    description:
      "Discover stories, games, creators and experiences worth your time.",
    activities: ["Watch and explore", "Games and challenges", "Creator spaces"],
    color: "pink",
  },
  {
    id: "social",
    name: "Social",
    icon: "social",
    category: "Community",
    description:
      "Find communities, meet people and share experiences.",
    activities: ["Communities", "Conversations", "Shared experiences"],
    color: "green",
  },
  {
    id: "opportunities",
    name: "Opportunities",
    icon: "opportunities",
    category: "Your future",
    description:
      "Discover careers, gigs, projects and ways to contribute.",
    activities: ["Careers and gigs", "Projects", "Creator opportunities"],
    color: "orange",
  },
  {
    id: "marketplace",
    name: "Marketplace",
    icon: "marketplace",
    category: "Commerce",
    description:
      "Explore products, services and trusted digital commerce.",
    activities: ["Explore products", "Services", "Digital creators"],
    color: "gold",
  },
];

const routeOrder = ["home", ...destinations.map((item) => item.id)];

const mobileDestinations = [
  { id: "home", label: "Home", icon: "home" },
  { id: "discover", label: "Discover", icon: "discover" },
  { id: "learning", label: "Learn", icon: "learning" },
  { id: "social", label: "Social", icon: "social" },
  { id: "opportunities", label: "Explore", icon: "opportunities" },
];

function readRoute() {
  if (typeof window === "undefined") return "home";

  const match = window.location.hash.match(/^#district\/([a-z-]+)$/);
  const id = match?.[1];

  return id && destinations.some((item) => item.id === id)
    ? id
    : "home";
}

function writeRoute(id, replace = false) {
  if (typeof window === "undefined") return;

  const hash = id === "home" ? "#home" : `#district/${id}`;
  const method = replace ? "replaceState" : "pushState";

  window.history[method]({ district: id }, "", hash);
}

export default function WorldNavigation({
  activeDistrict: controlledDistrict,
  onDistrictChange,
  headerActions,
  children,
}) {
  const [localDistrict, setLocalDistrict] = useState(readRoute);
  const [search, setSearch] = useState("");
  const [historyStack, setHistoryStack] = useState(() => [readRoute()]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const swipeStart = useRef(null);

  const activeDistrict = controlledDistrict ?? localDistrict;

  const activeDestination = destinations.find(
    (item) => item.id === activeDistrict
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
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [search]);

  const updateDistrict = (id) => {
    if (!routeOrder.includes(id)) return;

    setLocalDistrict(id);
    onDistrictChange?.(id);
  };

  const navigate = (id) => {
    if (!routeOrder.includes(id)) return;

    if (id !== activeDistrict) {
      const nextHistory = historyStack.slice(0, historyIndex + 1);
      nextHistory.push(id);

      setHistoryStack(nextHistory);
      setHistoryIndex(nextHistory.length - 1);
    }

    updateDistrict(id);
    writeRoute(id);
    setMobileMenuOpen(false);

    window.scrollTo?.({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    if (historyIndex <= 0) return;

    const nextIndex = historyIndex - 1;
    const nextDistrict = historyStack[nextIndex];

    setHistoryIndex(nextIndex);
    updateDistrict(nextDistrict);
    writeRoute(nextDistrict, true);
  };

  const goForward = () => {
    if (historyIndex >= historyStack.length - 1) return;

    const nextIndex = historyIndex + 1;
    const nextDistrict = historyStack[nextIndex];

    setHistoryIndex(nextIndex);
    updateDistrict(nextDistrict);
    writeRoute(nextDistrict, true);
  };

  /* Browser back and forward navigation. */
  useEffect(() => {
    const handlePopState = () => {
      const id = readRoute();

      setLocalDistrict(id);
      onDistrictChange?.(id);
      setHistoryStack([id]);
      setHistoryIndex(0);
      setMobileMenuOpen(false);
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [onDistrictChange]);

  /* Synchronize the URL when the parent changes the active district. */
  useEffect(() => {
    if (!controlledDistrict || !routeOrder.includes(controlledDistrict)) {
      return;
    }

    const expectedHash =
      controlledDistrict === "home"
        ? "#home"
        : `#district/${controlledDistrict}`;

    if (window.location.hash !== expectedHash) {
      writeRoute(controlledDistrict, true);
    }
  }, [controlledDistrict]);

  /* Mobile swipe navigation. */
  const handleSwipeStart = (event) => {
    if (event.pointerType !== "touch") return;

    if (
      event.target.closest(
        "button, a, input, textarea, select, form, [role='button']"
      )
    ) {
      return;
    }

    swipeStart.current = {
      x: event.clientX,
      y: event.clientY,
    };
  };

  const handleSwipeEnd = (event) => {
    if (event.pointerType !== "touch" || !swipeStart.current) return;

    const start = swipeStart.current;
    swipeStart.current = null;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;

    if (Math.abs(deltaX) < 100) return;
    if (Math.abs(deltaX) < Math.abs(deltaY) * 1.4) return;

    const index = routeOrder.indexOf(activeDistrict);

    if (index === -1) return;

    if (deltaX < 0 && index < routeOrder.length - 1) {
      navigate(routeOrder[index + 1]);
    } else if (deltaX > 0 && index > 0) {
      navigate(routeOrder[index - 1]);
    }
  };

  return (
    <section
      className={`world-navigation ${
        sidebarCollapsed ? "sidebar-collapsed" : ""
      }`}
      id="world-navigation"
    >
      {/* GLOBAL HEADER */}
      <header className="world-navigation-top">
        <button
          type="button"
          className="world-brand"
          onClick={() => navigate("home")}
          aria-label="Go to E-World home"
        >
          <span className="world-brand-symbol">E</span>

          <span className="world-brand-copy">
            <strong>E-WORLD</strong>
            <small>EXPLORE YOUR POSSIBILITIES</small>
          </span>
        </button>

        <label className="world-search">
          <span>
            <WorldIcon name="search" size={18} />
          </span>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search districts..."
            aria-label="Search districts"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <WorldIcon name="close" size={15} />
            </button>
          )}
        </label>

        <div className="world-history-controls">
          <button
            type="button"
            onClick={goBack}
            disabled={historyIndex <= 0}
            aria-label="Go back"
            title="Go back"
          >
            <WorldIcon name="back" size={18} />
          </button>

          <button
            type="button"
            onClick={goForward}
            disabled={historyIndex >= historyStack.length - 1}
            aria-label="Go forward"
            title="Go forward"
          >
            <WorldIcon name="forward" size={18} />
          </button>

          <button
            type="button"
            className="world-home-button"
            onClick={() => navigate("home")}
          >
            <WorldIcon name="home" size={15} />
            <span>Home</span>
          </button>
        </div>

        {headerActions && (
          <div className="world-header-actions">{headerActions}</div>
        )}

        <button
          type="button"
          className="world-mobile-menu-button"
          onClick={() => setMobileMenuOpen((previous) => !previous)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
        >
          <WorldIcon
            name={mobileMenuOpen ? "close" : "menu"}
            size={21}
          />
        </button>
      </header>

      {/* SIDEBAR AND MAIN CONTENT */}
      <div
        className={`world-navigation-body ${
          mobileMenuOpen ? "menu-open" : ""
        }`}
      >
        <aside className="world-district-sidebar">
          <div className="world-sidebar-top">
            <p className="world-sidebar-heading">YOUR WORLD</p>

            <button
              type="button"
              className="world-sidebar-toggle"
              onClick={() => setSidebarCollapsed((previous) => !previous)}
              aria-label={
                sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
              }
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <WorldIcon
                name={sidebarCollapsed ? "expand" : "collapse"}
                size={18}
              />
            </button>
          </div>

          <button
            type="button"
            className={`world-nav-link ${
              activeDistrict === "home" ? "active" : ""
            }`}
            onClick={() => navigate("home")}
            title="Home"
          >
            <span>
              <WorldIcon name="home" size={19} />
            </span>
            <span className="world-nav-label">Home</span>
            {activeDistrict === "home" && <i />}
          </button>

          <p className="world-sidebar-heading world-sidebar-spaced">
            EXPLORE DISTRICTS
          </p>

          {filteredDestinations.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`world-nav-link ${
                activeDistrict === item.id ? "active" : ""
              }`}
              onClick={() => navigate(item.id)}
              title={item.name}
            >
              <span>
                <WorldIcon name={item.icon} size={19} />
              </span>
              <span className="world-nav-label">{item.name}</span>
              {activeDistrict === item.id && <i />}
            </button>
          ))}

          {filteredDestinations.length === 0 && (
            <p className="world-no-results">
              No districts match your search.
            </p>
          )}

          <div className="world-sidebar-footer">
            <span className="world-status-dot" />
            <span className="world-sidebar-footer-label">
              Your world is ready to explore
            </span>
          </div>
        </aside>

        {/* HOMEPAGE AND DISTRICT PAGES SHARE THIS CONTENT COLUMN */}
        <main
          className={`world-district-view ${
            activeDistrict === "home" ? "world-home-navigation-view" : ""
          }`}
          style={{ touchAction: "pan-y" }}
          onPointerDown={handleSwipeStart}
          onPointerUp={handleSwipeEnd}
          onPointerCancel={() => {
            swipeStart.current = null;
          }}
        >
          {activeDistrict === "home" ? (
            <div className="world-home-content">{children}</div>
          ) : activeDestination ? (
            <div
              className={`world-district-content district-${activeDestination.color}`}
              key={activeDestination.id}
            >
              <div className="world-breadcrumb">
                <button type="button" onClick={() => navigate("home")}>
                  Home
                </button>
                <span>
                  <WorldIcon name="chevron" size={14} />
                </span>
                <span>{activeDestination.name}</span>
              </div>

              <div className="world-district-hero">
                <div className="world-district-orb">
                  <WorldIcon name={activeDestination.icon} size={34} />
                </div>

                <div className="world-district-copy">
                  <span className="world-eyebrow">
                    {activeDestination.category}
                  </span>

                  <h2>{activeDestination.name}</h2>
                  <p>{activeDestination.description}</p>
                </div>
              </div>

              <DistrictExperiences
                key={activeDestination.id}
                district={activeDestination.id}
                onNavigate={navigate}
              />

              <button
                type="button"
                className="world-return-button"
                onClick={() => navigate("home")}
              >
                <WorldIcon name="back" size={17} />
                <span>Return to your world</span>
              </button>
            </div>
          ) : null}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="world-mobile-bottom-nav" aria-label="Main navigation">
        {mobileDestinations.map((item) => (
          <button
            type="button"
            key={item.id}
            className={activeDistrict === item.id ? "active" : ""}
            onClick={() => navigate(item.id)}
            aria-current={activeDistrict === item.id ? "page" : undefined}
          >
            <span>
              <WorldIcon name={item.icon} size={19} />
            </span>
            {item.label}
          </button>
        ))}
      </nav>
    </section>
  );
}