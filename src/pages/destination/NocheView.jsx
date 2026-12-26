import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import About from "./About";
import NocheCards from "./NocheCards";
import { groupBusinesses } from "./groupBusinesses";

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
}) {
  const { t } = useTranslation();
  const count = allBusinesses.length;
  const longName = (name?.length ?? 0) > 14;
  const showFilter = filterActive || groupBusinesses(allBusinesses).length > 6;
  const meta = [country, count > 0 && t("destination.mountainBusinesses", { count })].filter(Boolean).join(", ");

  return (
    <>
      {cover && (
        <div className="st-top">
          <img className={cover.url.includes(SKIER_PHOTO) ? "st-skier" : undefined} src={cover.url} alt={name} />
        </div>
      )}
      <div className={`st-w st-head${longName ? " st-long" : ""}`} style={{ "--len": name?.length }}>
        <div>
          <h1 className="st-t">{name}</h1>
          {meta && <p className="st-meta">{meta}</p>}
        </div>
        {count > 0 && (
          <a className="st-btn" href="#providers">
            {t("destination.choose")}
          </a>
        )}
      </div>

      <section id="providers" ref={sectionRef} className="st-w st-sec st-what">
        <h2 className="st-t st-h2">{t("destination.whatToDo", { name })}</h2>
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
              <NocheCards businesses={businesses} storeActivities={storeActivities} />
            )}
          </>
        )}
      </section>

      {serviceSections}

      {(gallery.length > 0 || description) && (
        <section className="st-w st-outro">
          {gallery.length > 0 && (
            <div className="st-gal">
              {gallery.map((img, index) => (
                <img key={img.url} src={img.url} alt={`${name} ${index + 2}`} loading="lazy" />
              ))}
            </div>
          )}
          {description && <About key={description} name={name} description={description} />}
        </section>
      )}
    </>
  );
}
