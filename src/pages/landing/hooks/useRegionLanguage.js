import { useEffect } from "react";
import i18n, { LANGUAGE_STORAGE_KEY } from "@/i18n";

const SPANISH = ["AR", "CL", "CO", "PE", "UY", "BO", "PY", "EC", "VE", "GY", "SR"];
const ENGLISH = ["US", "CA", "MX"];

const hasChosen = () => {
  try {
    return Boolean(localStorage.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return false;
  }
};

// The old landing chose its language by region; keep that for visitors who never
// picked one. Other regions keep the browser's language. Nothing is persisted.
export default function useRegionLanguage() {
  useEffect(() => {
    if (hasChosen()) return;
    fetch("https://ipapi.co/json/")
      .then((res) => res.json())
      .then(({ country_code }) => {
        const lang = SPANISH.includes(country_code) ? "es" : ENGLISH.includes(country_code) ? "en" : null;
        if (lang && !hasChosen()) i18n.changeLanguage(lang);
      })
      .catch(() => {});
  }, []);
}
