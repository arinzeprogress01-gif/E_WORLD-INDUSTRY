
import { useState } from "react";
import { useTranslation } from "react-i18next";
import "./WorldPlayers.css";

const avatarOptions = [
  { id: "explorer", emoji: "🧑🏽‍🚀" },
  { id: "creator", emoji: "🧑🏻‍🎨" },
  { id: "thinker", emoji: "🧑🏿‍🔬" },
  { id: "athlete", emoji: "🧑🏼‍🚀" },
  { id: "dreamer", emoji: "🧚🏽" },
  { id: "robot", emoji: "🤖" },
];

const inhabitants = [
  {
    id: 1,
    name: "Nova",
    avatar: "🧑🏻‍🚀",
    activity: "exploringLearning",
  },
  {
    id: 2,
    name: "Kai",
    avatar: "🧑🏽‍🎨",
    activity: "creating",
  },
  {
    id: 3,
    name: "Ari",
    avatar: "🧑🏿‍💻",
    activity: "discovering",
  },
  {
    id: 4,
    name: "Mika",
    avatar: "🧚🏻",
    activity: "visitingEntertainment",
  },
];

const storageKey = "eworld-avatar";

function readAvatar() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");

    return {
      name: typeof saved?.name === "string" ? saved.name : "",
      avatar: avatarOptions.some((item) => item.id === saved?.avatar)
        ? saved.avatar
        : "explorer",
    };
  } catch {
    return { name: "", avatar: "explorer" };
  }
}

