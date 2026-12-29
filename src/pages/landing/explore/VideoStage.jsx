import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import logo from "@/assets/logoST.png";

const START_LIMIT = 8000;
const FAILED_PHOTO_TIME = 6000;

// The photo of the place is always underneath: no frame is ever black or empty.
export default function VideoStage({ url, nextUrl, photo, name, shouldRepeat, onNext, total, position, onStep, announce }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const wantsPlay = useRef(false);
  const askedToPlay = useRef(false); // pressed play under reduced motion
  const failedInARow = useRef(new Set());
  const advance = useRef({});
  advance.current = { shouldRepeat, onNext };
  const [reduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [hidden, setHidden] = useState(() => document.hidden);
  const [muted, setMuted] = useState(true);
  const [state, setState] = useState({ url: null });
  const current = state.url === url ? state : {};
  const patch = useCallback(
    (changes) => setState((prev) => ({ ...(prev.url === url ? prev : {}), ...changes, url })),
    [url],
  );

  const play = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    wantsPlay.current = true;
    const refused = (error) => {
      if (error.name !== "NotAllowedError") return; // interrupted by a new source or a pause
      if (el.muted) return patch({ blocked: true });
      el.muted = true; // sound not allowed for this one: go on without it
      setMuted(true);
      el.play().catch(() => patch({ blocked: true }));
    };
    el.play()?.catch(refused);
  }, [patch]);

  // the search results pause the video; it goes on when they close
  const searching = useRef(false);
  useEffect(() => {
    const onSearch = ({ detail }) => {
      searching.current = detail;
      const el = ref.current;
      if (!el) return;
      if (detail) el.pause();
      else if (wantsPlay.current && !el.ended) play();
    };
    window.addEventListener("st-search", onSearch);
    return () => window.removeEventListener("st-search", onSearch);
  }, [play]);

  useEffect(() => {
    // a video seen before starts over: nothing of its last visit still holds
    setState({ url: null });
    wantsPlay.current = false;
    if (url && !reduced && !document.hidden && !searching.current) play();
    else if (url && !reduced) wantsPlay.current = true;
  }, [url, reduced, play]);

  useEffect(() => {
    const onVisibility = () => {
      setHidden(document.hidden);
      const el = ref.current;
      if (!el) return;
      if (document.hidden) el.pause();
      else if (wantsPlay.current && !el.ended && !searching.current) play();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [play]);

  useEffect(() => {
    if (!url || reduced || hidden || current.ready || current.failed || current.blocked) return;
    const timer = setTimeout(() => {
      wantsPlay.current = false;
      ref.current?.pause();
      patch({ failed: true });
    }, START_LIMIT);
    return () => clearTimeout(timer);
  }, [url, reduced, hidden, current.ready, current.failed, current.blocked, patch]);

  // A failed video: its photo for a while, then on to the next one. If all of
  // them fail, stay on the photo. "Repeat" situations just wait.
  useEffect(() => {
    if (!current.failed || hidden || (reduced && !askedToPlay.current)) return;
    failedInARow.current.add(url);
    if (failedInARow.current.size >= total) return;
    const timer = setInterval(() => {
      if (advance.current.shouldRepeat()) return;
      clearInterval(timer);
      advance.current.onNext();
    }, FAILED_PHOTO_TIME);
    return () => clearInterval(timer);
  }, [url, current.failed, hidden, reduced, total]);

  const playable = Boolean(url) && !current.failed;
  const visible = playable && current.ready;
  const vertical = playable && current.ratio < 1;
  const contain = current.ratio && (current.ratio < 1.6 || current.ratio > 1.95);
  const count = total > 1 && position > 0 ? t("explore.videoOf", { n: position, total }) : null;

  return (
    <div className={vertical ? "x-video x-vert" : "x-video"}>
      <img
        key={photo ?? "logo"}
        className={photo ? (contain && visible ? "x-photo x-blur" : "x-photo") : "x-photo x-nophoto"}
        src={photo ?? logo}
        alt={visible ? "" : name}
      />
      {url && (
        <video
          ref={ref}
          className={contain ? "x-player x-contain" : "x-player"}
          style={{ opacity: visible ? 1 : 0 }}
          src={url}
          poster={photo}
          muted={muted}
          playsInline
          preload={reduced ? "metadata" : "auto"}
          aria-label={name}
          onLoadedMetadata={(e) =>
            patch({ ratio: e.currentTarget.videoWidth / e.currentTarget.videoHeight || undefined })
          }
          onPlaying={() => {
            failedInARow.current.clear();
            patch({ ready: true, blocked: false });
          }}
          onTimeUpdate={(e) =>
            patch({ progress: e.currentTarget.currentTime / e.currentTarget.duration || 0 })
          }
          onError={() => patch({ failed: true })}
          onEnded={() => {
            if (shouldRepeat()) {
              ref.current.currentTime = 0;
              play();
            } else onNext();
          }}
        />
      )}
      {playable && (
        <button
          type="button"
          className="x-sound"
          onClick={() => {
            ref.current.muted = !muted;
            setMuted(!muted);
          }}
          aria-label={muted ? undefined : t("explore.soundOff")}
        >
          {muted ? <VolumeOffIcon fontSize="small" /> : <VolumeUpIcon fontSize="small" />}
          {muted && t("explore.soundOn")}
        </button>
      )}
      {playable && !current.ready && (reduced || current.blocked) && (
        <button type="button" className="x-play"
          onClick={() => {
            askedToPlay.current = true;
            play();
          }} aria-label={t("explore.play")}>
          <PlayArrowIcon fontSize="large" />
        </button>
      )}
      {visible && (
        <div className="x-bar">
          <i style={{ width: `${Math.min(current.progress ?? 0, 1) * 100}%` }} />
        </div>
      )}
      {total > 1 && (
        <>
          <button type="button" className="x-step x-prev" onClick={() => onStep(-1)} aria-label={t("explore.previousVideo")}>
            <ChevronLeftIcon />
          </button>
          <button type="button" className="x-step x-next" onClick={() => onStep(1)} aria-label={t("explore.nextVideo")}>
            <ChevronRightIcon />
          </button>
        </>
      )}
      {count && (
        <p className="x-count">
          <span aria-hidden="true">
            {position} / {total}
          </span>
          <span className="x-sr">{count}</span>
        </p>
      )}
      {/* spoken only after an arrow, never on the automatic advance */}
      <p className="x-sr" aria-live="polite">
        {announce && count ? `${count}, ${name}` : ""}
      </p>
      {nextUrl && nextUrl !== url && <video key={nextUrl} src={nextUrl} preload="metadata" muted hidden />}
    </div>
  );
}
