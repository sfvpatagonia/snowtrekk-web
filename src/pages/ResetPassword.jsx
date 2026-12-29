import { useTranslation } from "react-i18next";
import { translate } from "@/i18n";
import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import PasswordField from "@/components/PasswordField/PasswordField";
import userService from "@/services/user";

export default function ResetPassword() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");
  // form | submitting | success | error
  const [status, setStatus] = useState(token ? "form" : "error");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatus("submitting");

    try {
      const response = await userService.resetPassword(token, newPassword);
      if (!response.ok) {
        setError(response.message || "reset.error");
        setStatus("form");
        return;
      }

      setStatus("success");
      setTimeout(() => navigate("/traveler/login"), 2000);
    } catch {
      setError("auth.errGeneric");
      setStatus("form");
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[url('/fondoLogin.jpg')] bg-cover bg-center">
      <div className="bg-white dark:bg-[#333] rounded-lg shadow-xl px-10 py-12 flex flex-col items-center gap-4 max-w-sm w-full mx-4 text-center">
        {status === "form" && (
          <>
            <span className="text-5xl">🔑</span>
            <h1 className="text-xl font-bold dark:text-white">{t("reset.chooseTitle")}</h1>
            <form onSubmit={handleSubmit} className="flex flex-col gap-2 w-full">
              <PasswordField
                label={t("reset.newPassword")}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                helperText={t("reset.passwordRule")}
              />
              {error && <p className="text-red-600 dark:text-red-400 text-sm">{translate(error)}</p>}
              <button className="button mt-2" type="submit">
                {t("reset.save")}
              </button>
            </form>
          </>
        )}
        {status === "submitting" && (
          <>
            <div className="w-10 h-10 border-4 border-[var(--color-500)] border-t-transparent rounded-full animate-spin" />
            <p className="font-semibold text-lg dark:text-white">{t("reset.saving")}</p>
          </>
        )}
        {status === "success" && (
          <>
            <span className="text-5xl">✅</span>
            <h1 className="text-2xl font-black text-[var(--color-600)] dark:text-[var(--color-400)]">
              {t("reset.updated")}
            </h1>
            <p className="text-gray-500 dark:text-gray-300">{t("reset.redirecting")}</p>
          </>
        )}
        {status === "error" && (
          <>
            <span className="text-5xl">❄️</span>
            <h1 className="text-xl font-bold dark:text-white">{t("reset.invalid")}</h1>
            <p className="text-gray-500 dark:text-gray-300 text-sm">
              {t("reset.expired")}
            </p>
            <a href="/forgot-password" className="button mt-2">
              {t("reset.newLink")}
            </a>
          </>
        )}
      </div>
    </div>
  );
}
