import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import About from "./About";
import { HeadActions } from "./GuideSections";
import NocheCards from "./NocheCards";
import MobileCards from "./MobileCards";
import { useMediaQuery } from "@mui/material";
import { groupBusinesses, staysLine } from "./groupBusinesses";

// Focal point overrides so the subject of a cover photo stays visible.
const SKIER_PHOTO = "1749592400573-ski-school-chamonix.jpg";

export default function NocheView({
  name,
  country,
  cover,
  gallery,
  description,
  allBusinesses,
  businesses,
  storeActivities,
  filter,
  filterActive,
  clearFilter,
  serviceSections,
  sectionRef,
  before,
  stayCount,
  after,
  actions,
  caption,
  coverPosition,
}) {
  const { t } = useTranslation();
  const mobile = useMediaQuery("(max-width:720px)", { noSsr: true });
  const Cards = mobile ? MobileCards : NocheCards;
  const isSkier = cover?.url.includes(SKIER_PHOTO);
  const count = allBusinesses.length;
  const longName = (name?.length ?? 0) > 14;
  const showFilter = filterActive || groupBusinesses(allBusinesses).length > 6;
  let businessLine = stayCount
    ? staysLine(t, stayCount, count)
    : count > 0 && t("destination.mountainBusinesses", { count });
  // with buttons of its own in the head, the count is the way to the businesses
  const linked = !stayCount && actions.length > 0 && Boolean(businessLine);
  if (linked) businessLine = <a href="#providers">{businessLine}</a>;
  // one string when there is no link: split text nodes render a pixel differently
  const meta = linked ? [country && `${country}, `, businessLine] : [country, businessLine].filter(Boolean).join(", ");
  const coverStyle = coverPosition ? { objectPosition: coverPosition } : undefined;
  const whatToDo = mobile ? t("destination.whatToDoShort") : t("destination.whatToDo", { name });
  const photos = gallery.map((img, index) => (
    <img key={img.url} src={img.url} alt={`${name} ${index + 2}`} loading="lazy" />
  ));

  const heading = (
    <>
      <h1 className="st-t">{name}</h1>
      {(country || businessLine) && <p className="st-meta">{meta}</p>}
    </>
  );

  return (
    <>
      {mobile ? (
        <>
          <div className="st-w stm-head">
            {heading}
            {actions.length > 0 && <HeadActions actions={actions} />}
          </div>
          {cover && (
            <div className={isSkier ? "stm-photo stm-skier" : "stm-photo"}>
              <img style={coverStyle} src={cover.url} alt={name} />
            </div>
          )}
          {cover && caption && <p className="st-w st-caption">{caption}</p>}
        </>
      ) : (
        <>
          {cover && (
            <div className={caption ? "st-top st-captioned" : "st-top"}>
              <img className={isSkier ? "st-skier" : undefined} style={coverStyle} src={cover.url} alt={name} />
            </div>
          )}
          <div className={`st-w st-head${longName ? " st-long" : ""}${actions.length ? " st-acted" : ""}`} style={{ "--len": name?.length }}>
            <div>{heading}</div>
            <HeadActions actions={actions} hasStay={Boolean(stayCount)}>
              {count > 0 && (
                <a className="st-btn" href="#providers">
                  {t("destination.choose")}
                </a>
              )}
            </HeadActions>
          </div>
          {cover && caption && <p className="st-w st-caption">{caption}</p>}
        </>
      )}

      {before}

      <section id="providers" ref={sectionRef} className={mobile ? "st-w st-sec stm-what" : "st-w st-sec st-what"}>
        <h2 className="st-t st-h2 st-fit" style={{ "--chars": whatToDo.length }}>
          {whatToDo}
        </h2>
        {count === 0 ? (
          <div className="st-empty">
            <p>{t("destination.noBusinesses", { name })}</p>
            <Link to="/stores/register" className="st-btn">
              {t("destination.register")}
            </Link>
          </div>
        ) : (
          <>
            {showFilter && filter}
            {filterActive && businesses.length > 0 && (
              <button type="button" className="st-more-link" onClick={clearFilter}>
                {t("destination.clearFilter")}
              </button>
            )}
            {businesses.length === 0 ? (
              <div className="st-empty">
                <p>{t("destination.noResults")}</p>
                <button type="button" className="st-btn" onClick={clearFilter}>
                  {t("destination.clearFilter")}
                </button>
              </div>
            ) : (
              <Cards businesses={businesses} storeActivities={storeActivities} />
            )}
          </>
        )}
      </section>

      {serviceSections}

      {after}

      {(gallery.length > 0 || description) &&
        (mobile ? (
          <section className="stm-story" aria-labelledby="st-story-title">
            <h2 id="st-story-title" className="st-w st-t st-h2">
              {t("destination.likeThis", { name })}
            </h2>
            {gallery.length > 0 && (
              // focusable so the arrow keys scroll the strip
              <div className="stm-rail" tabIndex={gallery.length > 1 ? 0 : undefined} role="group" aria-labelledby="st-story-title">
                {photos}
              </div>
            )}
            {description && (
              <div className="st-w">
                <About key={description} description={description} />
              </div>
            )}
          </section>
        ) : (
          <section className={`st-w st-outro${gallery.length === 1 ? " st-solo" : ""}`}>
            {gallery.length > 0 && <div className="st-gal">{photos}</div>}
            {description && (
              <div>
                <About key={description} name={name} description={description} />
              </div>
            )}
          </section>
        ))}
    </>
  );
}
