
import { useState } from "react";
import { useTranslation } from "react-i18next";
import "./WorldPortals.css";

const portals = [
  {
    id: "learning",
    icon: "🪐",
    category: "KNOWLEDGE",
    name: "Learning Universe",
    atmosphere: "learning",
    features: [
      "Skill journeys",
      "Interactive lessons",
      "Learning communities",
    ],
  },
  {
    id: "entertainment",
    icon: "🎭",
    category: "EXPERIENCES",
    name: "Entertainment City",
    atmosphere: "entertainment",
    features: [
      "Interactive stories",
      "Games and play",
      "Creator spaces",
    ],
  },
  {
    id: "community",
    icon: "🌐",
    category: "CONNECTION",
    name: "Social Universe",
    atmosphere: "community",
    features: [
      "Interest communities",
      "Shared spaces",
      "Global conversations",
    ],
  },
  {
    id: "opportunities",
    icon: "🚀",
    category: "POSSIBILITIES",
    name: "Opportunity Gateway",
    atmosphere: "opportunities",
    features: [
      "Career discovery",
      "Projects and gigs",
      "Personal portfolio",
    ],
  },
];

export default function WorldPortals() {
  const { t, i18n } = useTranslation();

  const [selected, setSelected] = useState(null);
  const [entered, setEntered] = useState(null);

  function getTranslationId(portal) {
    if (portal.id === "community") {
      return i18n.exists("portals.worlds.community")
        ? "community"
        : "social";
    }

    return portal.id;
  }

  function getPortalContent(portal) {
    const translationId = getTranslationId(portal);
    const translationPath = `portals.worlds.${translationId}`;

    const translatedFeatures = t(`${translationPath}.features`, {
      returnObjects: true,
      defaultValue: portal.features,
    });

    let features = portal.features;

    if (Array.isArray(translatedFeatures)) {
      features = translatedFeatures;
    } else if (typeof translatedFeatures === "string") {
      features = translatedFeatures
        .split(/\s*[,،]\s*/)
        .filter(Boolean);
    }

    return {
      category: t(`${translationPath}.category`, {
        defaultValue: portal.category,
      }),
      name: t(`${translationPath}.name`, {
        defaultValue: portal.name,
      }),
      description: t(`${translationPath}.description`, {
        defaultValue: "Explore new experiences and possibilities.",
      }),
      features,
    };
  }

  function closeExperience() {
    setEntered(null);
  }

  return (
    <section className="portal-universe">
      <div className="portal-heading">
        <div>
          <span className="portal-eyebrow">
            {t("portals.eyebrow", "YOUR WORLD IS EXPANDING")}
          </span>

          <h2>
            {t("portals.title", "Choose a world to explore.")}
          </h2>

          <p>
            {t(
              "portals.description",
              "Every doorway leads to a different possibility."
            )}
          </p>
        </div>

        <span className="portal-count">
          {t("portals.available", "04 WORLDS AVAILABLE")}
        </span>
      </div>

      <div className="portal-stage">
        <div className="portal-orbit portal-orbit-one" />
        <div className="portal-orbit portal-orbit-two" />

        {portals.map((portal, index) => {
          const content = getPortalContent(portal);

          return (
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

              <span className="portal-category">
                {content.category}
              </span>

              <strong>{content.name}</strong>

              <span className="portal-explore">
                {t("portals.explore", "EXPLORE")} ↗
              </span>
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="portal-preview" key={selected.id}>
          {(() => {
            const content = getPortalContent(selected);

            return (
              <>
                <div className="portal-preview-icon">
                  {selected.icon}
                </div>

                <div className="portal-preview-copy">
                  <span>{content.category}</span>

                  <h3>{content.name}</h3>

                  <p>{content.description}</p>

                  <div className="portal-features">
                    {content.features.map((feature, index) => (
                      <span key={`${selected.id}-${index}`}>
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  className="portal-enter-button"
                  onClick={() => setEntered(selected)}
                >
                  {t("portals.enter", "Enter this world")}
                  <span>→</span>
                </button>
              </>
            );
          })()}
        </div>
      )}

      {entered && (
        <div className="portal-experience-overlay">
          <div className="portal-experience">
            <button
              type="button"
              className="portal-close"
              onClick={closeExperience}
              aria-label={t("common.close", "Close")}
            >
              ×
            </button>

            {(() => {
              const content = getPortalContent(entered);

              return (
                <>
                  <span className="experience-icon">
                    {entered.icon}
                  </span>

                  <span className="portal-eyebrow">
                    {t(
                      "portals.welcome",
                      "WELCOME TO YOUR NEXT EXPERIENCE"
                    )}
                  </span>

                  <h2>{content.name}</h2>

                  <p>{content.description}</p>

                  <div className="experience-coming">
                    <span className="experience-pulse" />
                    {t(
                      "portals.initialized",
                      "EXPERIENCE SPACE INITIALIZED"
                    )}
                  </div>

                  <div className="experience-features portal-features">
                    {content.features.map((feature, index) => (
                      <span key={`${entered.id}-${index}`}>
                        {feature}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="portal-enter-button"
                    onClick={closeExperience}
                  >
                    {t("common.returnToWorld", "Return to my world")}
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
}
