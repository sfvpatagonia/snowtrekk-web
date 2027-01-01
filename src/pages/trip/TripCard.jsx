import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { stayUrl } from "@/utils/stayUrl";
import { isCurrent, MAX_NIGHTS, MIN_NIGHTS } from "@/utils/tripRoute";
import { ExternalLink } from "../destination/GuideSections";
import useText from "../destination/guideText";
import { STAY22_AID } from "../destination/useStayPlace";

const SEE = { train: "trip.seeTrain", bus: "trip.seeBus", plane: "trip.seePlane" };

// One stop of the itinerary. `way` is the route from the stop before; the first one has none.
export default function TripCard({ id, index, city, nights, way, how, when, today, fixed, names, sentence, onNights, onRemove }) {
  const { t, i18n } = useTranslation();
  const text = useText();
  const name = names(id);
  const { stay } = city;
  const season = city[when];
  const steps = way?.steps ?? [];
  const notices = [...city.notices, ...steps.flatMap((s) => s.notices)].filter((n) => isCurrent(n, today));
  const count = t("trip.nights", { count: nights });

  return (
    <li id={`trip-c-${id}`}>
      <span className="st-num" aria-hidden="true">{index + 1}</span>
      <div>
        <h3>{name}</h3>
        <p className="st-drive">{way ? how(way) : t("trip.startsHere")}</p>
        {steps.filter((s) => s.note).map((s, i) => <p key={i} className="st-small">{sentence(text(s.note))}</p>)}

        <div className="st-ho">
          {stay ? (
            <>
              {t("trip.stay")}
              <b><ExternalLink href={stay.url}>{stay.name}</ExternalLink></b>
              <span>{sentence(text(stay.text))} {sentence(text(stay.area))}</span>
            </>
          ) : (
            <b><Link to={`/destination/${city.destinationId}`}>{t("trip.stayGuide", { city: name })}</Link></b>
          )}
        </div>

        {fixed ? (
          <p className="st-small"><b>{count}</b></p>
        ) : (
          <div className="st-nights">
            <button type="button" aria-label={t("trip.lessNights", { city: name })} aria-disabled={nights <= MIN_NIGHTS} onClick={() => onNights(-1)}>−</button>
            <span aria-live="polite">{count}</span>
            <button type="button" aria-label={t("trip.moreNights", { city: name })} aria-disabled={nights >= MAX_NIGHTS} onClick={() => onNights(1)}>+</button>
            <button type="button" className="st-take" aria-label={t("trip.remove", { city: name })} onClick={onRemove}>{t("trip.take")}</button>
          </div>
        )}
        {notices.map((notice, i) => <p key={i} className="st-tip">{text(notice.text)}</p>)}

        <details>
          <summary>{t("trip.todo", { city: name })}</summary>
          <div>
            {city.todo.map((item) => {
              const content = (
                <>
                  <b>{text(item.title)}</b>
                  <span>{text(item.text)}</span>
                </>
              );
              return (
                <div key={text(item.title)} className="st-pt">
                  {item.url ? <ExternalLink href={item.url}>{content}</ExternalLink> : content}
                </div>
              );
            })}
            {isCurrent(season, today) && (
              <p className="st-tip">
                <b>{t(when === "winter" ? "trip.winter" : "trip.summer")}</b>
                {text(season.text)}
              </p>
            )}
          </div>
        </details>

        <p className="st-links">
          {steps.map((step, i) => (
            <ExternalLink key={i} href={step.url}>
              {steps.length > 1 ? t("trip.seeTo", { see: t(SEE[step.mode]), city: names(step.to) }) : t(SEE[step.mode])}
            </ExternalLink>
          ))}
          {stay && STAY22_AID && (
            // no noreferrer: the booking partner may tell visits apart by the referrer
            // eslint-disable-next-line react/jsx-no-target-blank
            <a
              href={stayUrl({
                aid: STAY22_AID,
                name: city.name.en,
                place: { lng: city.at[0], lat: city.at[1] },
                language: i18n.resolvedLanguage,
                adults: 2,
              })}
              target="_blank"
              rel="sponsored noopener"
            >
              {t("trip.moreHotels")}
              <span className="sr-only">, {name}, {t("stayForm.newTab")}</span>
            </a>
          )}
        </p>
      </div>
    </li>
  );
}
