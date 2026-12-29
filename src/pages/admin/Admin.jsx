import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Header from "@/components/header/Header";
import CountryTab from "./components/CountryTab";
import ClientLeadsTab from "./components/clientLeadsTab/ClientLeadsTab";
import AreaTab from "./components/areaTab/AreaTab";
import RegionTabs from "./components/regionTab/RegionTab";
import CityTab from "./components/cityTab/CityTab";
import DestinationTab from "./components/destinationTab/DestinationTab";
import ActivityTab from "./components/activityTab/ActivityTab";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "@/redux/userSlice";
import userService from "@/services/user";
import { getCollectorSsoUrl } from "@/services/admin";
import NewsTab from "./components/newsTab/NewsTab";
import SuggestionsTab from "./components/SuggestionsTab";
import EmailTab from "./components/EmailTab";
import ShopServiceTab from "./components/ShopServiceTab";
import CollectorTab from "./components/CollectorTab";
import UsersTab from "./components/usersTab/UsersTab";
import ShopsTab from "./components/shopsTab/ShopsTab";
import StatsTab from "./components/statsTab/StatsTab";
import TrackMapTab from "./components/trackMapTab/TrackMapTab";
import SecurityKeysTab from "./components/SecurityKeysTab";
import webauthnService from "@/services/webauthn";

// its own chunk: the public pages do not carry it
const VideosTab = lazy(() => import("./components/videosTab/VideosTab"));

