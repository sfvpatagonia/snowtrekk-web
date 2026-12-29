import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import { SUPPORTED_LANGUAGES } from "./languages";

export { SUPPORTED_LANGUAGES, LANGUAGE_NAMES } from "./languages";
export const LANGUAGE_STORAGE_KEY = "snowtrekk_lang";

// English is in the main bundle (the fallback); each other language is its own chunk.
const loaders = import.meta.glob(["./locales/*.json", "!./locales/en.json"]);

export async function loadLanguage(lang) {
  const load = loaders[`./locales/${lang}.json`];
  if (load && !i18n.hasResourceBundle(lang, "translation"))
    i18n.addResourceBundle(lang, "translation", (await load()).default);
}

// The saved choice, then the first supported language of the browser, then English.
// Never the country. Storage may be blocked.
function detectLanguage() {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (SUPPORTED_LANGUAGES.includes(stored)) return stored;
  } catch {
    // no storage: the browser's language decides
  }
  return (
    (navigator.languages ?? [navigator.language])
      .map((tag) => tag?.split("-")[0].toLowerCase())
      .find((lang) => SUPPORTED_LANGUAGES.includes(lang)) ?? "en"
  );
}

// loads first and then switches, so no raw key and no other language shows meanwhile
async function show(lang) {
  await loadLanguage(lang);
  await i18n.changeLanguage(lang);
}

i18n.on("languageChanged", (lang) => {
  document.documentElement.lang = lang;
});

// main.jsx renders after this; if the chunk cannot be fetched the site comes up in English
export const i18nReady = i18n
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en } },
    partialBundledLanguages: true,
    lng: "en",
    fallbackLng: "en",
    interpolation: { escapeValue: false },
  })
  .then(() => show(detectLanguage()))
  .catch(console.error);

export async function setLanguage(lang) {
  if (!SUPPORTED_LANGUAGES.includes(lang)) return;
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // the choice lasts while the page is open
  }
  await show(lang).catch(console.error);
}

// For messages kept in state: ours are keys, the ones from the server are shown as they come.
export const translate = (message) => (message && i18n.exists(message) ? i18n.t(message) : message);

export default i18n;
