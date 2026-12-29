import { useTranslation } from "react-i18next";
import { translate } from "@/i18n";
import { useState } from "react";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { TextField } from "@mui/material";
import userService from "@/services/user";

const isEmailValid = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function RequestPasswordReset() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !isEmailValid(email)) {
      setError("auth.errEmail");
      return;
    }

    setLoading(true);
    try {
      const response = await userService.requestPasswordReset(email);
      if (response.ok) {
        setSent(true);
      } else {
        setError(response.message || "auth.errGeneric");
      }
    } catch (err) {
      console.error(err);
      setError("auth.errGeneric");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />
      <div className="flex flex-col items-center justify-start shadow bg-[url('/fondoLogin.jpg')] h-[100vh] bg-cover bg-center text-main-0 dark:text-main-1000">
        <div className="flex flex-col rounded bg-main-50 dark:bg-main-950 mt-8 px-8 justify-center items-center py-3 shadow-xl max-w-sm w-full mx-4">
          <h1 className="text-2xl font-bold my-4 text-center">{t("reset.title")}</h1>

          {sent ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="text-5xl">📧</span>
              <p className="font-semibold">{t("auth.checkEmail")}</p>
              <p className="text-sm text-gray-500 dark:text-gray-300">
                {t("reset.sent")}
              </p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-2 p-4 w-full">
              <TextField
                label={t("auth.yourEmail")}
                name="email"
                placeholder="youremail@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <p className="text-red-600 dark:text-red-400 text-sm">{translate(error)}</p>
              <button className="button" disabled={loading}>
                {t(loading ? "auth.sending" : "auth.sendLink")}
              </button>
            </form>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}

export default RequestPasswordReset;
