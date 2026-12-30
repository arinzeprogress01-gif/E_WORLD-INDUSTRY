
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { supportedLanguages } from "../i18n/index.js";
import "./WorldNavigation.css";
import "../human-interface.css";
import DistrictExperiences from "./DistrictExperiences.jsx";
import WorldIcon from "./WorldIcon.jsx";

const destinations = [
  { id: "discover", icon: "discover", color: "violet" },
  { id: "learning", icon: "learning", color: "blue" },
  { id: "entertainment", icon: "entertainment", color: "pink" },
  { id: "social", icon: "social", color: "green" },
  { id: "opportunities", icon: "opportunities", color: "orange" },
  { id: "marketplace", icon: "marketplace", color: "gold" },
];

const routeOrder = ["home", ...destinations.map((item) => item.id)];

const mobileDestinations = [
  { id: "home", label: "common.home", icon: "home" },
  { id: "discover", label: "districts.discover.name", icon: "discover" },
  { id: "learning", label: "common.learning", icon: "learning" },
  { id: "social", label: "common.social", icon: "social" },
  { id: "opportunities", label: "common.explore", icon: "opportunities" },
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
  const { t, i18n } = useTranslation();

  const currentLanguage = (
    i18n.resolvedLanguage ||
    i18n.language ||
    "en"
  ).split("-")[0];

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
    const query = search.trim().toLocaleLowerCase(
      i18n.resolvedLanguage || i18n.language || "en"
    );

    if (!query) return destinations;

    return destinations.filter((item) => {
      const searchableText = [
        t(`districts.${item.id}.name`),
        t(`districts.${item.id}.description`),
        t(`navigation.categories.${item.id}`),
      ]
        .join(" ")
        .toLocaleLowerCase(i18n.resolvedLanguage || i18n.language || "en");

      return searchableText.includes(query);
    });
  }, [search, t, i18n.language, i18n.resolvedLanguage]);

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
      className={`world-navigation ${sidebarCollapsed ? "sidebar-collapsed" : ""} ${mobileMenuOpen ? "menu-open" : ""}`}
      id="world-navigation"
    >
      {/* GLOBAL HEADER */}
      <header className="world-navigation-top">
        <button
          type="button"
          className="world-brand"
          onClick={() => navigate("home")}
          aria-label={t("common.home")}
        >
          <span className="world-brand-symbol">E</span>

          <span className="world-brand-copy">
            <strong>E-WORLD</strong>
            <small>{t("navigation.brand")}</small>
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
            placeholder={`${t("common.search")} ${t("navigation.searchDistricts")}...`}
            aria-label={t("navigation.searchDistricts")}
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label={t("common.close")}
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
            aria-label={t("navigation.goBack")}
            title={t("navigation.goBack")}
          >
            <WorldIcon name="back" size={18} />
          </button>

          <button
            type="button"
            onClick={goForward}
            disabled={historyIndex >= historyStack.length - 1}
            aria-label={t("navigation.goForward")}
            title={t("navigation.goForward")}
          >
            <WorldIcon name="forward" size={18} />
          </button>

          <button
            type="button"
            className="world-home-button"
            onClick={() => navigate("home")}
          >
            <WorldIcon name="home" size={15} />
            <span>{t("common.home")}</span>
          </button>
        </div>

        <div className="world-header-actions">
         <label
            htmlFor="eworld-language-selector"
            className="world-language-control"
            style={{
              width: "100%",
              minWidth: 0,
              maxWidth: "145px",
              padding: "8px 5px",
              border: "none",
              borderRadius: 0,
              outline: "none",
              boxShadow: "none",
              background: "transparent",
              color: "#f2f5fb",
              fontSize: "12px",
              cursor: "pointer",
            }}
