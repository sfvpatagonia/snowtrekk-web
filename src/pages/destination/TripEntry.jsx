import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

// The way into the trip planner, on the destinations that are one of its cities.
export default function TripEntry() {
  const { t } = useTranslation();
  return (
    <section id="viaje" className="st-w st-sec" aria-labelledby="viaje-title">
      <h2 id="viaje-title" className="st-t st-h2">{t("trip.entryTitle")}</h2>
      <p className="st-sub">{t("trip.entryText")}</p>
      <p style={{ marginTop: 20 }}>
        <Link to="/viaje" className="st-btn">{t("trip.entryButton")}</Link>
      </p>
    </section>
  );
}
