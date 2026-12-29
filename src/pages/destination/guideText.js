import { useTranslation } from "react-i18next";

// Picks the visitor's language from a { es, en } value of the data.
export default function useText() {
  const { i18n } = useTranslation();
  return (value) => value?.[i18n.resolvedLanguage] ?? value?.en;
}
