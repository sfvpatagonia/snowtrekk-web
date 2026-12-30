import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import useText from "./guideText";
import { ExternalLink, Head } from "./GuideSections";

// A route of several days with its own map (guiaDestino.json, type "itinerary").

// each day starts where the one before ended: that point goes once
const routeOf = (days) => days.flatMap((day, i) => (i ? day.path.slice(1) : day.path));

function mapsUrl(points) {
  const at = points.map(({ at: [lng, lat] }) => `${lat},${lng}`);
  const params = new URLSearchParams({ api: "1", travelmode: "driving", origin: at[0], destination: at.at(-1) });
  if (at.length > 2) params.set("waypoints", at.slice(1, -1).join("|"));
  return `https://www.google.com/maps/dir/?${params}`;
}

function RouteMap({ block, option }) {
  const { t } = useTranslation();
  const dark = useSelector((state) => state.theme.darkMode);
  const { map, points } = block;
  const route = routeOf(option.days);
  const drawn = new Set([...route, ...(option.extraPoints ?? [])]);
  const badges = new Map(option.days.map((day, i) => [day.badge, i + 1]));
  const legs = [...new Set(option.days.flatMap((day) => day.path.slice(1).map((to, i) => `${day.path[i]}-${to}`)))];
  return (
    <div
      className="st-map"
      role="img"
      aria-label={t("itinerary.mapAlt", { stops: route.map((id) => points[id].name).join(", ") })}
      style={{ aspectRatio: `${map.width} / ${map.height}` }}
    >
      <img src={dark ? map.dark : map.light} alt="" width={map.width} height={map.height} loading="lazy" />
      <svg viewBox={`0 0 ${map.width} ${map.height}`} aria-hidden="true">
        {["st-casing", "st-road"].map((line) => legs.map((leg) => <path key={line + leg} className={line} d={map.legs[leg]} />))}
      </svg>
      <ul aria-hidden="true">
        {Object.entries(points)
          .filter(([id]) => drawn.has(id))
          .map(([id, point]) => {
            const [x, y] = map.xy[id];
            const day = badges.get(id);
            return (
              <li
                key={id}
                className={`st-${point.kind} st-side-${point.side}${day ? " st-day" : ""}`}
                style={{ left: `${(x / map.width) * 100}%`, top: `${(y / map.height) * 100}%` }}
              >
                <i>{day}</i>
                <span>{point.name}</span>
              </li>
            );
          })}
      </ul>
    </div>
  );
}

// "Stay: A or B (note)", with each place as a link.
function Sleep({ places }) {
  const { t, i18n } = useTranslation();
  const text = useText();
  const [before, after] = t("itinerary.sleep", { places: "\n" }).split("\n");
  const parts = new Intl.ListFormat(i18n.resolvedLanguage, { type: "disjunction" }).formatToParts(places.map((_, i) => String(i)));
  return (
    <p className="st-sleep">
      {before}
      {parts.map((part, i) => {
        if (part.type !== "element") return part.value;
        const place = places[part.value];
        return (
          <span key={i}>
            <ExternalLink href={place.url}>{place.name}</ExternalLink>
            {place.note && <span lang={text.lang(place.note)}> ({text(place.note)})</span>}
          </span>
        );
      })}
      {after}
    </p>
  );
}

export default function Itinerary({ block }) {
  const { t } = useTranslation();
  const text = useText();
  const [chosen, setChosen] = useState(block.options[0].id);
  const option = block.options.find((o) => o.id === chosen) ?? block.options[0];
  const time = (minutes) => {
    const h = Math.floor(minutes / 60);
    const mm = minutes % 60;
    return mm ? t("itinerary.time", { h, mm: String(mm).padStart(2, "0") }) : t("itinerary.timeHours", { h });
  };
  return (
    <div className="st-wine">
      <section id={block.id} className="st-w st-sec st-guide st-itin" aria-labelledby={`${block.id}-title`}>
        <Head id={block.id} title={text(block.title)} titleLang={text.lang(block.title)} sub={text(block.subtitle)} subLang={text.lang(block.subtitle)} />
        {block.options.length > 1 && (
          <div className="st-versions" role="group" aria-label={t("itinerary.versions")}>
            {block.options.map((o) => (
              <button key={o.id} type="button" aria-pressed={o.id === option.id} lang={text.lang(o.label)} onClick={() => setChosen(o.id)}>
                {text(o.label)}
              </button>
            ))}
          </div>
        )}
        {option.summary && <p className="st-summary" lang={text.lang(option.summary)}>{text(option.summary)}</p>}
        <div className="st-itin-cols">
          <div className="st-itin-map">
            <RouteMap block={block} option={option} />
            <p className="st-credit">
              <ExternalLink href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</ExternalLink> · Overture Maps · USGS · NOAA
            </p>
            <p className="st-openmaps">
              <ExternalLink href={mapsUrl(routeOf(option.days).map((id) => block.points[id]))}>{t("itinerary.openMaps")}</ExternalLink>
            </p>
          </div>
          <ol className="st-days">
            {option.days.map((day, i) => (
              <li key={`${option.id}-${i}`}>
                <span className="st-num" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3>
                    <span className="sr-only">{t("itinerary.day", { n: i + 1 })}: </span>
                    <span lang={text.lang(day.title)}>{text(day.title)}</span>
                  </h3>
                  <p className="st-drive">{t("itinerary.drive", { km: day.km, time: time(day.minutes) })}</p>
                  <ul>
                    {day.stops.map((id) => {
                      const place = block.places[id];
                      return (
                        <li key={id}>
                          <ExternalLink href={place.url}>
                            <b>{place.name}</b>
                            <span className="st-what-line" lang={text.lang(place.text)}>{text(place.text)}</span>
                            <small lang={text.lang(place.open)}>{text(place.open)}</small>
                          </ExternalLink>
                        </li>
                      );
                    })}
                  </ul>
                  {day.sleep?.length > 0 && <Sleep places={day.sleep.map((id) => block.lodging[id])} />}
                </div>
              </li>
            ))}
          </ol>
        </div>
        {block.notes?.length > 0 && (
          <ul className="st-itin-notes">
            {block.notes.map((note) => (
              <li key={note.en} lang={text.lang(note)}>{text(note)}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
