import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { changeNights, newTrip, readSaved, readShare, route, shareParam } from "@/utils/tripRoute";
import useText from "../destination/guideText";
import { STAY22_AID } from "../destination/useStayPlace";
import data from "../../trips/europe.json";
import TripCard from "./TripCard";
import TripMap from "./TripMap";
import "../destination/destination.css";
import "./trip.css";

const STORAGE_KEY = "st_trip";
const SHARE_BASE = "https://snowtrekk.com/viaje?v=";
const { cities, map } = data;
const MODES = ["train", "bus", "plane"];
const MODE_KEYS = { train: "trip.train", bus: "trip.bus", plane: "trip.plane" };

function loadSaved() {
  try {
    return readSaved(localStorage.getItem(STORAGE_KEY), cities);
  } catch {
    return newTrip();
  }
}

// a shared address shows its trip, already fixed, without touching the saved one
function firstView() {
  const saved = loadSaved();
  const stops = readShare(new URLSearchParams(window.location.search).get("v"), cities);
  return stops.length ? { shared: true, trip: { when: saved.when, stops, fixed: true } } : { shared: false, trip: saved };
}

const capital = (value) => value.charAt(0).toUpperCase() + value.slice(1);
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// how far down the screen is covered by what stays on top
function coveredTop(mapElement) {
  if (window.matchMedia("(max-width:800px)").matches && getComputedStyle(mapElement).position === "sticky")
    return mapElement.getBoundingClientRect().bottom;
  const header = document.querySelector(".st-dest > header");
  return header && getComputedStyle(header).position === "sticky" ? header.getBoundingClientRect().bottom : 0;
}

