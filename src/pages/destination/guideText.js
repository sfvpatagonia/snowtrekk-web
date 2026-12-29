import { useTranslation } from "react-i18next";

// Picks the visitor's language from a { es, en } value of the data. `text.lang(value)` marks
// the element when what shows is the English fallback and the page is in another language.
export default function useText() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  const text = (value) => value?.[language] ?? value?.en;
  text.lang = (value) => (!value?.[language] && value?.en ? "en" : undefined);
  return text;
}
