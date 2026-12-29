import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Route, Routes, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import Header from "../../components/header/Header";
import NotFound from "../notFound/NotFound";
import Home from "./Home";
import Signup from "./Signup";
import Panel from "./Panel";
import Cab from "./Cab";
import Slopes from "./Slopes";
import { resetDemo } from "./useDemo";
import "../destination/destination.css";
import "./demo.css";

// Fixed strip on every demo screen, with the reset and its confirmation inside the page.
function Strip({ t, onReset }) {
  const [asking, setAsking] = useState(false);
  return (
    <div className="lld-strip">
      <div className="st-w">
        <span>{t("demoLasLenas.strip")}</span>
        {asking ? (
          <span className="lld-confirm" role="alertdialog" aria-label={t("demoLasLenas.resetAsk")}>
            <span>{t("demoLasLenas.resetAsk")}</span>
            <button
              type="button"
              autoFocus
              onClick={() => {
                resetDemo();
                setAsking(false);
                onReset();
              }}
            >
              {t("demoLasLenas.resetYes")}
            </button>
            <button type="button" onClick={() => setAsking(false)}>
              {t("demoLasLenas.cancel")}
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setAsking(true)}>
            {t("demoLasLenas.reset")}
          </button>
        )}
      </div>
    </div>
  );
}

function Screen({ spanish, night, header = true, children }) {
  const { t, i18n } = useTranslation();
  const darkMode = useSelector((state) => state.theme.darkMode);
  // a reset also clears what is typed or selected on the screen
  const [round, setRound] = useState(0);
  return (
    <div className="st-dest lld" data-tema={night || darkMode ? "noche" : "nieve"} lang={spanish ? "es" : i18n.resolvedLanguage === "es" ? "es" : "en"}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap" />
      <Strip t={spanish ? i18n.getFixedT("es") : t} onReset={() => setRound(round + 1)} />
      {header && <Header />}
      <main key={round}>{children}</main>
      <div className="lld-foot">
        <div className="st-w">
          <span>
            {(spanish ? i18n.getFixedT("es") : t)("demoLasLenas.footer")}
            <br />
            {(spanish ? i18n.getFixedT("es") : t)("demoLasLenas.counter")}
          </span>
          <span>© Snowtrekk</span>
        </div>
      </div>
    </div>
  );
}

export default function Demo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = document.head.appendChild(Object.assign(document.createElement("meta"), { name: "robots", content: "noindex" }));
    const title = document.title;
    document.title = "Las Leñas, demostración | Snowtrekk";
    return () => {
      meta.remove();
      document.title = title;
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0); // braces: newer browsers return a promise here, which React takes for a clean-up
  }, [pathname]);

  return (
    <Routes>
      <Route index element={<Screen><Home /></Screen>} />
      <Route path="registro" element={<Screen><Signup /></Screen>} />
      <Route path="panel" element={<Screen spanish><Panel /></Screen>} />
      <Route path="pisanieve" element={<Screen spanish night header={false}><Cab /></Screen>} />
      <Route path="pistas" element={<Screen spanish><Slopes /></Screen>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
