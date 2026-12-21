import { useState } from "react";
import "./personalization-control-panel.css";

const ARCHETYPES = ["thinker", "creator", "explorer", "athlete", "dreamer", "robot"];
const STYLES = ["Dynamic & exploratory", "Creative & expressive", "Focused & productive", "Calm & minimal"];
const INTERESTS = ["Technology", "Science", "Business", "Art & Design", "Music", "Gaming", "Sports", "Learning", "Entertainment", "Community", "Fashion", "Travel"];
const GOALS = ["Learn new skills", "Meet people", "Find opportunities", "Build a business", "Create things", "Stay informed", "Relax and explore"];
const LABELS = { thinker: "Thinker", creator: "Creator", explorer: "Explorer", athlete: "Athlete", dreamer: "Dreamer", robot: "Robot" };

export default function PersonalizationControlPanel({ profile, onSave, onClose }) {
  const [archetype, setArchetype] = useState(profile?.archetype || profile?.avatar || "explorer");
  const [experienceStyle, setExperienceStyle] = useState(profile?.experienceStyle || STYLES[0]);
  const [interests, setInterests] = useState(profile?.interests || []);
  const [goals, setGoals] = useState(profile?.goals || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);


  const toggle = (value, setter) => setter((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  const save = async (event) => {
    event.preventDefault();
    if (interests.length < 3 || goals.length < 1) {
      setError("Choose at least three interests and one goal so your world has enough signals to personalize around.");
      return;
    }
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await onSave({ archetype, avatar: archetype, experienceStyle, interests, goals });
      setSaved(true);
    } catch (saveError) {
      setError(saveError?.message || "Your preferences could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="personalization-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <section className="personalization-panel" role="dialog" aria-modal="true" aria-labelledby="personalization-title">
        <header className="personalization-panel-header">
          <div><span>YOUR WORLD CONFIGURATION</span><h2 id="personalization-title">Shape your universe.</h2><p>Your choices change the pathways, priorities and atmosphere of your E-WORLD home.</p></div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close personalization settings">×</button>
        </header>
        <form onSubmit={save}>
          <fieldset><legend>01 · Your starting archetype</legend><div className="personalization-archetypes">{ARCHETYPES.map((item) => <button type="button" key={item} className={archetype === item ? "is-selected" : ""} onClick={() => setArchetype(item)} aria-pressed={archetype === item}><span>{({ thinker: "⌘", creator: "✳", explorer: "⌖", athlete: "↗", dreamer: "✧", robot: "◇" })[item]}</span><strong>{LABELS[item]}</strong></button>)}</div></fieldset>
          <fieldset><legend>02 · How your world should feel</legend><div className="personalization-style-list">{STYLES.map((style) => <label key={style} className={experienceStyle === style ? "is-selected" : ""}><input type="radio" name="experienceStyle" value={style} checked={experienceStyle === style} onChange={() => setExperienceStyle(style)}/><span>{style}</span><i>{experienceStyle === style ? "SELECTED" : "CHOOSE"}</i></label>)}</div></fieldset>
          <fieldset><legend>03 · Your interests <small>{interests.length} selected · choose at least 3</small></legend><div className="personalization-chip-grid">{INTERESTS.map((item) => <button type="button" key={item} className={interests.includes(item) ? "is-selected" : ""} onClick={() => toggle(item, setInterests)} aria-pressed={interests.includes(item)}>{item}</button>)}</div></fieldset>
          <fieldset><legend>04 · What you want to achieve <small>{goals.length} selected</small></legend><div className="personalization-chip-grid">{GOALS.map((item) => <button type="button" key={item} className={goals.includes(item) ? "is-selected" : ""} onClick={() => toggle(item, setGoals)} aria-pressed={goals.includes(item)}>{item}</button>)}</div></fieldset>
          {error && <p className="personalization-feedback is-error" role="alert">{error}</p>}
          {saved && <p className="personalization-feedback" role="status">Your personal-world configuration has been saved and applied.</p>}
          <footer><span>All 12 worlds remain accessible. Only your personal arrangement changes.</span><button type="submit" disabled={saving}>{saving ? "APPLYING YOUR WORLD…" : "SAVE & REGENERATE MY WORLD ↗"}</button></footer>
        </form>
      </section>
    </div>
  );
}
