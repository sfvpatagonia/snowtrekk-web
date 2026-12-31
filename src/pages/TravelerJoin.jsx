import { useTranslation } from "react-i18next";
import { translate } from "@/i18n";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { TextField, Checkbox, FormControlLabel } from "@mui/material";
import PasswordField from "@/components/PasswordField/PasswordField";
import userService from "../services/user";
import { useDebouncedCheckEmail } from "@/hooks/useDebouncedCheckEmail";
import { useTrekkerPasswordLogin } from "@/hooks/useTrekkerPasswordLogin";

const isEmailValid = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function TravelerJoin() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const userId = useSelector((state) => state.user.id);
  const [email, setEmail] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const { recognized, name, verified } = useDebouncedCheckEmail(email);
  const {
    password,
    setPassword,
    submit: submitLogin,
    loading: loginLoading,
    error: loginError,
  } = useTrekkerPasswordLogin(email);

  // A recognized, already-verified Trekker logs in inline here instead of
  // going through the magic-link flow again.
  const isTrekkerLogin = recognized && verified;
  const busy = isTrekkerLogin ? loginLoading : loading;

  // Already logged in (e.g. navigated here mid-session) — nothing to join,
  // send them back in.
  useEffect(() => {
    if (userId) navigate("/explore");
  }, [userId, navigate]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !isEmailValid(email)) {
      setError("auth.errEmail");
      return;
    }

    if (isTrekkerLogin) {
      const ok = await submitLogin();
      if (ok) navigate("/explore");
      return;
    }

    setLoading(true);
    try {
      const response = await userService.preRegister({
        email,
        marketingConsent,
        utmSource: searchParams.get("utm_source") || undefined,
        utmMedium: searchParams.get("utm_medium") || undefined,
        utmCampaign: searchParams.get("utm_campaign") || undefined,
      });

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

  if (userId) return null;

  return (
    <>
      <Header />
      <div className="flex flex-col items-center justify-start shadow bg-[url('/fondoLogin.jpg')] h-[100vh] bg-cover bg-center text-main-0 dark:text-main-1000">
        <div className="flex flex-col rounded bg-main-50 dark:bg-main-950 mt-8 px-8 justify-center items-center py-3 shadow-xl max-w-sm w-full mx-4">
          <h1 className="text-2xl font-bold my-4 text-center">
            {t("auth.joinTitle")}
          </h1>

          {sent ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="text-5xl">📧</span>
              <p className="font-semibold">{t("auth.checkEmail")}</p>
              <p className="text-sm text-gray-500 dark:text-gray-300">
                {t("auth.joinSent")}
              </p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-2 p-4 w-full">
              {recognized && (
                <p className="text-sm text-center">
                  {isTrekkerLogin
                    ? t("auth.welcomeBackName", { name })
                    : t("auth.welcomeBackLink")}
                </p>
              )}

              <TextField
                label={t("auth.yourEmail")}
                name="email"
                placeholder="youremail@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              {isTrekkerLogin ? (
                <>
                  <PasswordField
                    label={t("auth.password")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loginLoading}
                  />
                  <Link
                    to="/forgot-password"
                    className="text-sm text-green-700 dark:text-green-500 self-end"
                  >
                    {t("auth.forgot")}
                  </Link>
                </>
              ) : (
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={marketingConsent}
                      onChange={(e) => setMarketingConsent(e.target.checked)}
                    />
                  }
                  label={t("auth.marketing")}
                />
              )}

              <p className="text-red-600 dark:text-red-400 text-sm">
                {translate(isTrekkerLogin ? loginError : error)}
              </p>

              {!isTrekkerLogin && <p className="text-sm text-center">{t("auth.joinAge")}</p>}

              <button className="button" disabled={busy}>
                {isTrekkerLogin
                  ? busy
                    ? t("auth.signingIn")
                    : t("auth.signIn")
                  : busy
                    ? t("auth.sending")
                    : t("auth.sendLink")}
              </button>
              <Link to="/privacidad" className="text-sm underline! self-center">
                {t("footer.privacy")}
              </Link>
            </form>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}

export default TravelerJoin;
