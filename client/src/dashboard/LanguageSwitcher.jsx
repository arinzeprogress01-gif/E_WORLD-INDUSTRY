import { useTranslation } from "react-i18next";
import { supportedLanguages } from "../i18n/index.js";
import "./dashboard-tools.css";

export default function LanguageSwitcher() {
    const { i18n, t } = useTranslation();
    const currentLanguage = (i18n.resolvedLanguage || i18n.language || "en").split("-")[0];

    const handleChange = async (event) => {
        const nextLanguage = event.target.value;
        await i18n.changeLanguage(nextLanguage);
    };

    return (
        <label className="adaptive-language-control">
            <span className="adaptive-language-globe" aria-hidden="true">◎</span>
            <span className="adaptive-sr-only">{t("language.selectLanguage", "Choose language")}</span>
            <select
                className="adaptive-language-select"
                value={currentLanguage}
                onChange={handleChange}
                aria-label={t("language.selectLanguage", "Choose language")}
            >
                {supportedLanguages.map((language) => (
                    <option key={language.code} value={language.code}>
                        {language.nativeName}
                    </option>
                ))}
            </select>
        </label>
    );
}
