import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/useAuth.js";
import OnboardingVisual from "./OnboardingVisual.jsx";
import "./onboarding-experience.css";
import "../../human-interface.css";

const STEP_KEYS = ["foundation", "curiosity", "direction", "experience"];

const AGE_GROUPS = [
    { value: "Under 13", key: "under13" },
    { value: "13–17", key: "teen" },
    { value: "18+", key: "adult" },
];

const INTERESTS = [
    ["Technology", "⌘", "Technology"],
    ["Science", "⚛", "Science"],
    ["Business", "↗", "Business"],
    ["Art & Design", "✳", "ArtDesign"],
    ["Music", "♫", "Music"],
    ["Gaming", "◇", "Gaming"],
    ["Sports", "◎", "Sports"],
    ["Learning", "∿", "Learning"],
    ["Entertainment", "✦", "Entertainment"],
    ["Community", "⌘", "Community"],
    ["Fashion", "◈", "Fashion"],
    ["Travel", "⌖", "Travel"],
];

const GOALS = [
    ["Learn new skills", "01"],
    ["Meet people", "02"],
    ["Find opportunities", "03"],
    ["Build a business", "04"],
    ["Create things", "05"],
    ["Stay informed", "06"],
    ["Relax and explore", "07"],
];

const STYLES = [
    ["Dynamic & exploratory", "✧"],
    ["Creative & expressive", "✳"],
    ["Focused & productive", "⌘"],
    ["Calm & minimal", "◌"],
];

const AVATARS = [
    ["explorer", "⌖"],
    ["creator", "✳"],
    ["thinker", "⌘"],
    ["athlete", "↗"],
    ["dreamer", "✧"],
    ["robot", "◇"],
];

function ToggleCard({ selected, onClick, icon, title, description, compact = false }) {
    return (
        <button
            type="button"
            className={`onboarding-choice ${selected ? "is-selected" : ""} ${compact ? "is-compact" : ""}`}
            onClick={onClick}
            aria-pressed={selected}
        >
            {icon && <span className="onboarding-choice-icon">{icon}</span>}
            <span className="onboarding-choice-copy">
                <strong>{title}</strong>
                {description && <small>{description}</small>}
            </span>
            <span className="onboarding-choice-check" aria-hidden="true">{selected ? "✓" : "+"}</span>
        </button>
    );
}

