import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import logo from "@/assets/logoST.png";
import video from "@/assets/opening/opening.mp4";
import poster from "@/assets/opening/opening-poster.jpg";
import endFrame from "@/assets/opening/opening-end.jpg";
import useRegionLanguage from "./hooks/useRegionLanguage";
import "./opening.css";

const SEEN_KEY = "st_opening_seen";
const LOGO_AT = 3.2; // seconds into the video
const START_LIMIT = 3000;
const PAGE_LIMIT = 9000;
const STILL_TIME = 1500;
const FADE = 400;

// Storage can be blocked: then the opening simply plays again.
const wasSeen = () => {
  try {
    return Boolean(sessionStorage.getItem(SEEN_KEY));
  } catch {
    return false;
  }
};

function OpeningScreen({ target }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const darkMode = useSelector((state) => state.theme.darkMode);
  const videoRef = useRef(null);
  const started = useRef(false);
  const [still, setStill] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [showLogo, setShowLogo] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useRegionLanguage();

  const go = useCallback(() => navigate(target, { replace: true }), [navigate, target]);
  const fade = useCallback(() => setLeaving(true), []);

  useEffect(() => {
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* blocked */
    }
    // counted from the moment the page opened, not from when the code arrived
    const elapsed = performance.now() < PAGE_LIMIT ? performance.now() : 0;
    const limit = setTimeout(fade, Math.max(PAGE_LIMIT - FADE - elapsed, 0));
    return () => clearTimeout(limit);
  }, [fade]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(go, FADE);
    return () => clearTimeout(timer);
  }, [leaving, go]);

  // No video (reduced motion, refused, failed or too slow): last frame, then continue.
  useEffect(() => {
    if (!still) return;
    setShowLogo(true);
    const timer = setTimeout(fade, STILL_TIME);
    return () => clearTimeout(timer);
  }, [still, fade]);

  useEffect(() => {
    if (still) return;
    const el = videoRef.current;
    el.muted = true;
    el.play().catch(() => setStill(true));
    const timer = setTimeout(() => !started.current && setStill(true), START_LIMIT);
    let frame = requestAnimationFrame(function watch() {
      if (el.currentTime >= LOGO_AT) setShowLogo(true);
      else frame = requestAnimationFrame(watch);
    });
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [still]);

  return (
    <main className="st-open" data-tema={darkMode ? "noche" : "nieve"}>
      <div className={leaving ? "st-open-stage st-leaving" : "st-open-stage"}>
        {still ? (
          <img className="st-open-media" src={endFrame} alt="" />
        ) : (
          <video
            ref={videoRef}
            className="st-open-media"
            src={video}
            poster={poster}
            muted
            autoPlay
            playsInline
            preload="auto"
            onPlaying={() => (started.current = true)}
            onEnded={fade}
            onError={() => setStill(true)}
          />
        )}
        <img className={showLogo ? "st-open-logo st-on" : "st-open-logo"} src={logo} alt="Snowtrekk" />
        <button type="button" className="st-open-skip" onClick={go}>
          {t("opening.skip")}
        </button>
      </div>
    </main>
  );
}

// "/": once per browser session, then straight to the videos.
export default function Opening() {
  const { search, hash } = useLocation();
  const [seen] = useState(wasSeen);
  const target = `/explore${search}${hash}`;
  return seen ? <Navigate to={target} replace /> : <OpeningScreen target={target} />;
}
