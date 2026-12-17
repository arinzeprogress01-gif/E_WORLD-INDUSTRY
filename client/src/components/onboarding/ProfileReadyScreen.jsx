import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/useAuth.js";
import OnboardingVisual from "./OnboardingVisual.jsx";
import "./profile-ready-screen.css";

export default function ProfileReadyScreen() {
    const { t } = useTranslation();
    const { profile, logout } = useAuth();
    const [signingOut, setSigningOut] = useState(false);

    const signOut = async () => {
        if (signingOut) return;
        setSigningOut(true);
        try {
            await logout();
        } finally {
            setSigningOut(false);
        }
    };

    const interestCount = Array.isArray(profile?.interests) ? profile.interests.length : 0;
    const goalCount = Array.isArray(profile?.goals) ? profile.goals.length : 0;
    const headline = t("onboarding.profileReady.headline").split("|");

    return (
        <main className="profile-ready-screen">
            <div className="profile-ready-visual"><OnboardingVisual /></div>
            <div className="profile-ready-shade" />
            <header className="profile-ready-brand"><span>E</span> E-WORLD<span className="profile-ready-period">.</span></header>
            <section className="profile-ready-content">
                <div className="profile-ready-kicker"><i /> {t("onboarding.profileReady.kicker")}</div>
                <h1>{headline[0]}<br /><em>{headline[1]}</em></h1>
                <p>{t("onboarding.profileReady.description")}</p>
                <div className="profile-ready-stats">
                    <div><strong>{interestCount.toString().padStart(2, "0")}</strong><span>{t("onboarding.profileReady.interests")}</span></div>
                    <div><strong>{goalCount.toString().padStart(2, "0")}</strong><span>{t("onboarding.profileReady.goals")}</span></div>
                    <div><strong>04/04</strong><span>{t("onboarding.profileReady.stages")}</span></div>
                </div>
                <div className="profile-ready-note">{t("onboarding.profileReady.nextPhase")}</div>
                <button type="button" className="profile-ready-signout" onClick={signOut} disabled={signingOut}>
                    {signingOut ? t("onboarding.profileReady.signingOut") : t("onboarding.profileReady.signOut")}
                </button>
            </section>
            <div className="profile-ready-foot"><span>{t("onboarding.profileReady.footerLeft")}</span><span>{t("onboarding.profileReady.footerRight")}</span></div>
        </main>
    );
}
