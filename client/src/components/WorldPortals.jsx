
import { useState } from "react";
import "./WorldPortals.css";

const portals = [
  {
    id: "learning",
    icon: "🪐",
    name: "Learning Universe",
    category: "KNOWLEDGE",
    description: "Explore skills, ideas, courses and new ways to understand the world.",
    atmosphere: "learning",
    features: ["Skill journeys", "Interactive lessons", "Learning communities"],
  },
  {
    id: "entertainment",
    icon: "🎭",
    name: "Entertainment City",
    category: "EXPERIENCES",
    description: "Discover stories, games, creators, music and experiences.",
    atmosphere: "entertainment",
    features: ["Interactive stories", "Games and play", "Creator spaces"],
  },
  {
    id: "community",
    icon: "🌐",
    name: "Social Universe",
    category: "CONNECTION",
    description: "Meet people, build communities and explore shared interests.",
    atmosphere: "community",
    features: ["Interest communities", "Shared spaces", "Global conversations"],
  },
  {
    id: "opportunities",
    icon: "🚀",
    name: "Opportunity Gateway",
    category: "POSSIBILITIES",
    description: "Discover careers, gigs, projects and opportunities around the world.",
    atmosphere: "opportunities",
    features: ["Career discovery", "Projects and gigs", "Personal portfolio"],
  },
];

export default function WorldPortals() {
  const [selected, setSelected] = useState(null);
  const [entered, setEntered] = useState(null);

  function enterPortal(portal) {
    setEntered(portal);
  }

  function closeExperience() {
    setEntered(null);
  }

  return (
    <section className="portal-universe">
      <div className="portal-heading">
        <div>
          <span className="portal-eyebrow">YOUR WORLD IS EXPANDING</span>
          <h2>Choose a world to explore.</h2>
          <p>Every doorway leads to a different possibility.</p>
        </div>
        <span className="portal-count">04 WORLDS AVAILABLE</span>
      </div>

      <div className="portal-stage">
        <div className="portal-orbit portal-orbit-one" />
        <div className="portal-orbit portal-orbit-two" />

        {portals.map((portal, index) => (
          <button
            type="button"
            key={portal.id}
            className={[
              "world-portal",
              `portal-${portal.atmosphere}`,
              selected?.id === portal.id ? "portal-selected" : "",
            ].join(" ")}
            style={{ "--portal-index": index }}
            onClick={() => setSelected(portal)}
          >
            <span className="portal-glow" />
            <span className="portal-ring">
              <span className="portal-icon">{portal.icon}</span>
            </span>
            <span className="portal-category">{portal.category}</span>
            <strong>{portal.name}</strong>
            <span className="portal-explore">EXPLORE ↗</span>
          </button>
        ))}
      </div>

      {selected && (
        <div className="portal-preview" key={selected.id}>
          <div className="portal-preview-icon">{selected.icon}</div>

          <div className="portal-preview-copy">
            <span>{selected.category}</span>
            <h3>{selected.name}</h3>
            <p>{selected.description}</p>

            <div className="portal-features">
              {selected.features.map((feature) => (
                <span key={feature}>{feature}</span>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="portal-enter-button"
            onClick={() => enterPortal(selected)}
          >
            Enter this world <span>→</span>
          </button>
        </div>
      )}

      {entered && (
        <div className="portal-experience-overlay">
          <div className="portal-experience">
            <button
              type="button"
              className="portal-close"
              onClick={closeExperience}
              aria-label="Close experience"
            >
              ×
            </button>

            <span className="experience-icon">{entered.icon}</span>
            <span className="portal-eyebrow">WELCOME TO YOUR NEXT EXPERIENCE</span>
            <h2>{entered.name}</h2>
            <p>{entered.description}</p>

            <div className="experience-coming">
              <span className="experience-pulse" />
              EXPERIENCE SPACE INITIALIZED
            </div>

            <div className="portal-features experience-features">
              {entered.features.map((feature) => (
                <span key={feature}>{feature}</span>
              ))}
            </div>

            <button
              type="button"
              className="portal-enter-button"
              onClick={closeExperience}
            >
              Return to my world
            </button>
          </div>
        </div>
      )}
    </section>
  );
}