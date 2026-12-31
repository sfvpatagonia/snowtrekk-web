import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { stayUrl } from "@/utils/stayUrl";
import { Head } from "./GuideSections";
import { STAY22_AID } from "./useStayPlace";

// yyyy-mm-dd of the visitor's own calendar
const iso = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const daysAfter = (day, days) => {
  const date = new Date(`${day}T12:00:00`);
  date.setDate(date.getDate() + days);
  return iso(date);
};

// A native date input. At rest it shows the date written in the page's language (the input
// itself follows the browser's); focused or empty, the input is what shows.
function DateField({ id, label, value, min, language, invalid, onChange, inputRef }) {
  const written =
    value &&
    new Intl.DateTimeFormat(language, { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(
      new Date(`${value}T12:00:00`),
    );
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className={written ? "st-date st-written" : "st-date"}>
        <input
          id={id}
          ref={inputRef}
          type="date"
          lang={language}
          value={value}
          min={min}
          aria-invalid={invalid}
          aria-describedby={invalid ? "stay-error" : undefined}
          onChange={(event) => onChange(event.target.value)}
          onClick={(event) => {
            try {
              event.currentTarget.showPicker?.();
            } catch {
              // the browser's own behaviour is enough
            }
          }}
        />
        {written && <span aria-hidden="true">{written}</span>}
      </div>
    </div>
  );
}

export default function StayForm({ name, country, place }) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  const [checkin, setCheckin] = useState("");
  const [checkout, setCheckout] = useState("");
  const [adults, setAdults] = useState(2);
  const arrival = useRef(null);
  const departure = useRef(null);
  const today = iso(new Date());

  const past = checkin !== "" && checkin < today;
  const order = !past && checkout !== "" && checkout <= (checkin || today);
  const error = (past && t("stayForm.errorPast")) || (order && t("stayForm.errorOrder"));

  const chooseArrival = (day) => {
    setCheckin(day);
    if (day >= today && (!checkout || checkout <= day)) setCheckout(daysAfter(day, 7));
  };

  const href = stayUrl({
    aid: STAY22_AID,
    name,
    place,
    country: country || place.country,
    language,
    adults,
    checkin: error ? "" : checkin,
    checkout: error ? "" : checkout,
  });

  return (
    <section id="dormir" className="st-stayform" aria-labelledby="dormir-title">
      <div className="st-w">
        <Head
          id="dormir"
          title={t("destination.stayTitle")}
          sub={[place.baseTown && t("stayForm.base", { town: place.baseTown }), t("stayForm.subtitle", { place: place.baseTown ?? name })]
            .filter(Boolean)
            .join(" ")}
        />
        <div className="st-fields">
          <DateField id="stay-in" label={t("stayForm.arrival")} value={checkin} min={today} language={language} invalid={past} onChange={chooseArrival} inputRef={arrival} />
          <DateField id="stay-out" label={t("stayForm.departure")} value={checkout} min={daysAfter(checkin >= today ? checkin : today, 1)} language={language} invalid={order} onChange={setCheckout} inputRef={departure} />
          <div className="st-people" role="group" aria-labelledby="stay-people">
            <span id="stay-people" className="st-label">{t("stayForm.people")}</span>
            <div>
              <output aria-live="polite">{t("stayForm.adults", { count: adults })}</output>
              <button type="button" aria-label={t("stayForm.less")} disabled={adults <= 1} onClick={() => setAdults(adults - 1)}>−</button>
              <button type="button" aria-label={t("stayForm.more")} disabled={adults >= 10} onClick={() => setAdults(adults + 1)}>+</button>
            </div>
          </div>
          {/* no noreferrer: the booking partner may tell visits apart by the referrer */}
          {/* eslint-disable-next-line react/jsx-no-target-blank */}
          <a
            className="st-btn"
            href={href}
            target="_blank"
            rel="sponsored noopener"
            onClick={(event) => {
              if (!error) return;
              event.preventDefault();
              (past ? arrival : departure).current.focus();
            }}
          >
            {t("stayForm.submit")}
            <span className="sr-only">, {t("stayForm.newTab")}</span>
          </a>
        </div>
        <p id="stay-error" className="st-error" role="alert">{error}</p>
        <p className="st-note">{t("stayForm.notice")}</p>
      </div>
    </section>
  );
}
