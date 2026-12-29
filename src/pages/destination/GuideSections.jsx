import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { withSource } from "./guideData";
import useText from "./guideText";
import { staysLine } from "./groupBusinesses";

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

export function Head({ id, title, sub, titleLang, subLang }) {
  return (
    <>
      <h2 id={`${id}-title`} className="st-t st-h2" lang={titleLang}>{title}</h2>
      {sub && <p className="st-sub" lang={subLang}>{sub}</p>}
    </>
  );
}

// The button of a place: its booking page, or an email or WhatsApp message already written.
// Nothing is sent from here; the visitor sends it.
function Book({ booking, place, resort, own, campaign }) {
  const { t } = useTranslation();
  if (booking.type === "site")
    return (
      <a className="st-ask" href={withSource(booking.url, campaign)} target="_blank" rel="noopener noreferrer" aria-label={t("destination.bookAt", { place })}>
        {t("destination.book")}
      </a>
    );
  const body = [
    t("destination.mailHello", { place }),
    t("destination.mailArrival"),
    t("destination.mailDeparture"),
    t("destination.mailGuests"),
    "",
    t("destination.mailSource"),
  ].join("\r\n");
  if (booking.type === "whatsapp")
    return (
      <a className="st-ask" href={`https://wa.me/${booking.phone}?text=${encodeURIComponent(body)}`} target="_blank" rel="noopener noreferrer" aria-label={t("destination.whatsappAt", { place })}>
        WhatsApp
      </a>
    );
  const subject = t("destination.mailSubject", { place });
  return (
    <a
      className="st-ask"
      href={`mailto:${booking.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
      aria-label={t("destination.askAt", { place, name: booking.with ?? (own ? place : resort) })}
    >
      {t("destination.ask")}
    </a>
  );
}

// Emails and phone numbers written inside a note become links.
const CONTACT = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+|\+\d[\d -]{6,}\d)/;
const linked = (note) =>
  note.split(CONTACT).map((part, index) =>
    index % 2 ? (
      <a key={part} href={part.includes("@") ? `mailto:${part}` : `tel:${part.replace(/[^+\d]/g, "")}`}>
        {part}
      </a>
    ) : (
      part
    ),
  );

// "Country, what there is to sleep in and do". With buttons of its own in the head,
// the count is the way to the businesses.
export function HeadMeta({ country, stayCount, count, actions }) {
  const { t } = useTranslation();
  let line = stayCount ? staysLine(t, stayCount, count) : count > 0 && t("destination.mountainBusinesses", { count });
  if (!country && !line) return null;
  const linked = !stayCount && actions.length > 0 && Boolean(line);
  if (linked) line = <a href="#providers">{line}</a>;
  // one string when there is no link: split text nodes render a pixel differently
  return <p className="st-meta">{linked ? [country && `${country}, `, line] : [country, line].filter(Boolean).join(", ")}</p>;
}

// Buttons from the data replace the usual ones (`children` plus "choose where to sleep").
export function HeadActions({ actions, hasStay, children }) {
  const { t } = useTranslation();
  const text = useText();
  if (actions.length)
    return (
      <div className="st-actions st-own">
        {actions.map((action, index) => (
          <a key={action.to} className={index ? "st-btn st-btn-o" : "st-btn"} href={`#${action.to}`} lang={text.lang(action.label)}>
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
      <Head id="dormir" title={t("destination.stayTitle")} sub={text(stay.subtitle)} subLang={text.lang(stay.subtitle)} />
      {stay.groups.map((group) => (
        <Fragment key={group.id}>
          {group.title && <h3 className="st-group" lang={text.lang(group.title)}>{text(group.title)}</h3>}
          {group.title && group.note && <p className="st-note st-group-note" lang={text.lang(group.note)}>{linked(text(group.note))}</p>}
          <ul className="st-places st-stay">
            {group.items.map((item) => (
              <li key={item.id}>
                <ExternalLink href={item.url}>
                  <b lang={text.lang(item.name)}>{text(item.name)}</b> <span lang={text.lang(item.offers)}>{text(item.offers)}</span>{" "}
                  {item.capacity && <span className="st-strong" lang={text.lang(item.capacity)}>{text(item.capacity)}</span>}
                </ExternalLink>
                {(item.booking ?? group.booking) && (
                  <Book
                    booking={{ type: "email", ...(item.booking ?? group.booking) }}
                    place={text(item.name)}
                    resort={name}
                    own={Boolean(item.booking)}
                    campaign={stay.campaign}
                  />
                )}
              </li>
            ))}
          </ul>
        </Fragment>
      ))}
      {booking && (
        <p className="st-note">
          <span lang={text.lang(stay.note)}>{text(stay.note)}</span> <a href={`mailto:${booking.email}`}>{booking.email}</a> {t("destination.or")}{" "}
          <a href={`tel:${booking.phone.replace(/[^+\d]/g, "")}`}>{booking.phone}</a>
        </p>
      )}
      {!booking && stay.note && <p className="st-note" lang={text.lang(stay.note)}>{text(stay.note)}</p>}
    </section>
  );
}

export function Evening({ name, evening }) {
  const { t } = useTranslation();
  const text = useText();
  return (
    <section id="noche" className="st-w st-sec st-guide" aria-labelledby="noche-title">
      <Head id="noche" title={t("destination.eveningTitle")} sub={text(evening.subtitle)} subLang={text.lang(evening.subtitle)} />
      <div className={evening.photo ? "st-evening" : "st-evening st-nophoto"}>
        {evening.photo && <img src={evening.photo} alt={t("destination.eveningPhoto", { name })} loading="lazy" />}
        <ul className="st-places">
          {evening.items.map((item) => (
            <li key={item.id}>
              <ExternalLink href={item.url}>
                <b lang={text.lang(item.title)}>{text(item.title)}</b> <span lang={text.lang(item.offers)}>{text(item.offers)}</span> <span className="st-strong">{item.place}</span>
              </ExternalLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