export default function WorldPlayers() {
  const { t } = useTranslation();

  const [profile, setProfile] = useState(readAvatar);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftAvatar, setDraftAvatar] = useState(profile.avatar);
  const [customizing, setCustomizing] = useState(false);
  const [notice, setNotice] = useState("");

  const selectedAvatar =
    avatarOptions.find((item) => item.id === profile.avatar) ||
    avatarOptions[0];

  const displayName =
    profile.name || t("players.avatarRoles.explorer", "Explorer");

  function saveAvatar(event) {
    event.preventDefault();

    const cleanName = draftName.trim().slice(0, 20);

    if (!cleanName) {
      setNotice(
        t("players.nameRequired", "Choose a name for your avatar.")
      );
      return;
    }

    const updatedProfile = {
      name: cleanName,
      avatar: draftAvatar,
    };

    let savedSuccessfully = true;

    try {
      localStorage.setItem(storageKey, JSON.stringify(updatedProfile));
    } catch {
      savedSuccessfully = false;
    }

    setProfile(updatedProfile);
    setCustomizing(false);

    setNotice(
      savedSuccessfully
        ? t(
          "players.updated",
          "Your world identity has been updated."
        )
        : t(
          "players.saveFailed",
          "Your identity is updated for this session, but could not be saved on this device."
        )
    );
  }

  function openCustomizer() {
    setDraftName(profile.name);
    setDraftAvatar(profile.avatar);
    setNotice("");
    setCustomizing(true);
  }

  return (
    <section className="world-players">
      <div className="players-heading">
        <div>
          <span className="players-eyebrow">
            {t("players.eyebrow", "THE PEOPLE OF E-WORLD")}
          </span>

          <h2>
            {t(
              "players.title",
              "A world feels alive because of its people."
            )}
          </h2>

          <p>
            {t(
              "players.description",
              "Create your identity and see who else inhabits this universe."
            )}
          </p>
        </div>

        <span className="players-status">
          <span className="players-status-dot" />
          {t("players.preview", "WORLD PREVIEW")}
        </span>
      </div>

      <div className="players-world-stage">
        <div className="players-world-grid" />
        <div className="players-world-sun" />

        <div className="platform-one players-world-platform" />
        <div className="platform-two players-world-platform" />
        <div className="platform-three players-world-platform" />

        <div className="player-character player-you">
          <span className="player-name-tag">
            {displayName} · {t("players.yourAvatar", "YOU")}
          </span>

          <span className="player-character-avatar">
            {selectedAvatar.emoji}
          </span>

          <span className="player-shadow" />

          <span className="player-character-label">
            {t("players.yourAvatar", "Your avatar")}
          </span>
        </div>

        {inhabitants.map((person, index) => (
          <div
            className={`player-character inhabitant inhabitant-${index + 1}`}
            key={person.id}
          >
            <span className="player-name-tag">{person.name}</span>

            <span className="player-character-avatar">
              {person.avatar}
            </span>

            <span className="player-shadow" />

            <span className="player-character-label">
              {t(
                `players.activities.${person.activity}`,
                person.activity
              )}
            </span>
          </div>
        ))}

        <div className="world-stage-caption">
          <span className="stage-caption-line" />
          {t("players.digitalUniverse", "YOUR DIGITAL UNIVERSE")}
          <span className="stage-caption-line" />
        </div>
      </div>

      <div className="players-bottom">
        <div className="your-identity">
          <span className="identity-avatar">
            {selectedAvatar.emoji}
          </span>

          <div>
            <span className="identity-overline">
              {t("players.identity", "YOUR WORLD IDENTITY")}
            </span>

            <strong>{displayName}</strong>

            <span className="identity-role">
              {t(
                `players.avatarRoles.${selectedAvatar.id}`,
                selectedAvatar.id
              )}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="customize-avatar-button"
          onClick={openCustomizer}
        >
          {t("players.customize", "Customize avatar")} <span>↗</span>
        </button>
      </div>

      <div className="inhabitants-heading">
        <h3>
          {t("players.otherInhabitants", "Other inhabitants")}
        </h3>

        <span>
          {t(
            "players.illustrative",
            "Illustrative world characters"
          )}
        </span>
      </div>

      <div className="inhabitants-list">
        {inhabitants.map((person) => (
          <div className="inhabitant-card" key={person.id}>
            <span className="inhabitant-card-avatar">
              {person.avatar}
            </span>

            <div>
              <strong>{person.name}</strong>

              <span>
                {t(
                  `players.activities.${person.activity}`,
                  person.activity
                )}
              </span>
            </div>

            <span className="inhabitant-indicator" />
          </div>
        ))}
      </div>

      {notice && (
        <p className="avatar-notice" role="status">
          {notice}
        </p>
      )}

      {customizing && (
        <div
          className="avatar-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setCustomizing(false);
            }
          }}
        >
          <form className="avatar-modal" onSubmit={saveAvatar}>
            <button
              type="button"
              className="avatar-modal-close"
              onClick={() => setCustomizing(false)}
              aria-label={t("common.close")}
            >
              ×
            </button>

            <span className="players-eyebrow">
              {t("players.makeYours", "MAKE THIS WORLD YOURS")}
            </span>

            <h3>
              {t("players.createIdentity", "Create your identity")}
            </h3>

            <p>
              {t(
                "players.chooseAppearance",
                "Choose how you want to appear in E-World."
              )}
            </p>

            <label className="avatar-name-label" htmlFor="avatar-name">
              {t("players.displayName", "Display name")}
            </label>

            <input
              id="avatar-name"
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              maxLength={20}
              placeholder={t(
                "players.namePlaceholder",
                "Enter your world name"
              )}
              autoComplete="nickname"
            />

            <span className="avatar-name-label">
              {t("players.chooseAvatar", "Choose your avatar")}
            </span>

            <div className="avatar-choice-grid">
              {avatarOptions.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`avatar-choice ${draftAvatar === item.id
                      ? "avatar-choice-active"
                      : ""
                    }`}
                  onClick={() => setDraftAvatar(item.id)}
                  aria-pressed={draftAvatar === item.id}
                >
                  <span>{item.emoji}</span>

                  <small>
                    {t(
                      `players.avatarRoles.${item.id}`,
                      item.id
                    )}
                  </small>
                </button>
              ))}
            </div>

            <button type="submit" className="avatar-save-button">
              {t("players.saveIdentity", "Save my identity")} →
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
