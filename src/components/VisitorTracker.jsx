import { useEffect } from "react";
import { useSelector } from "react-redux";

const SESSION_KEY = "st_tracked";
const apiUrl = import.meta.env.VITE_API_URL;

function getDeviceType(ua) {
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobile|Android|iPhone/i.test(ua)) return "mobile";
  return "desktop";
}

// The first load, kept in memory only: a visit accepted later is recorded with its real entry.
const params = new URLSearchParams(window.location.search);
const entry = {
  landingPage: window.location.pathname,
  referrer: document.referrer || undefined,
  utmSource: params.get("utm_source") || undefined,
  utmMedium: params.get("utm_medium") || undefined,
  utmCampaign: params.get("utm_campaign") || undefined,
};

export default function VisitorTracker({ country, language }) {
  const accepted = useSelector((state) => state.cookies.consent?.analytics === true);

  useEffect(() => {
    if (!accepted) return;
    // Storage can be blocked: skip the visit instead of crashing the app.
    try {
    if (sessionStorage.getItem(SESSION_KEY)) return;

    let sessionId = localStorage.getItem("st_session_id");
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      localStorage.setItem("st_session_id", sessionId);
    }

    const payload = {
      sessionId,
      country: country || undefined,
      language: language || navigator.language?.split("-")[0] || undefined,
      deviceType: getDeviceType(navigator.userAgent),
      ...entry,
    };

    fetch(`${apiUrl}/visitor/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(() => {
        // turned off while the request was on its way: leave nothing behind
        if (localStorage.getItem("st_session_id") === sessionId) sessionStorage.setItem(SESSION_KEY, "1");
      })
      .catch(() => {});
    } catch {
      /* blocked storage */
    }
  }, [accepted, country, language]);

  return null;
}
