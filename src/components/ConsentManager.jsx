import { useDispatch, useSelector } from "react-redux";
import { accept, reject, openPreferences } from "../redux/cookieSlice";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export default function ConsentManager() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const showBanner = useSelector((state) => state.cookies.showBanner);

  if (!showBanner) return null;

  return (
    <div className="cookie-banner fixed bottom-0 left-0 w-full z-[1200] bg-main-200  text-white  shadow-2xl">
      <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="text-sm md:text-base text-black">
          {t("cookies.message")}{" "}
          <Link to="/privacidad" className="underline!">
            {t("footer.privacy")}
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button onClick={() => dispatch(openPreferences())} className="button">
            {t("cookies.config")}
          </button>

          {/* same size and weight for both answers */}
          <div className="grid grid-cols-2 gap-3 grow">
            <button onClick={() => dispatch(reject())} className="button">
              {t("cookies.reject")}
            </button>

            <button onClick={() => dispatch(accept())} className="button">
              {t("cookies.accept")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
