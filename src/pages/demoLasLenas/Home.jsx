import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { DESTINATION } from "./logic";
import useDemo from "./useDemo";

const PHOTO = "https://snowtrek.s3.us-east-2.amazonaws.com/images/1749939251072-las-lenas-home.jpg";
const RESORT = "https://laslenas.com";

const clock = (ms) => new Date(ms).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });

function Out({ href, label, note }) {
  return (
    <li>
      <a href={href} target="_blank" rel="noopener noreferrer">
        <span>{label}</span>
        <small>{note}</small>
      </a>
    </li>
  );
}

export default function Home() {
  const { t } = useTranslation();
  const s = (key) => t(`demoLasLenas.${key}`);
  const [{ slopes }] = useDemo("mountain");

  return (
    <>
      <div className="st-w st-head">
        <div>
          <p className="st-crumb">{s("crumb")}</p>
          <h1 className="st-t">Las Leñas</h1>
        </div>
        <Link className="st-btn" to="/laslenas/registro">{s("register")}</Link>
      </div>
      <img className="st-hero" src={PHOTO} alt={s("photo")} />

      <section className="st-w st-sec lld-two">
        <div>
          <h2 className="st-t st-h2">{s("today")}</h2>
          <p className="st-sub">{s("todayText")}</p>
          <p className="lld-note">
            {s("sample")} <a href={`${RESORT}/estado-pistas/`} target="_blank" rel="noopener noreferrer">laslenas.com</a>.
          </p>
        </div>
        <ul className="lld-list">
          {slopes.map((slope) => {
            const working = slope.work === "working" || slope.work === "winch";
            return (
              <li key={slope.id}>
                <span>{slope.name}</span>
                <span className={`lld-state${working ? " lld-warn" : slope.open ? " lld-ok" : ""}`}>
                  {s(working ? "working" : slope.open ? "open" : "closed")}
                  <small>{t("demoLasLenas.changed", { time: clock(slope.changedAt) })}</small>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="st-w st-sec lld-two">
        <div>
          <h2 className="st-t st-h2">{s("before")}</h2>
          <p className="st-sub">{s("beforeText")}</p>
        </div>
        <ul className="lld-list lld-links">
          <Out href={`${RESORT}/pases/`} label={s("passes")} note="laslenas.com" />
          <Out href={`${DESTINATION}#dormir`} label={s("stay")} note={s("stayNote")} />
          <Out href={`${DESTINATION}#noche`} label={s("night")} note="Snowtrekk" />
          <Out href={`${RESORT}/escuela/`} label={s("school")} note="laslenas.com" />
          <Out href={`${RESORT}/rental/`} label={s("rental")} note="laslenas.com" />
          <Out href={`${RESORT}/como-llegar/`} label={s("arrive")} note="laslenas.com" />
        </ul>
      </section>

      <section className="st-w st-sec">
        <h2 className="st-t st-h2">{s("place")}</h2>
        <div className="lld-cols">
          <div>
            <h3>{s("registry")}</h3>
            <p>{s("registryText")}</p>
            <Link to="/laslenas/registro">{s("register")}</Link>
          </div>
          <div>
            <h3>{s("around")}</h3>
            <p>{s("aroundText")}</p>
            <Link to={DESTINATION}>{s("seeBusinesses")}</Link>
          </div>
          <div>
            <h3>Track</h3>
            <p>{s("trackText")}</p>
          </div>
        </div>
      </section>

      <section className="lld-team">
        <div className="st-w">
          <h2 className="st-t st-h2">{s("team")}</h2>
          <div className="lld-cols">
            <div>
              <h3>{s("clients")}</h3>
              <p>{s("clientsText")}</p>
              <Link to="/laslenas/panel">{s("openPanel")}</Link>
            </div>
            <div>
              <h3>{s("groomer")}</h3>
              <p>{s("groomerText")}</p>
              <Link to="/laslenas/pisanieve">{s("openCab")}</Link>
            </div>
            <div>
              <h3>{s("chief")}</h3>
              <p>{s("chiefText")}</p>
              <Link to="/laslenas/pistas">{s("seeReport")}</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
