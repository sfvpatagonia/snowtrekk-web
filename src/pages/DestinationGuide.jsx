import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import getLeadsByDestination from "../services/getLeadsByDestination";
import { useSelector } from "react-redux";
import LoadingComponent from "@/components/LoadingComponent";
import service from "../services/service";
import ServiceSlide from "../components/ServiceSlide";
import ServiceCard from "../components/ServiceCard";
import { useTranslation } from "react-i18next";
import DestinationFilter from "./destination/DestinationFilter";
import BusinessGroups from "./destination/BusinessGroups";
import NocheView from "./destination/NocheView";
import { countryOf, joinActivities, splitLead, staysLine } from "./destination/groupBusinesses";
import "./destination/destination.css";
import { useMediaQuery } from "@mui/material";
import HeroVideo from "./destination/HeroVideo";
import VideoHead from "./destination/VideoHead";
import useDestinationVideo from "./destination/useDestinationVideo";
import { Evening, HeadActions, Stay } from "./destination/GuideSections";
import GuideExtras from "./destination/GuideExtras";
import { readGuide } from "./destination/guideData";
import useText from "./destination/guideText";
import Flights from "./destination/Flights";
import useAirports from "./destination/useAirports";
import Transfers, { Moving } from "./destination/Transfers";
import useTransfer from "./destination/useTransfer";
import TripEntry from "./destination/TripEntry";
import tripEntries from "@/trips/entries";
import StayForm from "./destination/StayForm";
import useStayPlace from "./destination/useStayPlace";
import { isPlaceholderService } from "./destination/isPlaceholderService";
import { getDestinationById } from "@/services/destinations";

const DEBUG_SCROLLSPY = false; // poner true para ver logs
const ACTIVITY_NAME_COLLATOR = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