export default function OnboardingExperience() {
    const { t } = useTranslation();
    const { profile, updateProfile, finishOnboarding } = useAuth();
    const [step, setStep] = useState(() => Math.min(3, Math.max(0, Number(profile?.onboardingStep) || 0)));
    const [ageGroup, setAgeGroup] = useState(profile?.ageGroup || "");
    const [interests, setInterests] = useState(profile?.interests || []);
    const [goals, setGoals] = useState(profile?.goals || []);
    const [experienceStyle, setExperienceStyle] = useState(profile?.experienceStyle || "");
    const [archetype, setArchetype] = useState(profile?.archetype || profile?.avatar || "explorer");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const stepKey = STEP_KEYS[step];
    const progress = useMemo(() => ((step + 1) / STEP_KEYS.length) * 100, [step]);

    const toggleValue = (value, setter) => {
        setter((current) => current.includes(value)
            ? current.filter((item) => item !== value)
            : [...current, value]
        );
    };

    const canContinue = [
        Boolean(ageGroup),
        interests.length >= 3,
        goals.length >= 1,
        Boolean(experienceStyle) && Boolean(archetype),
    ][step];

    const saveAndContinue = async () => {
        if (!canContinue || saving) return;
        setSaving(true);
        setError("");

        try {
            if (step === 0) {
                await updateProfile({ ageGroup, onboardingStep: 1 });
            } else if (step === 1) {
                await updateProfile({ interests, onboardingStep: 2 });
            } else if (step === 2) {
                await updateProfile({ goals, onboardingStep: 3 });
            } else {
                await updateProfile({ experienceStyle, archetype, avatar: archetype });
                await finishOnboarding();
            }

            if (step < 3) setStep((current) => current + 1);
        } catch (saveError) {
            setError(saveError?.message || t("onboarding.saveError"));
        } finally {
            setSaving(false);
        }
    };

    const goBack = () => {
        if (!saving && step > 0) {
            setError("");
            setStep((current) => current - 1);
        }
    };

    return (
        <main className="onboarding-shell">
            <div className="onboarding-grain" />
            <header className="onboarding-topbar">
                <div className="onboarding-brand-lockup">
                    <span className="onboarding-brand-mark">E</span>
                    <span>{t("onboarding.brand")}<span className="onboarding-brand-period">.</span></span>
                </div>
                <div className="onboarding-top-meta"><span className="onboarding-live-dot" />{t("onboarding.topMeta")}</div>
                <div className="onboarding-step-count">{t("onboarding.progress", { current: String(step + 1).padStart(2, "0") })}</div>
            </header>

            <div className="onboarding-progress-track"><span style={{ width: `${progress}%` }} /></div>

            <div className="onboarding-layout">
                <aside className="onboarding-visual-panel">
                    <OnboardingVisual />
                    <div className="onboarding-visual-vignette" />
                    <div className="onboarding-visual-heading">
                        <span>{t("onboarding.visualLabel")}</span>
                        <h2>{t("onboarding.visualHeadline").split("|").map((line, index) => (
                            <span key={line}>{index === 2 ? <em>{line}</em> : line}{index < 2 && <br />}</span>
                        ))}</h2>
                    </div>
                    <div className="onboarding-visual-footer"><span>{t("onboarding.visualFooterLeft")}</span><span>{t("onboarding.visualFooterRight")}</span></div>
                    <div className="onboarding-visual-coordinates">{t("onboarding.coordinates")}</div>
                </aside>

                <section className="onboarding-content-panel" aria-live="polite">
                    <div className="onboarding-content-inner" key={step}>
                        <div className="onboarding-step-label">{t(`onboarding.steps.${stepKey}.eyebrow`)}</div>
                        <h1>{t(`onboarding.steps.${stepKey}.title`)}</h1>
                        <p className="onboarding-intro">{t(`onboarding.steps.${stepKey}.description`)}</p>

                        {step === 0 && (
                            <div className="onboarding-options onboarding-age-options">
                                {AGE_GROUPS.map((item) => (
                                    <ToggleCard key={item.value} selected={ageGroup === item.value} onClick={() => setAgeGroup(item.value)} title={t(`onboarding.ageGroups.${item.key}.title`)} description={t(`onboarding.ageGroups.${item.key}.detail`)} />
                                ))}
                                <p className="onboarding-privacy-note">{t("onboarding.privacyAge")}</p>
                            </div>
                        )}

                        {step === 1 && (
                            <>
                                <div className="onboarding-selection-meta"><span>{t("onboarding.selectAtLeast3")}</span><strong>{t("onboarding.selected", { count: interests.length.toString().padStart(2, "0") })}</strong></div>
                                <div className="onboarding-interest-grid">
                                    {INTERESTS.map(([value, icon, key]) => (
                                        <ToggleCard key={value} selected={interests.includes(value)} onClick={() => toggleValue(value, setInterests)} icon={icon} title={t(`onboarding.interests.${key}`)} compact />
                                    ))}
                                </div>
                            </>
                        )}

                        {step === 2 && (
                            <div className="onboarding-options onboarding-goal-options">
                                {GOALS.map(([value, number]) => (
                                    <ToggleCard key={value} selected={goals.includes(value)} onClick={() => toggleValue(value, setGoals)} icon={number} title={t(`onboarding.goals.${value}.title`)} description={t(`onboarding.goals.${value}.detail`)} compact />
                                ))}
                            </div>
                        )}

                        {step === 3 && (
                            <div className="onboarding-final-options">
                                <div className="onboarding-subgroup">
                                    <div className="onboarding-selection-meta"><span>{t("onboarding.experienceAtmosphere")}</span><strong>{t("onboarding.chooseOne")}</strong></div>
                                    <div className="onboarding-style-grid">
                                        {STYLES.map(([value, icon]) => (
                                            <ToggleCard key={value} selected={experienceStyle === value} onClick={() => setExperienceStyle(value)} icon={icon} title={t(`onboarding.styles.${value}.title`)} description={t(`onboarding.styles.${value}.detail`)} compact />
                                        ))}
                                    </div>
                                </div>
                                <div className="onboarding-subgroup">
                                    <div className="onboarding-selection-meta"><span>{t("onboarding.startingArchetype")}</span><strong>{t("onboarding.chooseOne")}</strong></div>
                                    <div className="onboarding-avatar-grid">
                                        {AVATARS.map(([value, icon]) => (
                                            <button key={value} type="button" className={`onboarding-avatar ${archetype === value ? "is-selected" : ""}`} onClick={() => setArchetype(value)} aria-pressed={archetype === value}>
                                                <span>{icon}</span><strong>{t(`onboarding.avatars.${value}`)}</strong>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {error && <p className="onboarding-error" role="alert">{error}</p>}

                        <div className="onboarding-actions">
                            <button type="button" className="onboarding-back" onClick={goBack} disabled={step === 0 || saving}>{t("onboarding.back")}</button>
                            <button type="button" className="onboarding-next" onClick={saveAndContinue} disabled={!canContinue || saving}>
                                <span>{saving ? t("onboarding.saving") : step === 3 ? t("onboarding.complete") : t("onboarding.continue")}</span>
                                <span className="onboarding-next-arrow">{saving ? "···" : "↗"}</span>
                            </button>
                        </div>
                        <div className="onboarding-save-note"><span className="onboarding-save-lock">◇</span>{t("onboarding.saveNote")}</div>
                    </div>
                </section>
            </div>
        </main>
    );
}
