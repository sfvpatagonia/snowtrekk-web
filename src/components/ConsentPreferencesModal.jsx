import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { savePreferences, closePreferences } from "../redux/cookieSlice.js";
import { useState, useEffect } from "react";

export default function ConsentPreferencesModal() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { showPreferences, consent } = useSelector((state) => state.cookies);

  const [visits, setVisits] = useState(false);

  // every time it opens it shows the saved choice
  useEffect(() => {
    if (showPreferences) setVisits(consent?.analytics === true);
  }, [showPreferences, consent]);

  if (!showPreferences) return null;

  return (
    <div className="cookie-modal fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[1300] px-4">
      <div className="bg-white dark:bg-main-900 w-full max-w-md rounded-2xl shadow-2xl p-8 space-y-6">
        <h2 className="text-2xl font-semibold text-zinc-800 dark:text-white">
          {t("cookies.title")}
        </h2>

        <div className="space-y-4">
          {[
            ["necessary", true],
            ["visits", visits],
          ].map(([key, checked]) => (
            <label key={key} className="flex items-center justify-between gap-4 border-b pb-2">
              <span className="text-zinc-700 dark:text-zinc-100 font-medium">{t(`cookies.${key}`)}</span>
              <input
                type="checkbox"
                checked={checked}
                disabled={key === "necessary"}
                onChange={(e) => setVisits(e.target.checked)}
                className="w-5 h-5 shrink-0 accent-main-400"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <button
            onClick={() => dispatch(closePreferences())}
            className="button"
          >
            {t("cookies.cancel")}
          </button>

          <button
            onClick={() => dispatch(savePreferences({ analytics: visits }))}
            className="button"
          >
            {t("cookies.save")}
          </button>
        </div>
      </div>
    </div>
  );
}
