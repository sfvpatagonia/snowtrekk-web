import { useTranslation } from "react-i18next";
import { withSource } from "./guideData";
import useText from "./guideText";

// Head buttons, lodging and evening of a destination; the data comes from guiaDestino.json.

export function ExternalLink({ href, children }) {
  const { t } = useTranslation();
  const site = new URL(href).hostname.replace(/^www\./, "");
  return (
    <a href={withSource(href)} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only">, {t("destination.opensAt", { site })}</span>
    </a>
  );
}

export function Head({ id, title, sub }) {
  return (
    <>
      <h2 id={`${id}-title`} className="st-t st-h2">{title}</h2>
      {sub && <p className="st-sub">{sub}</p>}
    </>
  );
}

// Opens an email to the resort, already written; the visitor sends it. Snowtrekk receives nothing.
function AskToBook({ name, place, email }) {
  const { t } = useTranslation();
  const body = [
    t("destination.mailHello", { place }),
    t("destination.mailArrival"),
    t("destination.mailDeparture"),
    t("destination.mailGuests"),
    "",
    t("destination.mailSource"),
  ].join("\r\n");
  const subject = t("destination.mailSubject", { place });
  return (
    <a
      className="st-ask"
      href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
      aria-label={t("destination.askAt", { place, name })}
    >
      {t("destination.ask")}
    </a>
  );
}

// Buttons from the data replace the usual ones (`children` plus "choose where to sleep").
export function HeadActions({ actions, hasStay, children }) {
  const { t } = useTranslation();
  const text = useText();
  if (actions.length)
    return (
      <div className="st-actions st-own">
        {actions.map((action, index) => (
          <a key={action.to} className={index ? "st-btn st-btn-o" : "st-btn"} href={`#${action.to}`}>
            {text(action.label)}
          </a>
        ))}
      </div>
    );
  if (!hasStay) return children;
  return (
    <div className="st-actions">
      {children}
      <a className="st-btn st-btn-o" href="#dormir">
        {t("destination.chooseStay")}
      </a>
    </div>
  );
}

export function Stay({ name, stay }) {
  const { t } = useTranslation();
  const text = useText();
  const { booking } = stay;
  return (
    <section id="dormir" className="st-w st-sec st-guide" aria-labelledby="dormir-title">
      <Head id="dormir" title={t("destination.stayTitle")} sub={text(stay.subtitle)} />
      <ul className="st-places st-stay">
        {stay.items.map((item) => (
          <li key={item.id}>
            <ExternalLink href={item.url}>
              <b>{text(item.name)}</b> <span>{text(item.offers)}</span> <span className="st-strong">{text(item.capacity)}</span>
            </ExternalLink>
            {booking && <AskToBook name={name} place={text(item.name)} email={booking.email} />}
          </li>
        ))}
      </ul>
      {booking && (
        <p className="st-note">
          {text(stay.note)} <a href={`mailto:${booking.email}`}>{booking.email}</a> {t("destination.or")}{" "}
          <a href={`tel:${booking.phone.replace(/[^+\d]/g, "")}`}>{booking.phone}</a>
        </p>
      )}
      {!booking && stay.note && <p className="st-note">{text(stay.note)}</p>}
    </section>
  );
}

export function Evening({ name, evening }) {
  const { t } = useTranslation();
  const text = useText();
  return (
    <section id="noche" className="st-w st-sec st-guide" aria-labelledby="noche-title">
      <Head id="noche" title={t("destination.eveningTitle")} sub={text(evening.subtitle)} />
      <div className={evening.photo ? "st-evening" : "st-evening st-nophoto"}>
        {evening.photo && <img src={evening.photo} alt={t("destination.eveningPhoto", { name })} loading="lazy" />}
        <ul className="st-places">
          {evening.items.map((item) => (
            <li key={item.id}>
              <ExternalLink href={item.url}>
                <b>{text(item.title)}</b> <span>{text(item.offers)}</span> <span className="st-strong">{item.place}</span>
              </ExternalLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
