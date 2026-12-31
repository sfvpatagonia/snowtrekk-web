import { useState } from "react";
import { useTranslation } from "react-i18next";
import { transferRouteUrl } from "@/utils/transferRouteUrl";
import { Head } from "./GuideSections";
import { withSource } from "./guideData";
import useText from "./guideText";

const MODES = [["driving", "car"], ["transit", "transit"]];
const SECTION = "st-w st-sec st-flights st-transfer";

// Verified options only: each row is one link to whoever runs the service. Nothing is sold here.
function Options({ items, campaign, mailto }) {
  const { t } = useTranslation();
  const text = useText();
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          <a
            {...(item.email
              ? { href: mailto(item.email) }
              : {
                  // a file is not a page that counts visits
                  href: new URL(item.url).pathname.endsWith(".pdf") ? item.url : withSource(item.url, campaign),
                  target: "_blank",
                  rel: "noopener noreferrer",
                })}
          >
            <span>
              <b>{text(item.title)}</b>
              <span className="st-desc">{text(item.text)}</span>
            </span>
            <span className="st-go">{text(item.action)} ↗</span>
            {item.url && <span className="sr-only">, {t("destination.opensAt", { site: new URL(item.url).hostname.replace(/^www\./, "") })}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}

// Between each airport and the place, both ways.
export default function Transfers({ name, airports, place, extra }) {
  const { t, i18n } = useTranslation();
  const text = useText();
  const [direction, setDirection] = useState("from");
  // the point is the base town's, so the block speaks of the town
  const where = place.baseTown ?? name;
  const options = (extra?.options ?? []).filter((o) => o.directions.includes(direction) && o.source && o.checkedOn);
  const mailto = (email) => {
    const body = [
      t("transfer.mailHello", { place: where }),
      t("transfer.mailAirport"),
      t("destination.mailArrival"),
      t("destination.mailDeparture"),
      t("destination.mailGuests"),
      "",
      t("destination.mailSource"),
    ].join("\r\n");
    return `mailto:${email}?subject=${encodeURIComponent(t("transfer.mailSubject", { place: where }))}&body=${encodeURIComponent(body)}`;
  };

  return (
    <section id="traslado" className={SECTION} aria-labelledby="traslado-title">
      <Head id="traslado" title={t("transfer.title", { place: where })} />
      <fieldset className="st-dir">
        <legend className="sr-only">{t("transfer.direction")}</legend>
        {[["from", "outbound"], ["to", "return"]].map(([value, key]) => (
          <label key={value}>
            <input type="radio" className="sr-only" name="transfer.direction" value={value} checked={direction === value} onChange={() => setDirection(value)} />
            <span>{t(`transfer.${key}`)}</span>
          </label>
        ))}
      </fieldset>
      <ul>
        {airports.map(({ code, names }) => {
          const airport = `${text(names)} (${code})`;
          const [from, to] = direction === "from" ? [airport, where] : [where, airport];
          return (
            <li key={code} className="st-way">
              <b>{t(`transfer.${direction}`, { airport: text(names), code })}</b>
              {MODES.map(([mode, key]) => (
                <a
                  key={mode}
                  href={transferRouteUrl({ airport: code, lat: place.lat, lng: place.lng, language: i18n.resolvedLanguage, mode, direction })}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t(`transfer.${key}Label`, { from, to })}
                >
                  {t(`transfer.${key}`)} ↗
                </a>
              ))}
            </li>
          );
        })}
      </ul>
      <p className="st-note">{t("transfer.note")}</p>
      {options.length > 0 && (
        <>
          <h3 className="st-t">{t("transfer.optionsTitle")}</h3>
          <Options items={options} campaign={extra.campaign} mailto={mailto} />
          {extra.note && <p className="st-note">{text(extra.note)}</p>}
        </>
      )}
    </section>
  );
}

// Local transport of the season. Past its last day it is not drawn: old information never stays.
export function Moving({ name, moving, campaign }) {
  const { t, i18n } = useTranslation();
  // yyyy-mm-dd of the visitor's own calendar, on the day of the visit
  if (new Date().toLocaleDateString("en-CA") > moving.validUntil) return null;
  const date = new Date(`${moving.checkedOn}T12:00:00`).toLocaleDateString(i18n.resolvedLanguage);
  return (
    <section id="moverse" className={SECTION} aria-labelledby="moverse-title">
      <Head id="moverse" title={t("moving.title", { place: name })} />
      <Options items={moving.items.filter((i) => i.source && i.checkedOn)} campaign={campaign} />
      <p className="st-note">{t("moving.checked", { season: moving.season, date })}</p>
    </section>
  );
}
