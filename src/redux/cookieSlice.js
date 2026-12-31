import { createSlice } from "@reduxjs/toolkit";

const NAME = "snowtrekk_cookie_consent";
// Bump it when the notice explains something new: older choices are asked again.
const VERSION = 2;

// Missing, old or damaged means no choice.
const readCookie = () => {
  try {
    const row = document.cookie.split("; ").find((r) => r.startsWith(`${NAME}=`));
    const value = JSON.parse(decodeURIComponent(row.slice(NAME.length + 1)));
    return value?.version === VERSION ? value : null;
  } catch {
    return null;
  }
};

// Without a valid acceptance, no visit identifier stays in the browser.
const forgetVisit = () => {
  try {
    localStorage.removeItem("st_session_id");
    sessionStorage.removeItem("st_tracked");
  } catch {
    /* blocked storage: there is nothing stored */
  }
};

const save = (state, analytics, days = 365) => {
  state.consent = { version: VERSION, necessary: true, analytics };
  state.showBanner = false;
  state.showPreferences = false;
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${NAME}=${encodeURIComponent(
    JSON.stringify({ version: VERSION, necessary: true, analytics }),
  )}; expires=${expires.toUTCString()}; path=/; SameSite=Lax`;
  if (!analytics) forgetVisit();
};

const stored = readCookie();
if (!stored?.analytics) forgetVisit();

const cookieSlice = createSlice({
  name: "cookies",
  initialState: {
    consent: stored,
    showBanner: !stored,
    showPreferences: false,
  },
  reducers: {
    accept(state) {
      save(state, true);
    },
    reject(state) {
      save(state, false);
    },
    openPreferences(state) {
      state.showPreferences = true;
    },
    closePreferences(state) {
      state.showPreferences = false;
    },
    savePreferences(state, action) {
      save(state, Boolean(action.payload.analytics));
    },
  },
});

export const { accept, reject, openPreferences, closePreferences, savePreferences } =
  cookieSlice.actions;

export default cookieSlice.reducer;
