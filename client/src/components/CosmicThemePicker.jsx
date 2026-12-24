import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import WorldIcon from "./WorldIcon.jsx";
import "./CosmicThemePicker.css";
import "../human-interface.css";

const THEMES = [
  { id: "blue", name: "Blue", accent: "#83b9e8" },
  { id: "teal", name: "Teal", accent: "#83c9c3" },
  { id: "violet", name: "Violet", accent: "#ad9be8" },
  { id: "red", name: "Red", accent: "#dc9292" },
  { id: "yellow", name: "Yellow", accent: "#d7bd78" },
  { id: "green", name: "Green", accent: "#91c69c" },
];

const STORAGE_KEY = "eworld-interface-theme";

export default function CosmicThemePicker() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return THEMES.some((theme) => theme.id === saved) ? saved : "blue";
    } catch {
      return "blue";
    }
  });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const theme = THEMES.find((item) => item.id === selected) || THEMES[0];
    const root = document.documentElement;
    root.style.setProperty("--ew-ui-accent", theme.accent);
    root.style.setProperty("--wn-accent", theme.accent);
    root.style.setProperty("--ob-cyan", theme.accent);
    root.style.setProperty("--ew-cyan", theme.accent);
    try { localStorage.setItem(STORAGE_KEY, theme.id); } catch { /* session-only */ }
  }, [selected]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <div className="cosmic-theme-picker">
      <button
        type="button"
        className="cosmic-theme-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={t("theme.trigger", "Appearance")}
      >
        <WorldIcon name="palette" size={16} />
        <span>{t("theme.change", "Appearance")}</span>
      </button>
      {open && (
        <section className="cosmic-theme-panel" aria-label={t("theme.chooseBackground", "Choose accent colour")}>
          <div className="cosmic-theme-heading">
            <strong>{t("theme.atmosphere", "Accent colour")}</strong>
            <button type="button" onClick={() => setOpen(false)} aria-label={t("common.close", "Close")}>
              <WorldIcon name="close" size={16} />
            </button>
          </div>
          <div className="eworld-accent-options">
            {THEMES.map((theme) => (
              <button
                type="button"
                key={theme.id}
                className={`eworld-accent-option ${selected === theme.id ? "selected" : ""}`}
                onClick={() => { setSelected(theme.id); setOpen(false); }}
                aria-pressed={selected === theme.id}
                aria-label={theme.name}
                title={theme.name}
              >
                <span style={{ background: theme.accent }} />
                <small>{theme.name}</small>
                {selected === theme.id && <WorldIcon name="check" size={13} />}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
