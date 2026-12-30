import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en/translation.json";
export const supportedLanguages = [{code:"ar",nativeName:"العربية"},{code:"bn",nativeName:"বাংলা"},{code:"de",nativeName:"Deutsch"},{code:"en",nativeName:"English"},{code:"es",nativeName:"Español"},{code:"fr",nativeName:"Français"},{code:"hi",nativeName:"हिन्दी"},{code:"ha",nativeName:"Hausa"},{code:"ig",nativeName:"Asụsụ Igbo"},{code:"yo",nativeName:"Yorùbá"},{code:"id",nativeName:"Bahasa Indonesia"},{code:"it",nativeName:"Italiano"},{code:"ja",nativeName:"日本語"},{code:"ko",nativeName:"한국어"},{code:"nl",nativeName:"Nederlands"},{code:"pl",nativeName:"Polski"},{code:"pt",nativeName:"Português"},{code:"ru",nativeName:"Русский"},{code:"sw",nativeName:"Kiswahili"},{code:"tr",nativeName:"Türkçe"},{code:"uk",nativeName:"Українська"},{code:"ur",nativeName:"اردو"},{code:"zh",nativeName:"中文"}];
const resources = { en: { translation: en }, ig: { translation: {} }, yo: { translation: {} }, ha: { translation: {} } };
const initialLanguage = (() => { try { return localStorage.getItem("eworld:language") || "en"; } catch { return "en"; } })();
if (!i18n.isInitialized) i18n.use(initReactI18next).init({resources,lng:initialLanguage,fallbackLng:"en",supportedLngs:supportedLanguages.map(x=>x.code),interpolation:{escapeValue:false},react:{useSuspense:false}});
if (typeof document !== "undefined") {
  const syncDocumentLanguage = (language) => {
    const code = String(language || "en").split("-")[0];
    document.documentElement.lang = code;
    document.documentElement.dir = ["ar", "ur"].includes(code) ? "rtl" : "ltr";
    try { localStorage.setItem("eworld:language", code); } catch { /* storage is optional */ }
  };
  syncDocumentLanguage(i18n.resolvedLanguage || i18n.language);
  i18n.on("languageChanged", syncDocumentLanguage);
}
export default i18n;
