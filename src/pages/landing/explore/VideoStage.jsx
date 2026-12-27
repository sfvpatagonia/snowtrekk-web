import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import logo from "@/assets/logoST.png";

const START_LIMIT = 8000;

// The photo of the place is always underneath: no frame is ever black or empty.
export default function VideoStage({ url, nextUrl, photo, name, shouldRepeat, onNext }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const wantsPlay = useRef(false);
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

  useEffect(() => {
    wantsPlay.current = false;
    if (url && !reduced && !document.hidden) play();
    else if (url && !reduced) wantsPlay.current = true;
  }, [url, reduced, play]);

  useEffect(() => {
    const onVisibility = () => {
      setHidden(document.hidden);
      const el = ref.current;
      if (!el) return;
      if (document.hidden) el.pause();
      else if (wantsPlay.current && !el.ended) play();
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

  const playable = Boolean(url) && !current.failed;
  const visible = playable && current.ready;
  const vertical = playable && current.ratio < 1;
  const contain = current.ratio && (current.ratio < 1.6 || current.ratio > 1.95);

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
          onPlaying={() => patch({ ready: true, blocked: false })}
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
        <button type="button" className="x-play" onClick={play} aria-label={t("explore.play")}>
          <PlayArrowIcon fontSize="large" />
        </button>
      )}
      {visible && (
        <div className="x-bar">
          <i style={{ width: `${Math.min(current.progress ?? 0, 1) * 100}%` }} />
        </div>
      )}
      {nextUrl && nextUrl !== url && <video key={nextUrl} src={nextUrl} preload="metadata" muted hidden />}
    </div>
  );
}
