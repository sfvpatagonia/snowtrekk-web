import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import WbSunnyIcon from "@mui/icons-material/WbSunny";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import logo from "@/assets/logoST.png";
import defaultAvatar from "@/assets/bonfire.png";
import DrawerGuide from "@/components/DrawerGuide.jsx";
import LanguageSelector from "@/components/header/components/LanguageSelector.jsx";
import useSystemTheme from "@/hooks/useSystemTheme";
import { changeTheme } from "@/redux/themeSlice";
import { fetchDestinations } from "@/redux/destinationSlice";
import { fetchAreas } from "@/redux/areaSlice";
import { fetchCities } from "@/redux/citySlice";
import { fetchRegions } from "@/redux/regionSlice";
import { fetchActivities } from "@/redux/activitySlice";
import { fetchCountries } from "@/redux/countrySlice.js";

const SLICES = {
  countries: fetchCountries,
  destinations: fetchDestinations,
  cities: fetchCities,
  areas: fetchAreas,
  regions: fetchRegions,
  activities: fetchActivities,
};

export default function ExploreHeader() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user);
  const darkMode = useSelector((state) => state.theme.darkMode);
  const statuses = useSelector((state) =>
    Object.keys(SLICES).map((key) => state[key].status).join(),
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  useSystemTheme();

  // DrawerGuide reads these slices (and the service rows use the activity photos).
  useEffect(() => {
    statuses.split(",").forEach((status, i) => {
      if (status === "idle") dispatch(Object.values(SLICES)[i]());
    });
  }, [dispatch, statuses]);

  const links = (
    <>
      <button
        type="button"
        onClick={() => {
          setMenuOpen(false);
          setGuideOpen(true);
        }}
      >
        {t("explore.destinations")}
      </button>
      <Link to="/stores/register">{t("explore.business")}</Link>
      <LanguageSelector />
      <button
        type="button"
        className="x-theme"
        onClick={() => dispatch(changeTheme(!darkMode))}
        aria-label={t("nav.changeTheme")}
      >
        {darkMode ? <DarkModeIcon /> : <WbSunnyIcon />}
      </button>
    </>
  );

  return (
    <header className="x-head">
      <div className="x-wrap">
        <Link to="/" className="x-logo">
          <img src={logo} alt="Snowtrekk" />
        </Link>
        <nav>
          <div className="x-links">{links}</div>
          {user.id ? (
            <Link to="/my-profile" className="x-user">
              <img src={user.image || defaultAvatar} alt="" />
              <span>{user.name}</span>
            </Link>
          ) : (
            <Link to="/join" className="x-signin">
              {t("explore.signIn")}
            </Link>
          )}
          <button
            type="button"
            className="x-burger"
            aria-label={t("explore.menu")}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </nav>
      </div>
      {menuOpen && <div className="x-menu">{links}</div>}
      {guideOpen && <DrawerGuide open={guideOpen} setOpen={setGuideOpen} />}
    </header>
  );
}
