import { useTranslation } from "react-i18next";
import { flightSearchUrl } from "@/utils/flightSearchUrl";
import { Head } from "./GuideSections";
import useText from "./guideText";

export default function Flights({ name, airports }) {
  const { t, i18n } = useTranslation();
  const text = useText();
  return (
    <section id="vuelos" className="st-w st-sec st-flights" aria-labelledby="vuelos-title">
      <Head id="vuelos" title={t("flights.title")} sub={t("flights.subtitle", { place: name })} />
      <ul>
        {airports.map(({ code, names }) => (
          <li key={code}>
            <a
              href={flightSearchUrl({ airport: code, language: i18n.resolvedLanguage })}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("flights.searchLabel", { airport: `${text(names)} (${code})` })}
            >
              <span className="st-t st-iata">{code}</span>
              <b>{text(names)}</b>
              <span className="st-go">{t("flights.search")} ↗</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="st-note">{t("flights.note")}</p>
    </section>
  );
}
