import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LANGUAGE_NAMES, setLanguage, SUPPORTED_LANGUAGES } from "@/i18n";
import "./languageSelector.css";

// The current code, and the list of languages under it (in the flow inside the mobile menus).
export default function LanguageSelector({ className = "" }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    listRef.current.querySelector("[aria-checked=true]")?.focus();
    const outside = (event) => !rootRef.current.contains(event.target) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current.focus();
  };

  const onKeyDown = (event) => {
    const arrow = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (event.key === "Escape" && open) {
      event.stopPropagation(); // do not close the drawer around it too
      close();
    } else if (event.key === "Tab") {
      setOpen(false);
    } else if (arrow) {
      event.preventDefault();
      if (!open) return setOpen(true);
      const items = [...listRef.current.querySelectorAll("button")];
      const next = items.indexOf(document.activeElement) + arrow;
      items[(next + items.length) % items.length].focus();
    }
  };

  return (
    <div ref={rootRef} className={`lang ${className}`} onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        className="lang-current"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t("nav.language")}: ${LANGUAGE_NAMES[i18n.resolvedLanguage]}`}
        onClick={() => setOpen(!open)}
      >
        {i18n.resolvedLanguage?.toUpperCase()}
        <span aria-hidden="true"> ▾</span>
      </button>
      {open && (
        <ul ref={listRef} className="lang-list" role="menu" aria-label={t("nav.language")}>
          {SUPPORTED_LANGUAGES.map((lang) => (
            <li key={lang} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={lang === i18n.resolvedLanguage}
                lang={lang}
                onClick={() => {
                  setLanguage(lang);
                  close();
                }}
              >
                {LANGUAGE_NAMES[lang]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
