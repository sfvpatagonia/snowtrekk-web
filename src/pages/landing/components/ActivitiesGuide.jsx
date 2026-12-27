import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import activitiesAPI from "@/services/activities";
import Reveal from "../../../components/RevealWrapper";

export default function ActivitiesGuide() {
  const { t } = useTranslation();
  const nameOf = (activity) => t(`activities.${activity.name}`, { defaultValue: activity.name });
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    activitiesAPI
      .getFeaturedActivities()
      .then((data) => {
        const featuredActivities = data?.body?.activities;
        setActivities(Array.isArray(featuredActivities) ? featuredActivities : []);
      })
      .catch(() => {
        setActivities([]);
      });
  }, []);

  return (
    <section className="rounded-lg">
      <div className="flex w-full flex-col  p-4 ">
        <h2 className="text-center text-2xl font-bold uppercase">
          {t("explore.activitiesTitle")}
        </h2>
        <p className="font-bold text-center text-[var(--tx2)]">{t("explore.activitiesSubtitle")}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3  lg:grid-cols-5 w-full justify-center gap-6 px-4 sm:px-20">
        {activities.map((activity, index) => (
          <Reveal key={index}>
            <Link
              key={activity.id}
              to={`/activity/${activity.id}`}
              className="group flex flex-col w-full items-center text-center 
            font-bold transition-all duration-300 ease-in-out"
            >
              <div
                className="rounded-full overflow-hidden border-3 border-transparent 
              transition-all duration-300 ease-in-out 
              group-hover:border-green-700"
              >
                <img
                  src={activity.Images?.[0]?.url}
                  alt={nameOf(activity)}
                  className="w-full aspect-square object-cover rounded-full 
                transition-transform duration-300 ease-in-out 
                group-hover:scale-120"
                />
              </div>
              <p
                className="mt-2 transition-colors duration-300 ease-in-out 
              group-hover:underline"
              >
                {nameOf(activity)}
              </p>
            </Link>
          </Reveal>
        ))}
      </div>
      <Reveal>
        <div className="flex px-20 py-6 justify-end">
          {/* <button className="button">See All Activities</button> */}
        </div>
      </Reveal>
    </section>
  );
}

