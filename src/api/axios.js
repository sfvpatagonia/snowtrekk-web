import axios from "axios";
const apiUrl = import.meta.env.VITE_API_URL;

const instance = axios.create({
  baseURL: `${apiUrl}`,
  withCredentials: true,
});

// S-064: with admin MFA enforced, an admin session that did not use a security
// key gets 401 { mfaRequired: true } on admin routes. Drop the session and send
// the user back to the admin login. The WebAuthn endpoints are excluded: the
// Security keys tab shows its own message for them.
instance.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response, config } = error;
    const isWebauthnCall = (config?.url || "").includes("/auth/webauthn");
    if (response?.status === 401 && response.data?.mfaRequired === true && !isWebauthnCall) {
      // Dynamic import: the store pulls in slices that may import this module.
      import("@/redux/store").then(({ store }) =>
        import("@/redux/userSlice").then(({ logout }) => store.dispatch(logout())),
      );
      fetch(`${apiUrl}/user/logout`, { method: "POST", credentials: "include" }).catch(() => {});
      if (!window.location.pathname.startsWith("/admin/login")) {
        window.location.assign("/admin/login?reason=mfa");
      }
    }
    return Promise.reject(error);
  },
);

export default instance;
