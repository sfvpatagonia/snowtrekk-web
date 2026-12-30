import { changeTheme } from "@/redux/themeSlice";

// Until the visitor picks a theme, follow the OS preference. It runs before the
// first render: a theme that changes afterwards moves the page under the visitor.
export default function followSystemTheme({ dispatch, getState }) {
  if (getState().theme.darkMode !== null) return;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
  let applied = prefersDark.matches;
  dispatch(changeTheme(applied));
  prefersDark.addEventListener("change", (e) => {
    if (getState().theme.darkMode !== applied) return; // the visitor picked one
    applied = e.matches;
    dispatch(changeTheme(applied));
  });
}
