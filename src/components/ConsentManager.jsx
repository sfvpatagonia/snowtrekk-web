import { useDispatch, useSelector } from "react-redux";
import { acceptAll, rejectAll, openPreferences } from "../redux/cookieSlice";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { setConsentFromCookie } from "../redux/cookieSlice";

export default function ConsentManager() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const showBanner = useSelector((state) => state.cookies.showBanner);

  useEffect(() => {
    const cookies = document.cookie.split("; ");
    const found = cookies.find((row) =>
      row.startsWith("snowtrekk_cookie_consent="),
    );

    if (found) {
      const parsed = JSON.parse(decodeURIComponent(found.split("=")[1]));
      dispatch(setConsentFromCookie(parsed));
    } else {
      dispatch(setConsentFromCookie(null));
    }
  }, [dispatch]);

  if (!showBanner) return null;

  return (
    <div className="cookie-banner fixed bottom-0 left-0 w-full z-120 bg-main-200  text-white  shadow-2xl">
      <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="text-sm md:text-base text-black">
          {t("cookies.message")}{" "}
          <Link to="/privacidad" className="underline!">
            {t("footer.privacy")}
          </Link>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => dispatch(openPreferences())}
            className="button"
          >
            {t("cookies.config")}
          </button>

          <button onClick={() => dispatch(rejectAll())} className="button">
            {t("cookies.reject")}
          </button>

          <button onClick={() => dispatch(acceptAll())} className="button">
            {t("cookies.acceptAll")}
          </button>
        </div>
      </div>
    </div>
  );
}
