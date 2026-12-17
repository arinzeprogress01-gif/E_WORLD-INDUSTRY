
import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";

import en from "./locales/en/translation.json";
import es from "./locales/es/translation.json";
import fr from "./locales/fr/translation.json";
import pt from "./locales/pt/translation.json";
import de from "./locales/de/translation.json";
import it from "./locales/it/translation.json";
import nl from "./locales/nl/translation.json";
import pl from "./locales/pl/translation.json";
import ru from "./locales/ru/translation.json";
import uk from "./locales/uk/translation.json";
import tr from "./locales/tr/translation.json";
import ar from "./locales/ar/translation.json";
import ur from "./locales/ur/translation.json";
import hi from "./locales/hi/translation.json";
import bn from "./locales/bn/translation.json";
import zh from "./locales/zh/translation.json";
import ja from "./locales/ja/translation.json";
import ko from "./locales/ko/translation.json";
import id from "./locales/id/translation.json";
import sw from "./locales/sw/translation.json";

export const supportedLanguages = [
    { code: "en", name: "English", nativeName: "English" },
    { code: "es", name: "Spanish", nativeName: "Español" },
    { code: "fr", name: "French", nativeName: "Français" },
    { code: "pt", name: "Portuguese", nativeName: "Português" },
    { code: "de", name: "German", nativeName: "Deutsch" },
    { code: "it", name: "Italian", nativeName: "Italiano" },
    { code: "nl", name: "Dutch", nativeName: "Nederlands" },
    { code: "pl", name: "Polish", nativeName: "Polski" },
    { code: "ru", name: "Russian", nativeName: "Русский" },
    { code: "uk", name: "Ukrainian", nativeName: "Українська" },
    { code: "tr", name: "Turkish", nativeName: "Türkçe" },
    { code: "ar", name: "Arabic", nativeName: "العربية" },
    { code: "ur", name: "Urdu", nativeName: "اردو" },
    { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
    { code: "bn", name: "Bengali", nativeName: "বাংলা" },
    { code: "zh", name: "Chinese", nativeName: "中文" },
    { code: "ja", name: "Japanese", nativeName: "日本語" },
    { code: "ko", name: "Korean", nativeName: "한국어" },
    { code: "id", name: "Indonesian", nativeName: "Bahasa Indonesia" },
    { code: "sw", name: "Swahili", nativeName: "Kiswahili" },
];

export const RTL_LANGUAGES = ["ar", "ur"];

export function applyLanguageDirection(language) {
    if (typeof document === "undefined") return;

    const languageCode = language?.split("-")[0] || "en";
    const direction = RTL_LANGUAGES.includes(languageCode) ? "rtl" : "ltr";

    document.documentElement.lang = languageCode;
    document.documentElement.dir = direction;
    document.body?.setAttribute("dir", direction);
}

const resources = {
    en: { translation: en },
    es: { translation: es },
    fr: { translation: fr },
    pt: { translation: pt },
    de: { translation: de },
    it: { translation: it },
    nl: { translation: nl },
    pl: { translation: pl },
    ru: { translation: ru },
    uk: { translation: uk },
    tr: { translation: tr },
    ar: { translation: ar },
    ur: { translation: ur },
    hi: { translation: hi },
    bn: { translation: bn },
    zh: { translation: zh },
    ja: { translation: ja },
    ko: { translation: ko },
    id: { translation: id },
    sw: { translation: sw },
};

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources,

        lng: undefined,
        fallbackLng: "en",

        supportedLngs: supportedLanguages.map(
            (language) => language.code
        ),

        nonExplicitSupportedLngs: true,
        load: "languageOnly",

        detection: {
            order: ["localStorage", "navigator", "htmlTag"],
            lookupLocalStorage: "eworld-language",
            caches: ["localStorage"],
        },

        interpolation: {
            escapeValue: false,
        },

        react: {
            useSuspense: false,
        },

        returnNull: false,
        returnEmptyString: false,
    });

i18n.on("languageChanged", applyLanguageDirection);

if (typeof document !== "undefined") {
    applyLanguageDirection(
        i18n.resolvedLanguage || i18n.language || "en"
    );
}

export default i18n;