const Admin = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const query = new URLSearchParams(location.search);
  const tab = query.get("tab") || "clients";
  const darkMode = useSelector((state) => state.theme.darkMode);
  const token = useSelector((state) => state.user?.token);
  const [collectorSsoError, setCollectorSsoError] = useState(null);
  // null = unknown yet; number = how many security keys the admin has (S-064)
  const [securityKeyCount, setSecurityKeyCount] = useState(null);

  useEffect(() => {
    let cancelled = false;
    webauthnService.getCredentials().then((res) => {
      if (!cancelled && res.ok) setSecurityKeyCount((res.credentials || []).length);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const [leads, setLeads] = useState([]);
  const [countries, setCountries] = useState([]);
  const [areas, setAreas] = useState([]);
  const [cities, setCities] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [activities, setActivities] = useState([]);
  const data = {
    leads,
    setLeads,
    countries,
    setCountries,
    areas,
    setAreas,
    cities,
    setCities,
    destinations,
    setDestinations,
    activities,
    setActivities,
  };
  const renderTab = () => {
    switch (tab) {
      case "stats":
        return <StatsTab active={tab === "stats"} />;

      case "shops":
        return <ShopsTab darkMode={darkMode} />;

      case "collector":
        return <CollectorTab darkMode={darkMode} active={tab === "collector"} />;

      case "clients":
        return (
          <ClientLeadsTab
            darkMode={darkMode}
            active={tab === "clients"}
            data={data}
          />
        );
      case "country":
        return (
          <CountryTab
            darkMode={darkMode}
            active={tab === "country"}
            data={[
              leads,
              setLeads,
              countries,
              setCountries,
              areas,
              setAreas,
              cities,
              setCities,
              destinations,
              setDestinations,
              activities,
              setActivities,
            ]}
          />
        );
      case "area":
        return (
          <AreaTab
            darkMode={darkMode}
            active={tab === "area"}
            data={[
              leads,
              setLeads,
              countries,
              setCountries,
              areas,
              setAreas,
              cities,
              setCities,
              destinations,
              setDestinations,
              activities,
              setActivities,
            ]}
          />
        );
      case "region":
        return (
          <RegionTabs
            darkMode={darkMode}
            active={tab === "region"}
            data={[
              leads,
              setLeads,
              countries,
              setCountries,
              areas,
              setAreas,
              cities,
              setCities,
              destinations,
              setDestinations,
              activities,
              setActivities,
            ]}
          />
        );
      case "city":
        return (
          <CityTab
            darkMode={darkMode}
            active={tab === "city"}
            data={[
              leads,
              setLeads,
              countries,
              setCountries,
              areas,
              setAreas,
              cities,
              setCities,
              destinations,
              setDestinations,
              activities,
              setActivities,
            ]}
          />
        );
      case "destination":
        return (
          <DestinationTab
            darkMode={darkMode}
            active={tab === "destination"}
            data={[
              leads,
              setLeads,
              countries,
              setCountries,
              areas,
              setAreas,
              cities,
              setCities,
              destinations,
              setDestinations,
              activities,
              setActivities,
            ]}
          />
        );
      case "activity":
        return (
          <ActivityTab
            darkMode={darkMode}
            active={tab === "activity"}
            data={[
              leads,
              setLeads,
              countries,
              setCountries,
              areas,
              setAreas,
              cities,
              setCities,
              destinations,
              setDestinations,
              activities,
              setActivities,
            ]}
          />
        );
      case "services":
        return (
          <ShopServiceTab darkMode={darkMode} active={tab === "services"} />
        );
      case "users":
        return <UsersTab darkMode={darkMode} active={tab === "users"} />;
      case "news":
        return (
          <NewsTab
            darkMode={darkMode}
            active={tab === "news"}
            data={[
              leads,
              setLeads,
              countries,
              setCountries,
              areas,
              setAreas,
              cities,
              setCities,
              destinations,
              setDestinations,
              activities,
              setActivities,
            ]}
          />
        );
      case "suggestions":
        return (
          <SuggestionsTab
            darkMode={darkMode}
            active={tab === "suggestions"}
            data={[
              leads,
              setLeads,
              countries,
              setCountries,
              areas,
              setAreas,
              cities,
              setCities,
              destinations,
              setDestinations,
              activities,
              setActivities,
            ]}
          />
        );
      case "emails":
        return (
          <EmailTab
            darkMode={darkMode}
            active={tab === "emails"}
            data={[
              leads,
              setLeads,
              countries,
              setCountries,
              areas,
              setAreas,
              cities,
              setCities,
              destinations,
              setDestinations,
              activities,
              setActivities,
            ]}
          />
        );
      case "videos":
        return (
          <Suspense fallback={null}>
            <VideosTab active={tab === "videos"} />
          </Suspense>
        );
      case "trackmap":
        return <TrackMapTab />;
      case "security":
        return <SecurityKeysTab onKeysChange={setSecurityKeyCount} />;
      default:
        return (
          <ClientLeadsTab
            darkMode={darkMode}
            active={tab === "clients"}
            data={[
              leads,
              setLeads,
              countries,
              setCountries,
              areas,
              setAreas,
              cities,
              setCities,
              destinations,
              setDestinations,
              activities,
              setActivities,
            ]}
          />
        );
    }
  };

  const setTab = (newTab, value) => {
    navigate(`/admin?tab=${newTab}&value=${value || ""}`);
  };

  const handleLogout = async () => {
    await userService.logout();
    dispatch(logout());
    navigate("/");
  };

  // Opens the standalone Collector app (localhost:1340 in dev) already
  // logged in, via a short-lived SSO token minted server-side — see
  // getCollectorSsoUrl in services/admin.js and GET /api/collector/sso-url.
  // Unrelated to the "Collector" tab above, which manages this DB's own
  // pending shop approvals.
  const handleOpenCollector = async () => {
    setCollectorSsoError(null);
    const result = await getCollectorSsoUrl(token);

    if (!result.ok) {
      setCollectorSsoError(result.message || "Failed to open Collector");
      return;
    }

    window.open(result.url, "_blank");
  };

  // The videos screen is used from a phone: there the menu goes on top, in one row,
  // so the screen gets the whole width.
  const narrow = tab === "videos";
  return (
    <div>
      <Header />
      <div className={`grid grid-cols-[1fr_7fr] max-h-[calc(100vh-60px)] h-[calc(100vh-60px)] justify-start ${narrow ? "max-md:grid-cols-1 max-md:grid-rows-[auto_1fr]" : ""}`}>
        <aside className={`flex flex-col py-12 px-4 border-r-2 border-main-500 bg-main-100 dark:bg-main-900 ${narrow ? "max-md:min-w-0 max-md:border-r-0 max-md:border-b-2 max-md:py-2" : ""}`}>
          <ul className={`flex flex-col gap-4 pt-2 px-4 text-sm ${narrow ? "max-md:flex-row max-md:gap-2 max-md:overflow-x-auto max-md:px-0 max-md:pb-2 max-md:*:shrink-0" : ""}`}>
            <li
              className={`button ${tab === "stats" ? "active" : ""}`}
              onClick={() => setTab("stats")}
            >
              Stats
            </li>
            <li
              className={`button ${tab === "users" ? "active" : ""}`}
              onClick={() => setTab("users")}
            >
              Users
            </li>
            <li
              className={`button ${tab === "clients" ? "active" : ""}`}
              onClick={() => setTab("clients")}
            >
              Client Leads
            </li>
            <li
              className={`button ${tab === "country" ? "active" : ""}`}
              onClick={() => setTab("country")}
            >
              Countries
            </li>
            <li
              className={`button ${tab === "area" ? "active" : ""}`}
              onClick={() => setTab("area")}
            >
              Areas
            </li>
            <li
              className={`button ${tab === "region" ? "active" : ""}`}
              onClick={() => setTab("region")}
            >
              Regions
            </li>
            <li
              className={`button ${tab === "city" ? "active" : ""}`}
              onClick={() => setTab("city")}
            >
              Cities
            </li>
            <li
              className={`button ${tab === "destination" ? "active" : ""}`}
              onClick={() => setTab("destination")}
            >
              Destinations
            </li>
            <li
              className={`button ${tab === "activity" ? "active" : ""}`}
              onClick={() => setTab("activity")}
            >
              Activities
            </li>
            <li
              className={`button ${tab === "shops" ? "active" : ""}`}
              onClick={() => setTab("shops")}
            >
              Shops
            </li>
            <li
              className={`button ${tab === "collector" ? "active" : ""}`}
              onClick={() => setTab("collector")}
            >
              Aprobaciones
            </li>
            <li className={`button `} onClick={handleOpenCollector}>
              Collector
            </li>
            {collectorSsoError && (
              <li className="text-xs text-red-500">{collectorSsoError}</li>
            )}
            <li
              className={`button ${tab === "services" ? "active" : ""}`}
              onClick={() => setTab("services")}
            >
              Services
            </li>
            <li
              className={`button ${tab === "news" ? "active" : ""}`}
              onClick={() => setTab("news")}
            >
              News
            </li>
            <li
              className={`button ${tab === "emails" ? "active" : ""}`}
              onClick={() => setTab("emails")}
            >
              Emails
            </li>
            <li
              className={`button ${tab === "suggestions" ? "active" : ""}`}
              onClick={() => setTab("suggestions")}
            >
              Suggestions
            </li>
            <li>
              <div
                className={`button ${tab === "videos" ? "active" : ""}`}
                onClick={() => setTab("videos")}
              >
                Videos
              </div>
            </li>
            <li
              className={`button ${tab === "trackmap" ? "active" : ""}`}
              onClick={() => setTab("trackmap")}
            >
              Mapa
            </li>
            <li
              className={`button ${tab === "security" ? "active" : ""}`}
              onClick={() => setTab("security")}
            >
              Security keys
            </li>
            <li>
              <Link to={"/my-profile"} className={`button `}>
                Shop Test
              </Link>
            </li>
            {/* Agregar más botones según sea necesario */}
            <li className="button" onClick={handleLogout}>
              Logout
            </li>
          </ul>
        </aside>
        <div className="max-w-full min-h-0 py-0 px-4 overflow-x-auto overflow-y-auto bg-main-100 dark:bg-main-900">
          {securityKeyCount === 0 && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-md bg-yellow-100 text-yellow-900 text-sm flex items-center justify-between gap-4"
            >
              <span>
                No security key registered. Register one now: it will soon be
                required to access the admin panel.
              </span>
              {tab !== "security" && (
                <button className="button" type="button" onClick={() => setTab("security")}>
                  Register
                </button>
              )}
            </div>
          )}
          {renderTab()}
        </div>
      </div>
    </div>
  );
};
export default Admin;
