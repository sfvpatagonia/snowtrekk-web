import { useTranslation } from "react-i18next";

// Lodging, evening and wine route of a destination; the data comes from guiaDestino.json.

function ExternalLink({ href, children }) {
  const { t } = useTranslation();
  const site = new URL(href).hostname.replace(/^www\./, "");
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only">, {t("destination.opensAt", { site })}</span>
    </a>
  );
}

const useText = () => {
  const { i18n } = useTranslation();
  return (value) => value[i18n.resolvedLanguage] ?? value.en;
};

function Head({ id, title, sub }) {
  return (
    <>
      <h2 id={`${id}-title`} className="st-t st-h2">{title}</h2>
      <p className="st-sub">{sub}</p>
    </>
  );
}

// Destinations without a guide keep their single button, untouched.
export function HeadActions({ hasStay, children }) {
  const { t } = useTranslation();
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
  return (
    <section id="dormir" className="st-w st-sec st-guide" aria-labelledby="dormir-title">
      <Head id="dormir" title={t("destination.stayTitle")} sub={t("destination.staySub", { name })} />
      <ul className="st-places">
        {stay.items.map((item) => (
          <li key={item.id}>
            <ExternalLink href={item.url}>
              <b>{text(item.name)}</b> <span>{text(item.offers)}</span> <span className="st-strong">{text(item.capacity)}</span>
            </ExternalLink>
          </li>
        ))}
      </ul>
      <p className="st-note">
        {t("destination.stayNote")} <ExternalLink href={stay.bookingSite}>laslenas.com</ExternalLink>
      </p>
    </section>
  );
}

export function Evening({ name, evening }) {
  const { t } = useTranslation();
  const text = useText();
  return (
    <section id="noche" className="st-w st-sec st-guide" aria-labelledby="noche-title">
      <Head id="noche" title={t("destination.eveningTitle")} sub={t("destination.eveningSub", { name })} />
      <div className="st-evening">
        <img src={evening.photo} alt={t("destination.eveningPhoto", { name })} loading="lazy" />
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

export function WineRoute({ name, wineRoute }) {
  const { t } = useTranslation();
  const text = useText();
  return (
    <div className="st-wine">
      <section id="vino" className="st-w st-sec st-guide" aria-labelledby="vino-title">
        <Head id="vino" title={t("destination.wineTitle")} sub={t("destination.wineSub")} />
        <ul className="st-zones">
          {wineRoute.zones.map((zone) => (
            <li key={zone.id}>
              <h3>
                {zone.name} <span>{text(zone.driveTime)}</span>
              </h3>
              <ul>
                {zone.wineries.map((winery) => (
                  <li key={winery.name}>
                    <ExternalLink href={winery.url}>
                      <b>{winery.name}</b> <span>{text(winery.offers)}</span>
                    </ExternalLink>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <p className="st-note">{t("destination.wineNote", { name })}</p>
      </section>
    </div>
  );
}