const DestinationGuide = () => {
  const navigate = useNavigate();

  const { destination } = useParams();
  const guide = useSelector((state) => state.guide);
  const darkMode = useSelector((state) => state.theme.darkMode);
  const storeActivities = useSelector((state) => state.activities.activities);
  const { t } = useTranslation();
  const text = useText();
  const mobile = useMediaQuery("(max-width:720px)", { noSsr: true });

  const [currentDestination, setCurrentDestination] = useState(null);
  const [clientLeads, setClientLeads] = useState([]);
  const [activities, setActivities] = useState([]);
  const [selectedActivities, setSelectedActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState([]);
  const [ads, setAds] = useState([]);
  const [mostViewed, setMostViewed] = useState([]);
  const [bestScored, setBestScored] = useState(null);
  const [emptiedTabs, setEmptiedTabs] = useState([]);

  // on mobile what follows sits right under the photo: the video's room is kept from the first paint
  const reserve = mobile;
  const [video, dropVideo, listed] = useDestinationVideo(destination, reserve);
  const airports = useAirports(destination);
  const stayPlace = useStayPlace(destination);
  const transfer = useTransfer(destination);
  const waiting = loading || (reserve && listed === undefined) || airports === undefined || stayPlace === undefined || transfer === undefined;

  // ======================================================
  // Refs para secciones: usamos un object-ref estable
  // ======================================================
  const sectionRefs = useRef({
    recommends: null,
    trending: null,
    community: null,
    services: null,
    providers: null,
  });

  const setSectionRef = (key) => (el) => {
    sectionRefs.current[key] = el;
  };

  const [activeTab, setActiveTab] = useState("recommends");
  // ids of activities that were joined into another one
  const joinedIds = useRef(new Map());

  useEffect(() => {
    getDestinationById(destination)
      .then((response) => {
        setCurrentDestination(response.body.destination);
      })
      .catch((error) => {
        console.log(error);
        navigate("/not-found");
      });
  }, [destination, navigate]);

  useEffect(() => {
    if (!currentDestination?.name) return;
    const previousTitle = document.title;
    document.title = `${currentDestination.name} | Snowtrekk`;
    return () => {
      document.title = previousTitle;
    };
  }, [currentDestination?.name]);

  // ================= FETCH DE DATOS ======================
  useEffect(() => {
    if (!currentDestination) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const result = await getLeadsByDestination(destination);
        if (result.ok) {
          // getAllInfo (Phase 3 ClientLeads -> Brands migration) returns
          // body.brands, not body.clientLeads — the frontend's own field
          // name for this page, kept for the rest of the component/its
          // children (ClientLeadCard etc. still read `clientLeads`/
          // `clientActivities`/`clientDestinations`, aliased by the backend).
          const joined = joinActivities(result.body.brands ?? [], result.body.activities ?? []);
          joinedIds.current = joined.ids;
          setClientLeads(joined.businesses);
          // "Activities Provided" dropdown reads alphabetically — the backend
          // sorts this list by usage count, not name, for other consumers.
          setActivities(
            joined.activities.sort((a, b) =>
              ACTIVITY_NAME_COLLATOR.compare(a.name ?? "", b.name ?? ""),
            ),
          );
        }

        const servicesResult =
          await service.getServicesByDestinationId(destination);
        if (servicesResult.ok) {
          const emptied = [];
          const real = (tab, list = []) => {
            const kept = list.filter((item) => !isPlaceholderService(item));
            if (list.length && !kept.length) emptied.push(tab);
            return kept;
          };
          setServices(real("services", servicesResult.body.services));
          setAds(real("recommends", servicesResult.body.ads));
          setMostViewed(real("trending", servicesResult.body.mostViewed));
          setBestScored(real("community", servicesResult.body.bestRated)[0] ?? null);
          setEmptiedTabs(emptied);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [currentDestination, destination]);

  // ================= SCROLL SPY ROBUSTO =================
  useEffect(
    () => {
      if (DEBUG_SCROLLSPY)
        console.log("Mounting scrollspy, refs:", sectionRefs.current);

      let observer;
      let ticking = false;

      // IntersectionObserver: intenta usarlo primero
      try {
        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                const id = entry.target.id;
                if (DEBUG_SCROLLSPY)
                  console.log("IO intersecting:", id, entry.intersectionRatio);
                setActiveTab((prev) => (prev === id ? prev : id));
              }
            });
          },
          {
            root: null,
            rootMargin: "-40% 0px -50% 0px", // como venías usando
            threshold: [0.0, 0.1, 0.5], // más robusto
          },
        );

        Object.values(sectionRefs.current).forEach((section) => {
          if (section) observer.observe(section);
        });
      } catch (err) {
        if (DEBUG_SCROLLSPY)
          console.warn("IntersectionObserver no disponible:", err);
        observer = null;
      }

      // Fallback por scroll + rAF: calcula la sección más visible
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          ticking = false;

          const sections = sectionRefs.current;
          if (!sections) return;

          let bestId = null;
          let bestRatio = -Infinity;

          Object.keys(sections).forEach((key) => {
            const el = sections[key];
            if (!el) return;
            const rect = el.getBoundingClientRect();

            // Calculo simple de "visibilidad" — prioriza centro de pantalla
            const viewportHeight =
              window.innerHeight || document.documentElement.clientHeight;
            const visible = Math.max(
              0,
              Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0),
            );
            const ratio = visible / rect.height;

            if (DEBUG_SCROLLSPY) {
              console.log(`scrollspy check ${key}`, {
                top: rect.top,
                bottom: rect.bottom,
                visible,
                ratio,
              });
            }

            // Preferimos el ratio mayor y que el elemento tenga al menos 10% visible
            if (ratio > bestRatio && ratio > 0.05) {
              bestRatio = ratio;
              bestId = key;
            }
          });

          if (bestId && bestId !== activeTab) {
            if (DEBUG_SCROLLSPY)
              console.log("scroll fallback sets activeTab ->", bestId);
            setActiveTab(bestId);
          }
        });
      };

      // Añadir listener
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);

      // Ejecutar una vez al montar para sincronizar
      onScroll();

      return () => {
        // cleanup
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        if (observer) observer.disconnect();
        if (DEBUG_SCROLLSPY) console.log("Unmounting scrollspy");
      };
    },
    // NOTE: intencionalmente no añadimos 'activeTab' a deps para que el observer no se reinstale constantemente
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      /* solo al montar */
    ],
  );

  // ==================== HANDLERS ========================
  const handleActivitySelection = (activityId) => {
    setSelectedActivities((prev) =>
      prev.includes(activityId)
        ? prev.filter((id) => id !== activityId)
        : [...prev, activityId],
    );
  };

  const filteredClientLeads = (clientLeads ?? []).filter(
    (clientLead) =>
      selectedActivities.length === 0 ||
      (clientLead.clientActivities ?? []).some((activity) =>
        selectedActivities.includes(activity.id),
      ),
  );

  // Preselected activity from the guide: applied once, so switching theme keeps the filter.
  const appliedActivity = useRef(null);
  useEffect(() => {
    const id = guide.selectedActivity;
    if (waiting || !id || appliedActivity.current === id) return;
    appliedActivity.current = id;
    handleActivitySelection(joinedIds.current.get(id) ?? id);
  }, [waiting, guide.selectedActivity]);

  // Sections exist only after the data arrives, so the browser cannot jump to them itself.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!waiting && id) document.getElementById(id)?.scrollIntoView();
  }, [waiting]);

  if (waiting) return <LoadingComponent />;

  const name = currentDestination?.name;
  const country = countryOf(currentDestination);
  const { stay: stayData, evening, extras, actions, extrasFirst, caption, coverPosition, descriptionEs } = readGuide(destination);
  // the evening photo is shown once, in its own section
  const [cover, ...gallery] = (currentDestination?.Images ?? []).filter((img) => img.url !== evening?.photo);
  // the search form stands in for a lodging list the destination does not have
  const place = stayData ? null : stayPlace;
  const hasStay = Boolean(stayData || place);
  const blocks = extras.length > 0 && <GuideExtras extras={extras} businesses={clientLeads} />;
  // flights, the way from the airport, lodging, plus the extras of a destination that puts them ahead of its businesses
  const beforeBusinesses = (
    <>
      {airports.length > 0 && <Flights name={name} airports={airports} />}
      {airports.length > 0 && transfer.place && <Transfers key={destination} name={name} airports={airports} {...transfer} />}
      {transfer.extra?.moving && (
        <Moving name={transfer.place?.baseTown ?? name} moving={transfer.extra.moving} campaign={transfer.extra.campaign} />
      )}
      {tripEntries.includes(destination) && <TripEntry />}
      {stayData && <Stay name={name} stay={stayData} />}
      {place && <StayForm key={destination} name={name} country={country} place={place} />}
      {extrasFirst && blocks}
    </>
  );
  const afterBusinesses = (
    <>
      {evening && <Evening name={name} evening={evening} />}
      {!extrasFirst && blocks}
    </>
  );
  // the database description is in English; the data may bring the Spanish one
  const descriptionValue = { es: descriptionEs, en: currentDestination?.description };
  const description = text(descriptionValue)?.trim();
  const descriptionLang = text.lang(descriptionValue);
  const captionLang = text.lang(caption);
  const [lead, rest] = description ? splitLead(description) : [];
  const count = clientLeads.length;
  const longName = (name?.length ?? 0) > 14;
  const sidePhoto = Boolean(description) && gallery.length === 1;

  const countryName = country && t(`countries.${country}`, { defaultValue: country });
  const hero = cover && video;
  // a vertical video stands beside the head, which then takes the first sentence with it
  const beside = Boolean(hero) && !mobile && hero.vertical;
  const aboutLead = beside ? null : lead;
  const media = hero && (
    <HeroVideo
      key={hero.url}
      url={hero.url}
      photo={cover.url}
      name={name}
      position={coverPosition && { objectPosition: coverPosition }}
      className={
        mobile ? `st-video-m${hero.vertical ? " st-tall" : ""}` : beside ? "st-video-tall" : darkMode ? "st-video-top" : "st-video-hero"
      }
      caption={text(caption)}
      captionClass={beside ? "st-caption" : "st-w st-caption"}
      captionLang={captionLang}
      onFail={dropVideo}
    />
  );
  // the same box as HeroVideo, with the photo, until the video is there (or if it never is)
  const room = !media && reserve && listed && cover && (
    <div className="st-video-wrap">
      <div className={`st-video st-video-m${listed.vertical ? " st-tall" : ""}`}>
        <img src={cover.url} alt={name} style={coverPosition && { objectPosition: coverPosition }} />
      </div>
      {text(caption) && <p className="st-w st-caption" lang={captionLang}>{text(caption)}</p>}
    </div>
  );
  const videoHead = (hero || room) && (
    <VideoHead
      className={mobile ? "st-w st-head st-videohead" : "st-split-text"}
      crumb={!mobile && `${t("destination.crumb")}${countryName ? ` / ${countryName}` : ""}`}
      name={name}
      meta={{ country: countryName, stayCount: stayData?.count, count, actions }}
      first={!mobile && lead}
      firstLang={descriptionLang}
      actions={actions}
      hasStay={hasStay}
    >
      {count > 0 && (
        <a className="st-btn" href="#providers">
          {darkMode ? t("destination.choose") : t("destination.seeBusinesses", { count })}
        </a>
      )}
    </VideoHead>
  );
  const split = beside && (
    <div className="st-w st-split">
      {videoHead}
      {media}
    </div>
  );

  const filter = (
    <DestinationFilter
      activities={activities}
      storeActivities={storeActivities}
      handleActivitySelection={handleActivitySelection}
      selectedActivities={selectedActivities}
    />
  );
  // the same service sections in both layouts
  const serviceSections = (
    <>
      {/* TAB NAV STICKY */}
      {services.length > 0 && (
        <div className="st-tabs">
          <div className="st-w">
            {[
              { id: "recommends", label: t("destination.tabRecommends") },
              { id: "trending", label: t("destination.tabTrending") },
              { id: "community", label: t("destination.tabCommunity") },
              { id: "services", label: t("destination.tabServices") },
              { id: "providers", label: t("destination.tabProviders") },
            ].filter((tab) => !emptiedTabs.includes(tab.id)).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-current={activeTab === tab.id}
                onClick={() =>
                  sectionRefs.current[tab.id]?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  })
                }
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SECCIONES - asignamos refs con callbacks */}
      {ads.length > 0 && (
        <section id="recommends" ref={setSectionRef("recommends")} className="st-w st-sec">
          <h2 className="st-t st-h2">{t("destination.recommends")}</h2>
          <div className="hidden lg:grid grid-cols-4 gap-2">
            {ads.slice(0, 4).map((service, index) => (
              <ServiceCard item={service} key={index} />
            ))}
          </div>
          <div className="block lg:hidden">
            <ServiceSlide services={ads} />
          </div>
        </section>
      )}

      {mostViewed.length > 0 && (
        <section id="trending" ref={setSectionRef("trending")} className="st-w st-sec">
          <h2 className="st-t st-h2">{t("destination.trending")}</h2>
          <div className="hidden lg:grid grid-cols-4 gap-2">
            {mostViewed.slice(0, 4).map((service, index) => (
              <ServiceCard item={service} key={index} />
            ))}
          </div>
          <div className="block lg:hidden">
            <ServiceSlide services={services} />
          </div>
        </section>
      )}
      {bestScored && (
        <section id="community" ref={setSectionRef("community")} className="st-w st-sec">
          <h2 className="st-t st-h2">{t("destination.community")}</h2>
          <div className="st-community">
            <div>
              <img src={bestScored.Images ? bestScored.Images[0]?.url : ""} alt={t("destination.bestScored")} />
              <Link to={`/service/${bestScored.id}`}>
                <h4 className="st-link font-bold py-2">{bestScored.name}</h4>
              </Link>
              <p>{t("destination.averageScore")}: {bestScored.averageScore}</p>
              <p>{t("destination.difficulty")}: {bestScored.difficulty}</p>
              <p>{t("destination.duration")}: {bestScored.duration}</p>
              <p>{t("destination.price")}: U$D {bestScored.price}</p>
            </div>
            <div>
              <p>{bestScored.description}</p>
              <Link to={`/service/${bestScored.id}`} className="st-btn">
                {t("destination.buy")}
              </Link>
            </div>
          </div>
        </section>
      )}
      {services.length !== 0 && (
        <section id="services" ref={setSectionRef("services")} className="st-w st-sec">
          <h2 className="st-t st-h2">{t("destination.allServices")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 place-items-center">
            {services.map((service) => (
              <div key={service.id} className="w-full flex justify-center self-start h-full">
                <ServiceCard item={service} />
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );

  return (
    <div className="st-dest" data-tema={darkMode ? "noche" : "nieve"}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap"
      />
      <Header />

      <main>
        {darkMode ? (
          <NocheView
            name={name}
            country={countryName}
            media={media || room}
            split={split}
            cover={cover}
            gallery={gallery}
            description={beside && lead ? rest : description}
            descriptionLang={descriptionLang}
            allBusinesses={clientLeads}
            businesses={filteredClientLeads}
            storeActivities={storeActivities}
            filter={filter}
            filterActive={selectedActivities.length > 0}
            clearFilter={() => setSelectedActivities([])}
            serviceSections={serviceSections}
            sectionRef={setSectionRef("providers")}
            before={beforeBusinesses}
            stayCount={stayData?.count}
            hasStay={hasStay}
            after={afterBusinesses}
            actions={actions}
            caption={text(caption)}
            captionLang={captionLang}
            coverPosition={coverPosition}
          />
        ) : (
          <>
            {split || (
              <>
                {(hero || room) && mobile ? (
                  videoHead
                ) : (
                  <div
                    className={`st-w st-head${longName ? " st-long" : ""}${actions.length ? " st-acted" : ""}`}
                    style={{ "--len": name?.length }}
                  >
                    <div>
                      <p className="st-crumb">
                        {t("destination.crumb")}
                        {country && ` / ${t(`countries.${country}`, { defaultValue: country })}`}
                      </p>
                      <h1 className="st-t">{name}</h1>
                      {stayData && <p className="st-count">{staysLine(t, stayData.count, count)}</p>}
                      {/* the buttons of the data take the place of "see the businesses" */}
                      {!stayData && actions.length > 0 && count > 0 && (
                        <p className="st-count">
                          <a href="#providers">{t("destination.businessCount", { count })}</a>
                        </p>
                      )}
                    </div>
                    <HeadActions actions={actions} hasStay={hasStay}>
                      {count > 0 && (
                        <a className="st-btn" href="#providers">
                          {t("destination.seeBusinesses", { count })}
                        </a>
                      )}
                    </HeadActions>
                  </div>
                )}

                {media || room || (
                  <>
                  {cover && (
                    <img
                      className={caption ? "st-hero st-captioned" : "st-hero"}
                      style={coverPosition && { objectPosition: coverPosition }}
                      src={cover.url}
                      alt={name}
                    />
                  )}
                  {cover && caption && <p className="st-w st-caption" lang={captionLang}>{text(caption)}</p>}
                  </>
                )}
              </>
            )}

            {(aboutLead || rest || sidePhoto) && (
              <section className={`st-w st-about${sidePhoto ? ` st-side${aboutLead && rest ? " st-three" : ""}` : ""}`}>
                {aboutLead && <p className="st-t st-lead" lang={descriptionLang}>{aboutLead}</p>}
                {rest && <p className="st-rest" lang={descriptionLang}>{rest}</p>}
                {sidePhoto && <img src={gallery[0].url} alt={`${name} 2`} />}
              </section>
            )}

            {gallery.length > 0 && !sidePhoto && (
              <div className="st-w st-gal">
                {gallery.map((img, index) => (
                  <img key={img.url} src={img.url} alt={`${name} ${index + 2}`} loading="lazy" />
                ))}
              </div>
            )}

            {beforeBusinesses}

            {serviceSections}

            <section id="providers" ref={setSectionRef("providers")} className="st-w st-biz">
              <h2 className="st-t st-h2 st-fit" style={{ "--chars": t("destination.whoWaits", { name }).length }}>
                {t("destination.whoWaits", { name })}
              </h2>
              {count === 0 ? (
                <div className="st-empty">
                  <p>{t("destination.noBusinesses", { name })}</p>
                  <Link to="/stores/register" className="st-btn">
                    {t("destination.register")}
                  </Link>
                </div>
              ) : (
                <>
                  <p className="st-sub">{t("destination.summary", { count })}</p>
                  {filter}
                  {filteredClientLeads.length === 0 ? (
                    <div className="st-empty">
                      <p>{t("destination.noResults")}</p>
                      <button type="button" className="st-btn" onClick={() => setSelectedActivities([])}>
                        {t("destination.clearFilter")}
                      </button>
                    </div>
                  ) : (
                    <BusinessGroups businesses={filteredClientLeads} storeActivities={storeActivities} />
                  )}
                </>
              )}
            </section>

            {afterBusinesses}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default DestinationGuide;
