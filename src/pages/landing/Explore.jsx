import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import Footer from "@/components/footer/Footer";
import service from "@/services/service";
import ServiceCard from "@/components/ServiceCard";
import Reveal from "../../components/RevealWrapper";
import ActivitiesGuide from "./components/ActivitiesGuide";
import LearnAbout from "./components/LearnAbout";
import DestinationsGrid from "./components/DestinationsGrid";
import ExploreHeader from "./explore/ExploreHeader";
import ExploreTop from "./explore/ExploreTop";
import "../destination/destination.css";
import "./explore/explore.css";

// A featured service is only shown if its photo actually loads.
const withPhoto = (svc) =>
  new Promise((resolve) => {
    const url = svc.Images?.[0]?.url;
    if (!url) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(svc);
    img.onerror = () => resolve(null);
    img.src = url;
  });

const Explore = () => {
  const { t } = useTranslation();
  const [services, setServices] = useState([]);
  const [destinationOnSpotlight, setDestinationOnSpotlight] = useState(null);
  const [hasSeen, setHasSeen] = useState(false);
  // what is below the video waits, unseen, until the top has its final height
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const darkMode = useSelector((state) => state.theme.darkMode);
  const [searchParams] = useSearchParams();
  const destino = searchParams.get("destino");
  const onSeenChange = useCallback((value) => setHasSeen(value), []);

  // a slow or failing top never keeps the rest hidden
  useEffect(() => {
    const limit = setTimeout(onReady, 8000);
    return () => clearTimeout(limit);
  }, [onReady]);

  useEffect(() => {
    let cancelled = false;
    const request = destino
      ? service.getServicesByDestinationId(destino)
      : service.getFeaturedServices();

    request
      .then((data) => {
        // getServicesByDestination 404s (no `body`) when a destination has
        // zero services — same empty-state shape as a genuinely empty list.
        const featuredServices = data?.body?.services;
        const list = Array.isArray(featuredServices) ? featuredServices : [];
        return Promise.all(list.map(withPhoto)).then((shown) => {
          if (!cancelled) setServices(shown.filter(Boolean));
        });
      })
      .catch(() => {
        if (!cancelled) setServices([]);
      });
    return () => {
      cancelled = true;
    };
  }, [destino]);

  return (
    <div className={`st-explore${hasSeen ? " x-has-seen" : ""}${ready ? "" : " x-loading"}`} data-tema={darkMode ? "noche" : "nieve"}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap"
      />
      <ExploreHeader />

      <main>
        <ExploreTop onSeenChange={onSeenChange} onReady={onReady} />
        <div className="x-wrap x-below">
          {services.length > 0 && (
            <Reveal>
              <section className="flex flex-col gap-6 py-6">
                <h2 className="text-center text-2xl font-bold uppercase">{t("explore.servicesTitle")}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 place-items-center py-2">
                  {services.map((svc) => (
                    <div
                      key={svc.id}
                      id={`service-shop-${svc.idShop}`}
                      className="w-full flex justify-center self-start h-full"
                    >
                      <Reveal>
                        <ServiceCard item={svc} />
                      </Reveal>
                    </div>
                  ))}
                </div>
              </section>
            </Reveal>
          )}
          <Reveal>
            <DestinationsGrid setDestinationOnSpotlight={setDestinationOnSpotlight} />
          </Reveal>
          <Reveal>
            {destinationOnSpotlight && <LearnAbout destination={destinationOnSpotlight} />}
          </Reveal>
          <Reveal>
            <ActivitiesGuide />
          </Reveal>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Explore;
