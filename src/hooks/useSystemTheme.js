import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { changeTheme } from "@/redux/themeSlice";

// Until the visitor picks a theme, follow the OS preference.
export default function useSystemTheme() {
  const darkMode = useSelector((state) => state.theme.darkMode);
  const dispatch = useDispatch();

  useEffect(() => {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");

    if (darkMode !== null) {
      return;
    }

    dispatch(changeTheme(prefersDark.matches));

    const handleChange = (e) => {
      dispatch(changeTheme(e.matches));
    };

    prefersDark.addEventListener("change", handleChange);
    return () => prefersDark.removeEventListener("change", handleChange);
    // runs once on mount to seed the theme from the OS preference and keep listening
    // for OS-level changes; including `darkMode` would re-run this effect as soon as
    // it's set and immediately tear down the change listener
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