export default function TripPlanner() {
  const { t, i18n } = useTranslation();
  const text = useText();
  const darkMode = useSelector((state) => state.theme.darkMode);
  const [, setSearch] = useSearchParams();
  const [{ trip, shared }, setView] = useState(firstView);
  const question = useRef(null);
  const mapElement = useRef(null);
  const moveFocus = useRef(false);
  const language = i18n.resolvedLanguage;
  // the day of the visit, in the visitor's own calendar
  const today = new Date().toLocaleDateString("en-CA");

  useEffect(() => window.scrollTo(0, 0), []);

  useEffect(() => {
    const meta = document.querySelector('meta[name="description"]');
    const before = [document.title, meta?.content];
    document.title = `${t("trip.title")} | Snowtrekk`;
    if (meta) meta.content = t("trip.intro");
    return () => {
      document.title = before[0];
      if (meta) meta.content = before[1];
    };
  }, [t, language]);

  useEffect(() => {
    if (shared) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
    } catch {
      // blocked storage: the trip lasts while the page is open
    }
  }, [trip, shared]);

  // after a choice in the list, the next question takes the focus
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    const heading = question.current;
    const { top } = heading.getBoundingClientRect();
    heading.focus({ preventScroll: true });
    if (top < coveredTop(mapElement.current) || top > window.innerHeight - 60) heading.scrollIntoView();
  }, [trip]);

  const update = (change) => setView((view) => ({ ...view, trip: { ...view.trip, ...change } }));
  const decide = (change) => {
    moveFocus.current = true;
    update(change);
  };
  const leaveShared = (next) => {
    moveFocus.current = true;
    setView({ shared: false, trip: next });
    setSearch({}, { replace: true });
  };

  const { when, stops, fixed } = trip;
  const names = (id) => text(cities[id].name);
  const list = (items) => new Intl.ListFormat(language, { type: "conjunction" }).format(items);
  const dot = language === "ja" ? "。" : ".";
  const sentence = (value) => (/[.。]$/.test(value) ? value : value + dot);
  const time = (minutes) => {
    const h = Math.floor(minutes / 60);
    const mm = minutes % 60;
    return mm ? t("itinerary.time", { h, mm: String(mm).padStart(2, "0") }) : t("itinerary.timeHours", { h });
  };
  const how = (way) => {
    const base = t("trip.by", { time: time(way.minutes), modes: list([...new Set(way.steps.map((s) => t(MODE_KEYS[s.mode])))]) });
    const through = way.via.length ? (language === "ja" ? "、" : ", ") + t("trip.via", { cities: list(way.via.map(names)) }) : "";
    return base + through;
  };

  const last = stops.at(-1)?.c;
  const routes = stops.slice(1).map((stop, i) => route(data, stops[i].c, stop.c));
  const free = fixed ? [] : Object.keys(cities).filter((id) => !stops.some((s) => s.c === id));
  const options = free.map((id) => ({ id, way: last && route(data, last, id) }));
  if (last) options.sort((a, b) => a.way.weight - b.way.weight);

  const totals = list([
    t("trip.cities", { count: stops.length }),
    t("trip.nights", { count: stops.reduce((sum, s) => sum + s.n, 0) }),
    ...(routes.length ? [t("trip.travel", { time: time(routes.reduce((sum, r) => sum + r.minutes, 0)) })] : []),
  ]);
  const message = [
    t("trip.shareHead", { summary: totals }),
    ...stops.map(({ c, n }, i) => {
      const way = i ? ` (${how(routes[i - 1])})` : "";
      const hotel = cities[c].stay ? `. ${t("trip.shareHotel", { name: cities[c].stay.name })}` : "";
      return `${i + 1}. ${names(c)}, ${t("trip.nights", { count: n })}${way}${hotel}`;
    }),
    SHARE_BASE + shareParam(stops),
  ].join("\n");

  const add = (id) => [...stops, { c: id, n: cities[id].nights }];
  const remove = (index) => decide({ stops: stops.filter((_, i) => i !== index) });
  const tap = (id) => {
    if (stops.some((s) => s.c === id))
      return document.getElementById(`trip-c-${id}`)?.scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
    if (!fixed) update({ stops: add(id) });
  };

  // a control reached with the keyboard never stays under the map or the header
  const uncover = (event) => {
    const covered = coveredTop(mapElement.current);
    const { top } = event.target.getBoundingClientRect();
    if (top < covered) window.scrollBy(0, top - covered - 8);
  };

  const fix = stops.length > 1 && (
    <button type="button" className="st-primary" onClick={() => decide({ fixed: true })}>{t("trip.fix")}</button>
  );

  return (
    <div className="st-dest st-trip" data-tema={darkMode ? "noche" : "nieve"}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap"
      />
      <Header />
      <main>
        <div className="st-w st-trip-head">
          <h1 className="st-t">{t("trip.title")}</h1>
          <p>{t("trip.intro")}</p>
          {!fixed && (
            <div className="st-versions" role="group" aria-label={t("trip.when")}>
              {[["winter", "trip.winter"], ["summer", "trip.summer"]].map(([value, key]) => (
                <button key={value} type="button" aria-pressed={when === value} onClick={() => update({ when: value })}>
                  {t(key)}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="st-w st-itin-cols">
          <div className="st-plan" onFocus={uncover}>
            {fixed ? (
              <>
                <h2 ref={question} tabIndex={-1} className="st-question">{t("trip.fixed")}</h2>
                <p className="st-help">
                  {sentence(totals)}{language === "ja" ? "" : " "}{t("trip.flyBack", { city: text(cities[last].airport) })}
                </p>
                <div className="st-pie">
                  <a className="st-primary" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
                    {t("trip.whatsapp")}
                  </a>
                  <button type="button" onClick={() => leaveShared({ ...trip, fixed: false })}>{t("trip.change")}</button>
                  <button type="button" onClick={() => leaveShared(shared ? loadSaved() : newTrip(when))}>{t("trip.another")}</button>
                </div>
              </>
            ) : (
              <>
                <h2 ref={question} tabIndex={-1} className="st-question">
                  {last ? t("trip.next", { city: names(last) }) : t("trip.start")}
                </h2>
                <p className="st-help">{!last ? t("trip.startHelp") : options.length ? t("trip.nextHelp") : t("trip.allDone")}</p>
                <div key={last} className="st-ops">
                  {options.map(({ id, way }) => (
                    <button key={id} type="button" onClick={() => decide({ stops: add(id) })}>
                      <b>{names(id)}</b>
                      {way ? how(way) : text(cities[id].why)}
                    </button>
                  ))}
                </div>
                {last && (
                  <div className="st-pie">
                    {fix}
                    <button type="button" onClick={() => remove(stops.length - 1)}>{t("trip.remove", { city: names(last) })}</button>
                    {stops.length > 1 && <button type="button" onClick={() => decide({ stops: [] })}>{t("trip.restart")}</button>}
                  </div>
                )}
              </>
            )}

            {last && (
              <>
                <h2 className="st-yours">{t("trip.yours")}</h2>
                {!fixed && <p className="st-help">{sentence(totals)}</p>}
                <ol className="st-days">
                  {stops.map(({ c, n }, i) => (
                    <TripCard
                      key={c}
                      id={c}
                      index={i}
                      city={cities[c]}
                      nights={n}
                      way={routes[i - 1]}
                      how={how}
                      when={when}
                      today={today}
                      fixed={fixed}
                      names={names}
                      sentence={sentence}
                      onNights={(delta) => update({ stops: stops.map((s) => (s.c === c ? { c, n: changeNights(s.n, delta) } : s)) })}
                      onRemove={() => remove(i)}
                    />
                  ))}
                </ol>
                {!fixed && fix && <div className="st-pie">{fix}</div>}
                <p className="st-small">{t("trip.note")}</p>
                {STAY22_AID && stops.some((s) => cities[s.c].stay) && <p className="st-small">{t("stayForm.notice")}</p>}
              </>
            )}
          </div>

          <div className="st-itin-map">
            <TripMap
              mapRef={mapElement}
              src={darkMode ? map.dark : map.light}
              alt={last ? t("trip.mapAlt", { stops: stops.map((s) => names(s.c)).join(", ") }) : t("trip.mapEmpty")}
              cities={cities}
              stops={stops}
              open={options.filter((o) => o.way?.steps.length === 1).map((o) => o.way.steps[0])}
              routes={routes}
              names={names}
              onTap={tap}
            />
            <p className="st-legend">
              {MODES.map((mode) => <span key={mode} className={`st-${mode}`}>{capital(t(MODE_KEYS[mode]))}</span>)}
            </p>
            <p className="st-credit">
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> · Overture Maps · USGS · NOAA · Natural Earth
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
