import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import logo from "@/assets/logoST.png";
import useAutoVideo from "@/components/useAutoVideo";

const FAILED_PHOTO_TIME = 6000;

// The photo of the place is always underneath: no frame is ever black or empty.
export default function VideoStage({ url, size, nextUrl, photo, name, shouldRepeat, onNext, total, position, onStep, announce }) {
  const { t } = useTranslation();
  const askedToPlay = useRef(false); // pressed play under reduced motion
  const failedInARow = useRef(new Set());
  const advance = useRef({});
  advance.current = { shouldRepeat, onNext };
  const { ref, reduced, hidden, muted, current, patch, play, toggleSound } = useAutoVideo(url);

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
  // the saved size gives the box its shape before the file answers
  const ratio = current.ratio ?? (size?.width / size?.height || undefined);
  const vertical = playable && ratio < 1;
  const contain = ratio && (ratio < 1.6 || ratio > 1.95);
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
          onClick={toggleSound}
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
