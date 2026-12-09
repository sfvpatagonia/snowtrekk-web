import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useState } from "react";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { addUser } from "@/redux/userSlice";
import { useDispatch } from "react-redux";
import { TextField } from "@mui/material";
import PasswordField from "@/components/PasswordField/PasswordField";
import userService from "@/services/user";
import webauthnService from "@/services/webauthn";
import { startAuthentication } from "@simplewebauthn/browser";

const ROLE_CONFIG = {
  admin: {
    heading: "Admin Login",
    redirectTo: "/admin",
    mismatchMessage: "This account does not have admin access",
  },
  business: {
    heading: "Business Login",
    redirectTo: "/business/dashboard",
    mismatchMessage: "This account is not a business account",
  },
};

function CredentialsLogin({ allowedRole }) {
  const { heading, redirectTo, mismatchMessage } = ROLE_CONFIG[allowedRole];
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  // S-064: second step (admin security key). Never set for business login.
  const [mfaStep, setMfaStep] = useState(false);
  const [searchParams] = useSearchParams();
  const mfaNotice =
    allowedRole === "admin" && searchParams.get("reason") === "mfa"
      ? "Please log in again with your security key."
      : "";

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setErrors({ general: "Email and password are required" });
      return;
    }

    setLoading(true);
    try {
      const response = await userService.logIn(formData);
      if (!response.ok) {
        setErrors({ general: response.message || "Invalid credentials" });
        return;
      }

      if (allowedRole === "admin" && response.mfaRequired) {
        setMfaStep(true);
        return;
      }

      await finishLogin();
    } catch (error) {
      console.error(error);
      setErrors({ general: "An error occurred when trying to log in" });
    } finally {
      setLoading(false);
    }
  };

  // Shared by the password-only flow and the security-key step.
  const finishLogin = async () => {
    const me = await userService.getMe();

    if (!me.ok || me.body?.role !== allowedRole) {
      setErrors({ general: mismatchMessage });
      return;
    }

    dispatch(addUser(me.body));
    navigate(redirectTo);
  };

  const onUseSecurityKey = async () => {
    setLoading(true);
    setErrors({});
    try {
      const opts = await webauthnService.getAuthenticateOptions();
      if (!opts.ok) {
        setErrors({
          general:
            opts.status === 409
              ? "No security key registered for this account. Contact the other admin."
              : "Security key verification failed",
        });
        return;
      }

      let assertion;
      try {
        assertion = await startAuthentication({ optionsJSON: opts.options });
      } catch (error) {
        setErrors({
          general:
            error?.name === "NotAllowedError" || error?.name === "AbortError"
              ? "Cancelled or timed out. Try again."
              : "Security key verification failed",
        });
        return;
      }

      const verified = await webauthnService.verifyAuthentication(assertion);
      if (!verified.ok) {
        setErrors({ general: "Security key verification failed" });
        return;
      }

      await finishLogin();
    } catch (error) {
      console.error(error);
      setErrors({ general: "Security key verification failed" });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "", general: "" }));
  };

  return (
    <>
      <Header />
      <div className="flex flex-col items-center justify-start shadow bg-[url('/fondoLogin.jpg')] h-[100vh] bg-cover bg-center text-main-0 dark:text-main-1000">
        <div className="flex flex-col rounded bg-main-50 dark:bg-main-950 mt-8 px-8 justify-center items-center py-3 shadow-xl">
          <h1 className="text-2xl font-bold my-4">{heading}</h1>

          {mfaStep ? (
            <div className="flex flex-col gap-2 p-4 items-center max-w-xs text-center">
              <p>Insert your security key and tap it. Enter its PIN if asked.</p>
              <p className="text-red-600 dark:text-red-400">{errors.general}</p>
              <button
                type="button"
                className="button"
                disabled={loading}
                onClick={onUseSecurityKey}
              >
                Use security key
              </button>
              <button
                type="button"
                className="text-sm text-green-700 dark:text-green-500"
                disabled={loading}
                onClick={() => {
                  setMfaStep(false);
                  setErrors({});
                }}
              >
                Back
              </button>
            </div>
          ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-2 p-4">
            {mfaNotice && <p className="text-sm">{mfaNotice}</p>}
            <TextField
              label="Email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              disabled={loading}
            />
            <PasswordField
              label="Password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              disabled={loading}
            />
            <p className="text-red-600 dark:text-red-400">{errors.general}</p>

            <button className="button" disabled={loading}>
              Login
            </button>
          </form>
          )}

          <p className="pb-4 text-sm">
            <Link to="/forgot-password" className="text-green-700 dark:text-green-500">
              ¿Olvidaste tu contraseña?
            </Link>
          </p>

          {allowedRole === "business" && (
            <p className="py-4 text-sm">
              ¿Todavía no activaste tu cuenta?{" "}
              <Link
                to="/stores/register"
                className="text-green-700 dark:text-green-500"
              >
                Registrá tu negocio
              </Link>
            </p>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}

export default CredentialsLogin;
