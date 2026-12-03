
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import WorldIcon from "./WorldIcon.jsx";
import "./CosmicThemePicker.css";

const IMAGE_ROOT = "/images/cosmic";

const THEMES = [
  {
    id: "yash",
    name: "Deep Cosmos",
    image: `${IMAGE_ROOT}/optimized/pexels-yashbhardwaj18-39686789.jpg`,
    preview: `${IMAGE_ROOT}/thumbnails/pexels-yashbhardwaj18-39686789.jpg`,
  },
  {
    id: "anjan",
    name: "Nebula",
    image: `${IMAGE_ROOT}/optimized/pexels-anjan-karki-2392943-13237926.jpg`,
    preview: `${IMAGE_ROOT}/thumbnails/pexels-anjan-karki-2392943-13237926.jpg`,
  },
  {
    id: "daniel",
    name: "Dark Matter",
    image: `${IMAGE_ROOT}/optimized/pexels-danieljschwarz-39724571.jpg`,
    preview: `${IMAGE_ROOT}/thumbnails/pexels-danieljschwarz-39724571.jpg`,
  },
  {
    id: "emre",
    name: "Blue Horizon",
    image: `${IMAGE_ROOT}/optimized/pexels-emre-bilgic-612391750-30616137.jpg`,
    preview: `${IMAGE_ROOT}/thumbnails/pexels-emre-bilgic-612391750-30616137.jpg`,
  },
  {
    id: "lidia",
    name: "Stellar Drift",
    image: `${IMAGE_ROOT}/optimized/pexels-lidia-miralles-575433847-16958934.jpg`,
    preview: `${IMAGE_ROOT}/thumbnails/pexels-lidia-miralles-575433847-16958934.jpg`,
  },
  {
    id: "nerd",
    name: "Event Horizon",
    image: `${IMAGE_ROOT}/optimized/pexels-nerdnonsense-26607691.jpg`,
    preview: `${IMAGE_ROOT}/thumbnails/pexels-nerdnonsense-26607691.jpg`,
  },
  {
    id: "tahmetler",
    name: "Outer Reach",
    image: `${IMAGE_ROOT}/optimized/pexels-tahmetler-11123025.jpg`,
    preview: `${IMAGE_ROOT}/thumbnails/pexels-tahmetler-11123025.jpg`,
  },
];

const DEFAULT_THEME = "yash";
const STORAGE_KEY = "eworld-cosmic-theme";

export default function CosmicThemePicker() {
  const { t } = useTranslation();

  const [selected, setSelected] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      return THEMES.some((theme) => theme.id === saved)
        ? saved
        : DEFAULT_THEME;
    } catch {
      return DEFAULT_THEME;
    }
  });

  const [open, setOpen] = useState(false);

  useEffect(() => {
    const theme =
      THEMES.find((item) => item.id === selected) || THEMES[0];

    const world = document.querySelector(".world");

    world?.style.setProperty(
      "--world-cosmic-image",
      `url("${theme.image}")`
    );

    try {
      localStorage.setItem(STORAGE_KEY, theme.id);
    } catch {
      // Keep the selected theme active for this session.
    }
  }, [selected]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="cosmic-theme-picker">
      <button
        type="button"
        className="cosmic-theme-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={t("theme.trigger", "Change cosmic background")}
        title={t("theme.change", "Change background")}
      >
        <WorldIcon name="palette" size={17} />
        <span>{t("theme.change", "Theme")}</span>
      </button>

      {open && (
        <>
          <button
            type="button"
            className="cosmic-theme-dismiss"
            aria-label={t("theme.closeSelector", "Close theme selector")}
            onClick={() => setOpen(false)}
          />

          <section
            className="cosmic-theme-panel"
            aria-label={t(
              "theme.chooseBackground",
              "Choose your cosmic background"
            )}
          >
            <div className="cosmic-theme-heading">
              <div>
                <strong>
                  {t("theme.atmosphere", "Your atmosphere")}
                </strong>

                <p>
                  {t(
                    "theme.description",
                    "Choose the space that feels right."
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("theme.closeSelector", "Close")}
              >
                <WorldIcon name="close" size={17} />
              </button>
            </div>

            <div className="cosmic-theme-grid">
              {THEMES.map((theme) => {
                const active = selected === theme.id;

                return (
                  <button
                    type="button"
                    key={theme.id}
                    className={`cosmic-theme-option ${
                      active ? "selected" : ""
                    }`}
                    onClick={() => {
                      setSelected(theme.id);
                      setOpen(false);
                    }}
                    aria-pressed={active}
                  >
                    <img
                      src={theme.preview}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />

                    <span>
                      {t(
                        `theme.themes.${theme.id}`,
                        theme.name
                      )}
                    </span>

                    {active && (
                      <span className="cosmic-theme-check">
                        <WorldIcon name="check" size={13} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