>
            <WorldIcon name="globe" size={17} />

            <span className="sr-only">
              {t("language.choose")}
            </span>

            <select
              id="eworld-language-selector"
              value={currentLanguage}
              onChange={(event) => {
                i18n.changeLanguage(event.target.value);
              }}
              aria-label={t("language.choose")}
              title={t("language.label")}
              style={{
                maxWidth: "145px",
                padding: "9px 28px 9px 10px",
                borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.16)",
                background: "rgba(10,15,25,0.88)",
                color: "#f2f5fb",
                fontSize: "12px",
                cursor: "pointer",
                outline: "none",
              }}
            >
              {supportedLanguages.map((language) => (
                <option
                  key={language.code}
                  value={language.code}
                  style={{
                    background: "#101722",
                    color: "#f2f5fb",
                  }}
                >
                  {language.nativeName}
                </option>
              ))}
            </select>
          </label>

          {headerActions}
        </div>

        <button
          type="button"
          className="world-desktop-menu-button"
          onClick={() => setSidebarCollapsed((previous) => !previous)}
          aria-expanded={!sidebarCollapsed}
          aria-controls="world-district-sidebar"
          aria-label={sidebarCollapsed ? t("navigation.expandSidebar") : t("navigation.collapseSidebar")}
          title={sidebarCollapsed ? t("navigation.expandSidebar") : t("navigation.collapseSidebar")}
        >
          <WorldIcon name="menu" size={19} />
        </button>

        <button
          type="button"
          className="world-mobile-menu-button"
          onClick={() => setMobileMenuOpen((previous) => !previous)}
          aria-expanded={mobileMenuOpen}
          aria-label={
            mobileMenuOpen ? t("common.close") : t("common.explore")
          }
        >
          <WorldIcon
            name={mobileMenuOpen ? "close" : "menu"}
            size={21}
          />
        </button>
      </header>

      {/* SIDEBAR AND MAIN CONTENT */}
      <div
        className={`world-navigation-body ${mobileMenuOpen ? "menu-open" : ""
          }`}
      >
        {mobileMenuOpen && (
        <button
          type="button"
          className="world-mobile-menu-overlay"
          onClick={() => setMobileMenuOpen(false)}
          aria-label={t("common.close")}
        />
      )}
        {!sidebarCollapsed && !mobileMenuOpen && (
          <button
            type="button"
            className="world-sidebar-backdrop"
            aria-label={t("common.close")}
            onClick={() => setSidebarCollapsed(true)}
          />
        )}
        <aside
          id="world-district-sidebar"
          className="world-district-sidebar"
        >
          <div className="world-sidebar-top">
            <p className="world-sidebar-heading">
              {t("common.yourWorld")}
            </p>

            <button
              type="button"
              className="world-sidebar-toggle"
              onClick={() => setSidebarCollapsed((previous) => !previous)}
              aria-label={
                sidebarCollapsed
                  ? t("navigation.expandSidebar")
                  : t("navigation.collapseSidebar")
              }
              title={
                sidebarCollapsed
                  ? t("navigation.expandSidebar")
                  : t("navigation.collapseSidebar")
              }
            >
              <WorldIcon
                name={sidebarCollapsed ? "expand" : "collapse"}
                size={18}
              />
            </button>
          </div>

          <button
            type="button"
            className={`world-nav-link ${activeDistrict === "home" ? "active" : ""
              }`}
            onClick={() => navigate("home")}
            title={t("common.home")}
          >
            <span>
              <WorldIcon name="home" size={19} />
            </span>
            <span className="world-nav-label">
              {t("common.home")}
            </span>
            {activeDistrict === "home" && <i />}
          </button>

          <p className="world-sidebar-heading world-sidebar-spaced">
            {t("navigation.exploreDistricts")}
          </p>

          {filteredDestinations.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`world-nav-link ${activeDistrict === item.id ? "active" : ""
                }`}
              onClick={() => navigate(item.id)}
              title={t(`districts.${item.id}.name`)}
            >
              <span>
                <WorldIcon name={item.icon} size={19} />
              </span>
              <span className="world-nav-label">
                {t(`districts.${item.id}.name`)}
              </span>
              {activeDistrict === item.id && <i />}
            </button>
          ))}

          {filteredDestinations.length === 0 && (
            <p className="world-no-results">
              {t("navigation.noDistricts")}
            </p>
          )}

          <div className="world-sidebar-footer">
            <span className="world-status-dot" />
            <span className="world-sidebar-footer-label">
              {t("navigation.worldReady")}
            </span>
          </div>
        </aside>

        {/* HOMEPAGE AND DISTRICT PAGES SHARE THIS CONTENT COLUMN */}
        <main
          className={`world-district-view ${activeDistrict === "home" ? "world-home-navigation-view" : ""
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
                  {t("common.home")}
                </button>

                <span>
                  <WorldIcon name="chevron" size={14} />
                </span>

                <span>
                  {t(`districts.${activeDestination.id}.name`)}
                </span>
              </div>

              <div className="world-district-hero">
                <div className="world-district-orb">
                  <WorldIcon name={activeDestination.icon} size={34} />
                </div>

                <div className="world-district-copy">
                  <span className="world-eyebrow">
                    {t(`navigation.categories.${activeDestination.id}`)}
                  </span>

                  <h2>
                    {t(`districts.${activeDestination.id}.name`)}
                  </h2>

                  <p>
                    {t(`districts.${activeDestination.id}.description`)}
                  </p>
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
                <span>{t("navigation.returnHome")}</span>
              </button>
            </div>
          ) : null}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav
        className="world-mobile-bottom-nav"
        aria-label={t("navigation.exploreDistricts")}
      >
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
            {t(item.label)}
          </button>
        ))}
      </nav>
    </section>
  );
}
