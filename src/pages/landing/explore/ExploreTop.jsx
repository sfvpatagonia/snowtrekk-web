import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import videoService from "@/services/video";
import { getDestinationById, getFeaturedDestination } from "@/services/destinations";
import { countryOf } from "@/pages/destination/groupBusinesses";
import VideoStage from "./VideoStage";
import ServicesPanel from "./ServicesPanel";
import { buildPlaylist, step } from "./playlist";

const SEEN_KEY = "st_seen_destinations";

const readSeen = () => {
  try {
    const ids = JSON.parse(localStorage.getItem(SEEN_KEY));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};

export default function ExploreTop({ onSeenChange, onReady }) {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const destino = searchParams.get("destino");
  const [data, setData] = useState(null);
  const [details, setDetails] = useState({}); // id -> destination from the API
  const [current, setCurrent] = useState(null); // { id, n: video number within the destination }
  const [open, setOpen] = useState({});
  const [seen, setSeen] = useState(readSeen);
  const [arrowed, setArrowed] = useState(0); // arrow presses; 0 after any other change
  const panelRef = useRef(null);
  const railRef = useRef(null);
  const requested = useRef(new Set());

  useEffect(() => {
    Promise.all([
      videoService.getAllVideos(),
      getFeaturedDestination(),
    ]).then(([videos, featured]) =>
      setData(buildPlaylist(videos?.videos, featured?.body?.destinations)),
    );
  }, []);

  useEffect(() => {
    if (destino) setCurrent((prev) => (prev?.id === destino ? prev : { id: destino, n: 0 }));
  }, [destino]);

  const known = (id) => details[id] ?? data?.byId[id];
  // an unknown ?destino= (or one that no longer exists) falls back to the first one
  const fallbackId = data?.playlist[0]?.idDestination ?? data?.destinations[0]?.id;
  const id = current && details[current.id] !== null ? current.id : fallbackId;

  const wanted = [id, ...seen.slice(0, 6)].filter(Boolean).join();
  useEffect(() => {
    wanted.split(",").forEach((key) => {
      if (!key || requested.current.has(key)) return;
      requested.current.add(key);
      getDestinationById(encodeURIComponent(key)).then((result) => {
        const destination = result?.body?.destination;
        // a network error stays unknown; "not found" becomes null
        if (destination) setDetails((prev) => ({ ...prev, [key]: destination }));
        else if (result?.message !== "Network error") setDetails((prev) => ({ ...prev, [key]: null }));
      });
    });
  }, [wanted]);

  useEffect(() => onSeenChange(seen.length > 0), [seen.length, onSeenChange]);

  // after an arrow, show the destination in "more destinations" without moving the page
  useEffect(() => {
    const rail = railRef.current;
    const item = arrowed && rail?.querySelector("[aria-current]");
    if (!item) return;
    const view = rail.getBoundingClientRect();
    const box = item.getBoundingClientRect();
    if (box.left < view.left || box.right > view.right) rail.scrollBy({ left: box.left - view.left - 6, behavior: "smooth" });
  }, [arrowed, id]);

  if (!data || !id) {
    return (
      <section className="x-wrap x-main">
        <div className="x-video" aria-busy={!data} />
      </section>
    );
  }

  const destination = known(id);
  const name = destination?.name ?? "";
  const photoOf = (key) => known(key)?.Images?.[0]?.url ?? data.byId[key]?.Images?.[0]?.url;
  const videos = data.videos[id] ?? [];
  const video = videos[(current?.id === id ? current.n : 0) % videos.length];
  const at = data.playlist.indexOf(video);
  const next = video ? step(data.playlist, video, 1) : null;
  const openKey = open.id === id ? open.key : null;

  const show = (target) => setCurrent({ id: target.idDestination, n: data.videos[target.idDestination].indexOf(target) });

  const choose = (key) => {
    setArrowed(0);
    setCurrent({ id: key, n: 0 });
    setOpen({});
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        params.set("destino", key);
        return params;
      },
      { replace: true },
    );
  };

  const goNext = () => {
    if (!next) return;
    setArrowed(0);
    show(next);
  };

  const goStep = (direction) => {
    setArrowed((count) => count + 1);
    show(step(data.playlist, video, direction));
  };

  const insidePanel = () => {
    const panel = panelRef.current;
    if (!panel) return false;
    const pointed = window.matchMedia("(hover: hover)").matches && panel.matches(":hover");
    const focused = panel.contains(document.activeElement) && document.activeElement.matches(":focus-visible");
    return Boolean(openKey) || pointed || focused;
  };

  const markSeen = () => {
    const ids = [id, ...seen.filter((key) => key !== id)].slice(0, 30);
    setSeen(ids);
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
    } catch {
      /* blocked: remembered until the page closes */
    }
  };

  const scrollRail = (direction) =>
    railRef.current.scrollBy({ left: direction * railRef.current.clientWidth, behavior: "smooth" });

  return (
    <>
      <section className="x-wrap x-main">
        <VideoStage
          url={video?.url}
          size={video}
          nextUrl={next?.url}
          photo={photoOf(id)}
          name={name}
          shouldRepeat={insidePanel}
          onNext={data.playlist.length > 1 ? goNext : () => {}}
          total={data.playlist.length}
          position={at + 1}
          onStep={goStep}
          announce={arrowed > 0}
        />
        <ServicesPanel
          id={id}
          name={name}
          country={countryOf(details[id])}
          panelRef={panelRef}
          openKey={openKey}
          onToggle={(key) => setOpen(key === openKey ? {} : { id, key })}
          onOpen={markSeen}
          onReady={onReady}
        />
      </section>

      <section className="x-wrap x-more" aria-labelledby="x-more-title">
        <div className="x-more-head">
          <h2 id="x-more-title" className="st-t">{t("explore.more")}</h2>
          <div className="x-arrows">
            <button type="button" onClick={() => scrollRail(-1)} aria-label={t("explore.previous")}>
              <ChevronLeftIcon />
            </button>
            <button type="button" onClick={() => scrollRail(1)} aria-label={t("explore.next")}>
              <ChevronRightIcon />
            </button>
          </div>
        </div>
        <ul className="x-rail" ref={railRef}>
          {data.destinations.map((item) => (
            <li key={item.id}>
              <button type="button" aria-current={item.id === id || undefined} onClick={() => choose(item.id)}>
                {item.Images?.[0]?.url ? <img src={item.Images[0].url} alt="" loading="lazy" /> : <span className="x-nothumb" />}
                <b>{item.name}</b>
                <small>
                  {item.id === id ? t("explore.watching") : seen.includes(item.id) ? t("explore.seen") : ""}
                </small>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {seen.length > 0 && (
        <nav className="x-seen" aria-label={t("explore.seenBar")}>
          <span>{t("explore.seenBar")}</span>
          <ul>
            {seen.slice(0, 6).filter((key) => known(key)).map((key) => (
              <li key={key}>
                {/* eslint-disable-next-line react/jsx-no-target-blank -- internal page: noopener is enough */}
                <a href={`/destination/${key}`} target="_blank" rel="noopener">
                  {photoOf(key) && <img src={photoOf(key)} alt="" />}
                  {known(key).name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
