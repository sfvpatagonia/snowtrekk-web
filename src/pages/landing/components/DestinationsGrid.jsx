import { useEffect, useMemo } from "react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PlaceCard from "./PlaceCard";
import { getFeaturedDestination } from "../../../services/destinations";
import Reveal from "../../../components/RevealWrapper";

export default function DestinationsGrid({ setDestinationOnSpotlight }) {
  const { t } = useTranslation();
  const [destinations, setDestinations] = useState([]);
  const [searchParams] = useSearchParams();
  const destino = searchParams.get("destino");

  // Same accent (green-700) MomentsCarousel already uses to mark the
  // active thumbnail — reused here instead of inventing a new "selected" color.
  const orderedDestinations = useMemo(() => {
    if (!destino) return destinations;
    const index = destinations.findIndex((d) => d.id === destino);
    if (index === -1) return destinations;
    const reordered = [...destinations];
    const [selected] = reordered.splice(index, 1);
    reordered.unshift(selected);
    return reordered;
  }, [destinations, destino]);

  useEffect(() => {
    getFeaturedDestination()
      .then((data) => {
        const featuredDestinations = data?.body?.destinations;
        const safeDestinations = Array.isArray(featuredDestinations) ? featuredDestinations : [];

        setDestinations(safeDestinations);
        setDestinationOnSpotlight(
          safeDestinations.find((destination) => destination.name === "El ChaltÃ©n") || null
        );
      })
      .catch(() => {
        setDestinations([]);
        setDestinationOnSpotlight(null);
      });
  }, [setDestinationOnSpotlight]);

  return (
    <section className="flex flex-col gap-2 py-6">
      <div className="flex w-full flex-col bg-[var(--soft)] rounded-lg p-4 ">
        <h2 className="text-center text-2xl font-bold uppercase">
          {t("explore.destinationsTitle")}
        </h2>
        <p className="font-bold text-center text-[var(--tx2)]">
          {t("explore.destinationsSubtitle")}
        </p>
      </div>

      <div className="flex flex-wrap justify-center sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 pt-2 pb-12 px-2 sm:px-20 mx-auto">
        {orderedDestinations.map((destination) => (
          <Reveal
            key={destination.id}
            classname={destination.id === destino ? "ring-2 ring-green-700 rounded-lg" : undefined}
          >
            <PlaceCard place={destination} />
          </Reveal>
        ))}
      </div>
      <Reveal>
        <div className="flex px-20 justify-end">
          {/* <button className="button">See All Destinations</button> */}
        </div>
      </Reveal>
    </section>
  );
}

