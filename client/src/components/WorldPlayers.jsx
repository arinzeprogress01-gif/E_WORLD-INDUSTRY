
import { useEffect, useState } from "react";
import "./WorldPlayers.css";

const avatarOptions = [
  { id: "explorer", emoji: "🧑🏽‍🚀", label: "Explorer" },
  { id: "creator", emoji: "🧑🏻‍🎨", label: "Creator" },
  { id: "thinker", emoji: "🧑🏿‍🔬", label: "Thinker" },
  { id: "athlete", emoji: "🧑🏼‍🚀", label: "Adventurer" },
  { id: "dreamer", emoji: "🧚🏽", label: "Dreamer" },
  { id: "robot", emoji: "🤖", label: "Digital" },
];

const inhabitants = [
  { id: 1, name: "Nova", avatar: "🧑🏻‍🚀", activity: "Exploring Learning", status: "exploring" },
  { id: 2, name: "Kai", avatar: "🧑🏽‍🎨", activity: "Creating something", status: "creating" },
  { id: 3, name: "Ari", avatar: "🧑🏿‍💻", activity: "Discovering the world", status: "discovering" },
  { id: 4, name: "Mika", avatar: "🧚🏻", activity: "Visiting Entertainment", status: "visiting" },
];

const storageKey = "eworld-avatar";

function readAvatar() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    return {
      name: typeof saved?.name === "string" ? saved.name : "Explorer",
      avatar: avatarOptions.some((item) => item.id === saved?.avatar)
        ? saved.avatar
        : "explorer",
    };
  } catch {
    return { name: "Explorer", avatar: "explorer" };
  }
}

export default function WorldPlayers() {
  const [profile, setProfile] = useState(readAvatar);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftAvatar, setDraftAvatar] = useState(profile.avatar);
  const [customizing, setCustomizing] = useState(false);
  const [notice, setNotice] = useState("");

  const selectedAvatar =
    avatarOptions.find((item) => item.id === profile.avatar) || avatarOptions[0];

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(profile));
    } catch {
      setNotice("Your avatar could not be saved on this device.");
    }
  }, [profile]);

  function saveAvatar(event) {
    event.preventDefault();

    const cleanName = draftName.trim().slice(0, 20);

    if (!cleanName) {
      setNotice("Choose a name for your avatar.");
      return;
    }

    setProfile({ name: cleanName, avatar: draftAvatar });
    setCustomizing(false);
    setNotice("Your world identity has been updated.");
  }

  return (
    <section className="world-players">
      <div className="players-heading">
        <div>
          <span className="players-eyebrow">THE PEOPLE OF E-WORLD</span>
          <h2>A world feels alive because of its people.</h2>
          <p>Create your identity and see who else inhabits this universe.</p>
        </div>
        <span className="players-status">
          <span className="players-status-dot" />
          WORLD PREVIEW
        </span>
      </div>

      <div className="players-world-stage">
        <div className="players-world-grid" />

        <div className="players-world-sun" />

        <div className="platform-one players-world-platform" />
        <div className="platform-two players-world-platform" />
        <div className="platform-three players-world-platform" />

        <div className="player-character player-you">
          <span className="player-name-tag">{profile.name} · YOU</span>
          <span className="player-character-avatar">{selectedAvatar.emoji}</span>
          <span className="player-shadow" />
          <span className="player-character-label">Your avatar</span>
        </div>

        {inhabitants.map((person, index) => (
          <div
            className={`player-character inhabitant inhabitant-${index + 1}`}
            key={person.id}
          >
            <span className="player-name-tag">{person.name}</span>
            <span className="player-character-avatar">{person.avatar}</span>
            <span className="player-shadow" />
            <span className="player-character-label">{person.activity}</span>
          </div>
        ))}

        <div className="world-stage-caption">
          <span className="stage-caption-line" />
          YOUR DIGITAL UNIVERSE
          <span className="stage-caption-line" />
        </div>
      </div>

      <div className="players-bottom">
        <div className="your-identity">
          <span className="identity-avatar">{selectedAvatar.emoji}</span>
          <div>
            <span className="identity-overline">YOUR WORLD IDENTITY</span>
            <strong>{profile.name}</strong>
            <span className="identity-role">{selectedAvatar.label}</span>
          </div>
        </div>

        <button
          type="button"
          className="customize-avatar-button"
          onClick={() => {
            setDraftName(profile.name);
            setDraftAvatar(profile.avatar);
            setNotice("");
            setCustomizing(true);
          }}
        >
          Customize avatar <span>↗</span>
        </button>
      </div>

      <div className="inhabitants-heading">
        <h3>Other inhabitants</h3>
        <span>Illustrative world characters</span>
      </div>

      <div className="inhabitants-list">
        {inhabitants.map((person) => (
          <div className="inhabitant-card" key={person.id}>
            <span className="inhabitant-card-avatar">{person.avatar}</span>
            <div>
              <strong>{person.name}</strong>
              <span>{person.activity}</span>
            </div>
            <span className="inhabitant-indicator" />
          </div>
        ))}
      </div>

      {notice && <p className="avatar-notice" role="status">{notice}</p>}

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
              aria-label="Close avatar customizer"
            >
              ×
            </button>

            <span className="players-eyebrow">MAKE THIS WORLD YOURS</span>
            <h3>Create your identity</h3>
            <p>Choose how you want to appear in E-World.</p>

            <label className="avatar-name-label" htmlFor="avatar-name">
              Display name
            </label>
            <input
              id="avatar-name"
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              maxLength={20}
              placeholder="Enter your world name"
              autoComplete="nickname"
            />

            <span className="avatar-name-label">Choose your avatar</span>
            <div className="avatar-choice-grid">
              {avatarOptions.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`avatar-choice ${draftAvatar === item.id ? "avatar-choice-active" : ""}`}
                  onClick={() => setDraftAvatar(item.id)}
                  aria-pressed={draftAvatar === item.id}
                >
                  <span>{item.emoji}</span>
                  <small>{item.label}</small>
                </button>
              ))}
            </div>

            <button type="submit" className="avatar-save-button">
              Save my identity →
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
