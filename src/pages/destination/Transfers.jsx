import { useTranslation } from "react-i18next";
import { transferRouteUrl } from "@/utils/transferRouteUrl";
import { Head } from "./GuideSections";
import { withSource } from "./guideData";
import useText from "./guideText";

// From each airport to the place, and the transfers of a destination that has them. Nothing is sold here.
export default function Transfers({ name, airports, place, extra }) {
  const { t, i18n } = useTranslation();
  const text = useText();
  // the point is the base town's, so the block speaks of the town
  const where = place.baseTown ?? name;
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
    <section id="traslado" className="st-w st-sec st-flights st-transfer" aria-labelledby="traslado-title">
      <Head id="traslado" title={t("transfer.title", { place: where })} sub={t("transfer.subtitle")} />
      <ul>
        {airports.map(({ code, names }) => (
          <li key={code}>
            <a
              href={transferRouteUrl({ airport: code, lat: place.lat, lng: place.lng, language: i18n.resolvedLanguage })}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("transfer.routeLabel", { airport: `${text(names)} (${code})`, place: where })}
            >
              <b>{t("transfer.from", { airport: text(names), code })}</b>
              <span className="st-go">{t("transfer.route")} ↗</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="st-note">{t("transfer.note")}</p>
      {extra && (
        <>
          <h3 className="st-t">{t("transfer.optionsTitle")}</h3>
          <ul>
            {extra.options.map((option) => (
              <li key={option.id}>
                <a
                  {...(option.email
                    ? { href: mailto(option.email) }
                    : { href: withSource(option.url, extra.campaign), target: "_blank", rel: "noopener noreferrer" })}
                >
                  <span>
                    <b>{text(option.title)}</b>
                    <span className="st-desc">{text(option.text)}</span>
                  </span>
                  <span className="st-go">{text(option.action)} ↗</span>
                  {option.url && <span className="sr-only">, {t("destination.opensAt", { site: new URL(option.url).hostname.replace(/^www\./, "") })}</span>}
                </a>
              </li>
            ))}
          </ul>
          <p className="st-note">{text(extra.note)}</p>
        </>
      )}
    </section>
  );
}
