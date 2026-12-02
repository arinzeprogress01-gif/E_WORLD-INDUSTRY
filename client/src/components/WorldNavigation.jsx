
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

const routeOrder = ["home", ...destinations.map((item) => item.id)];

const mobileDestinations = [
    { id: "home", label: "Home", icon: "⌂" },
    { id: "discover", label: "Discover", icon: "✦" },
    { id: "learning", label: "Learn", icon: "◈" },
    { id: "social", label: "Social", icon: "◎" },
    { id: "opportunities", label: "Explore", icon: "↗" },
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

    function updateDistrict(id) {
        if (!routeOrder.includes(id)) return;

        setLocalDistrict(id);
        onDistrictChange?.(id);
    }

    function navigate(id) {
        if (!routeOrder.includes(id)) return;

        if (id !== activeDistrict) {
            setHistoryStack((previous) => {
                const next = previous.slice(0, historyIndex + 1);
                next.push(id);
                return next;
            });

            setHistoryIndex((previous) => previous + 1);
        }

        updateDistrict(id);
        writeRoute(id);
        setMobileMenuOpen(false);

        window.scrollTo?.({ top: 0, behavior: "smooth" });
    }

    function goBack() {
        if (historyIndex <= 0) return;

        const nextIndex = historyIndex - 1;
        const nextDistrict = historyStack[nextIndex];

        setHistoryIndex(nextIndex);
        updateDistrict(nextDistrict);
        writeRoute(nextDistrict, true);
    }

    function goForward() {
        if (historyIndex >= historyStack.length - 1) return;

        const nextIndex = historyIndex + 1;
        const nextDistrict = historyStack[nextIndex];

        setHistoryIndex(nextIndex);
        updateDistrict(nextDistrict);
        writeRoute(nextDistrict, true);
    }

    useEffect(() => {
        function handlePopState() {
            const id = readRoute();

            updateDistrict(id);

            setHistoryStack((previous) => {
                const existingIndex = previous.lastIndexOf(id);

                if (existingIndex !== -1) {
                    setHistoryIndex(existingIndex);
                    return previous;
                }

                const next = [...previous, id];
                setHistoryIndex(next.length - 1);
                return next;
            });
        }

        window.addEventListener("popstate", handlePopState);

        return () => {
            window.removeEventListener("popstate", handlePopState);
        };
    }, [onDistrictChange]);



    function handleSwipeStart(event) {
        if (event.pointerType !== "touch") return;

        const rect = event.currentTarget.getBoundingClientRect();
        const x = event.clientX - rect.left;

        if (x < 30 || x > rect.width - 30) return;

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
    }

    function handleSwipeEnd(event) {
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
    }

    function handleSwipeCancel() {
        swipeStart.current = null;
    }

    return (
        <section
            className={`world-navigation ${sidebarCollapsed ? "sidebar-collapsed" : ""
                }`}
            id="world-navigation"
        >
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
                    <span>⌕</span>
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search your world..."
                        aria-label="Search districts"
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
                </label>

                <div className="world-history-controls">
                    <button
                        type="button"
                        onClick={goBack}
                        disabled={historyIndex <= 0}
                        aria-label="Go back"
                    >
                        ←
                    </button>
                    <button
                        type="button"
                        onClick={goForward}
                        disabled={historyIndex >= historyStack.length - 1}
                        aria-label="Go forward"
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
                    type="button"
                    className="world-mobile-menu-button"
                    onClick={() => setMobileMenuOpen((previous) => !previous)}
                    aria-expanded={mobileMenuOpen}
                    aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                >
                    {mobileMenuOpen ? "×" : "☰"}
                </button>
            </header>

            <div
                className={`world-navigation-body ${mobileMenuOpen ? "menu-open" : ""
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
                            {sidebarCollapsed ? "»" : "«"}
                        </button>
                    </div>

                    <button
                        type="button"
                        className={`world-nav-link ${activeDistrict === "home" ? "active" : ""
                            }`}
                        onClick={() => navigate("home")}
                        title="Home"
                    >
                        <span>⌂</span>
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
                            className={`world-nav-link ${activeDistrict === item.id ? "active" : ""
                                }`}
                            onClick={() => navigate(item.id)}
                            title={item.name}
                        >
                            <span>{item.icon}</span>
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

                <main
                    className="world-district-view"
                    style={{ touchAction: "pan-y" }}
                    onPointerDown={handleSwipeStart}
                    onPointerUp={handleSwipeEnd}
                    onPointerCancel={handleSwipeCancel}
                >
                    {activeDistrict === "home" ? (
                        <div className="world-home-view" key="home">
                            <section className="earth-entrance">
                                <div className="earth-star-field" />
                                <div className="earth-nebula earth-nebula-one" />
                                <div className="earth-nebula earth-nebula-two" />

                                <div className="earth-intro">
                                    <span className="world-eyebrow">
                                        YOUR WORLD. YOUR POSSIBILITIES.
                                    </span>

                                    <h1>
                                        Discover.
                                        <br />
                                        <span>Explore. Endure.</span>
                                    </h1>

                                    <p>
                                        One world. Infinite directions.
                                        <br />
                                        Find what inspires you and shape what comes next.
                                    </p>

                                    <button
                                        type="button"
                                        className="earth-explore-button"
                                        onClick={() => navigate("discover")}
                                    >
                                        Enter your world <span>↗</span>
                                    </button>
                                </div>

                                <div className="earth-visual" aria-hidden="true">
                                    <div className="earth-orbit earth-orbit-one" />
                                    <div className="earth-orbit earth-orbit-two" />
                                    <div className="earth-orbit earth-orbit-three" />

                                    <div className="earth-planet">
                                        <div className="earth-planet-surface" />
                                        <div className="earth-clouds" />
                                        <div className="earth-atmosphere" />
                                        <div className="earth-planet-shade" />
                                    </div>

                                    <div className="earth-light earth-light-one" />
                                    <div className="earth-light earth-light-two" />
                                    <div className="earth-light earth-light-three" />
                                </div>

                                <div className="earth-bottom-caption">
                                    <span className="earth-caption-line" />
                                    <span>THE WORLD IS YOURS TO EXPLORE</span>
                                    <span className="earth-caption-line" />
                                </div>
                            </section>

                            <section className="world-destinations-section">
                                <div className="world-home-heading">
                                    <div>
                                        <span className="world-eyebrow">CHOOSE YOUR DIRECTION</span>
                                        <h2>Where will you go?</h2>
                                    </div>
                                    <span>Six districts. Endless possibilities.</span>
                                </div>

                                <div className="world-destination-grid">
                                    {destinations.map((item) => (
                                        <button
                                            type="button"
                                            className="world-destination-card"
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
                            </section>
                        </div>
                    ) : activeDestination ? (
                        <div
                            className={`world-district-content district-${activeDestination.color}`}
                            key={activeDestination.id}
                        >
                            <div className="world-breadcrumb">
                                <button type="button" onClick={() => navigate("home")}>
                                    Home
                                </button>
                                <span>›</span>
                                <span>{activeDestination.name}</span>
                            </div>

                            <div className="world-district-hero">
                                <div className="world-district-orb">
                                    {activeDestination.icon}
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
                                ← Return to your world
                            </button>
                        </div>
                    ) : null}
                </main>
            </div>

            <nav className="world-mobile-bottom-nav" aria-label="Main navigation">
                {mobileDestinations.map((item) => (
                    <button
                        type="button"
                        key={item.id}
                        className={activeDistrict === item.id ? "active" : ""}
                        onClick={() => navigate(item.id)}
                        aria-current={activeDistrict === item.id ? "page" : undefined}
                    >
                        <span>{item.icon}</span>
                        {item.label}
                    </button>
                ))}
            </nav>
        </section>
    );
}
