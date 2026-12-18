import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import uk from "./locales/uk.json";

export const LANGUAGES = [
  { code: "uk", label: "UK" },
  { code: "en", label: "EN" },
] as const;

/**
 * Interface texts live in locales/*.json; components read them with t("key").
 * Ukrainian by default; the choice made with the UK/EN switch is remembered in localStorage.
 * The same language goes to the backend in the Accept-Language header (see api/client.ts),
 * so Django translates its own error messages with gettext.
 */
void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { uk: { translation: uk }, en: { translation: en } },
    fallbackLng: "uk",
    supportedLngs: ["uk", "en"],
    nonExplicitSupportedLngs: true,
    load: "languageOnly",
    interpolation: { escapeValue: false }, // React already escapes
    detection: { order: ["localStorage"], caches: ["localStorage"] },
  });

function syncDocument(lng: string) {
  document.documentElement.lang = lng;
  document.title = i18n.t("nav.title");
}
i18n.on("languageChanged", syncDocument);
syncDocument(i18n.resolvedLanguage ?? "uk");

export const currentLanguage = () => (i18n.resolvedLanguage ?? "uk") as "uk" | "en";

export default i18n;
