import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import useAutoVideo from "@/components/useAutoVideo";

// The video at the top of a destination, over its photo. `caption` describes the photo,
// so it shows only while the photo is what is seen.
export default function HeroVideo({ url, photo, name, position, className, caption, captionClass, captionLang, onFail }) {
  const { t } = useTranslation();
  const boxRef = useRef(null);
  const [away, setAway] = useState(false);
  // no start limit: once the video has taken the photo's place, slowness does not move the page back
  const { ref, muted, current, patch, play, pause, toggleSound } = useAutoVideo(url, { saveData: true, away, startLimit: 0 });

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting));
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (current.failed) onFail();
  }, [current.failed, onFail]);

  const started = Boolean(current.ready);
  const soundLabel = t(muted ? "explore.soundOn" : "explore.soundOff");

  return (
    <div className="st-video-wrap">
      <div ref={boxRef} className={`st-video ${className}`}>
        <img src={photo} alt={started ? "" : name} style={position} />
        <video
          ref={ref}
          src={url}
          muted={muted}
          loop
          playsInline
          preload="metadata"
          aria-label={name}
          style={{ opacity: started ? 1 : 0 }}
          onPlaying={() => patch({ ready: true, blocked: false, playing: true })}
          onPause={() => patch({ playing: false })}
          onError={() => patch({ failed: true })}
        />
        <div className="st-video-buttons">
          <button type="button" onClick={current.playing ? pause : play} aria-label={t(current.playing ? "destination.pauseVideo" : "explore.play")}>
            {current.playing ? <PauseIcon fontSize="small" /> : <PlayArrowIcon fontSize="small" />}
          </button>
          {started && (
            <button type="button" onClick={toggleSound} aria-label={soundLabel}>
              {muted ? <VolumeOffIcon fontSize="small" /> : <VolumeUpIcon fontSize="small" />}
              {muted && <span>{soundLabel}</span>}
            </button>
          )}
        </div>
      </div>
      {caption && !started && <p className={captionClass} lang={captionLang}>{caption}</p>}
    </div>
  );
}
