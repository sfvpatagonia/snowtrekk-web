import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

// Description cut to three lines; the button only shows when text is hidden.
export default function About({ name, description, lang }) {
  const { t } = useTranslation();
  const textRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = textRef.current;
    if (expanded || !el) return;
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [expanded, description]);

  return (
    <>
      {name && <h2 className="st-t st-h2">{t("destination.about", { name })}</h2>}
      <p ref={textRef} className={expanded ? "st-story" : "st-story st-clamp"} lang={lang}>
        {description}
      </p>
      {overflows && (
        <button type="button" className="st-more-link" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {t(expanded ? "destination.readLess" : "destination.readMore")}
        </button>
      )}
    </>
  );
}
