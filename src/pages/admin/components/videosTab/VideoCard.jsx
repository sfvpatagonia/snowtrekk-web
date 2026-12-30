import { useEffect, useRef, useState } from "react";
import videoService from "@/services/video";
import PlacementSwitches from "./PlacementSwitches";
import { addJob, facts } from "./uploads";

const clock = (seconds) =>
  `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;
const fileName = (url) => decodeURIComponent(url.split("/").pop()).replace(/^\d+-/, "");

// true once the element is close to the screen; before that nothing is downloaded
function useNear() {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setNear(true),
      { rootMargin: "300px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, near];
}

export default function VideoCard({ video, destination, position, visibleCount, onPageNow, recent, change, onMove }) {
  const [ref, near] = useNear();
  const [duration, setDuration] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const picker = useRef(null);
  const known = facts[video.url];
  const stored = video.description || "";
  const name = fileName(video.url);
  const visible = video.videoOrder !== 0;

  const save = async (request) => {
    setSaving(true);
    const ok = await change(request);
    setSaving(false);
    return ok;
  };

  const replace = (file) =>
    addJob({ destinationId: destination.id, videoId: video.id, file, name: file.name });
  const repair = () =>
    addJob({ destinationId: destination.id, videoId: video.id, repair: true, name });
  const remove = () => {
    const which = visible ? `el video ${position} ("${stored || name}")` : `el video oculto "${stored || name}"`;
    if (window.confirm(`¿Borrar ${which} de ${destination.name}? No se puede deshacer desde el Admin.`))
      save(() => videoService.deleteVideo(video.id));
  };

  const info = [
    duration && clock(duration),
    known?.bytes && `${(known.bytes / 1024 / 1024).toFixed(1)} MB`,
    video.width && `${video.width}×${video.height}`,
  ].filter(Boolean);

  return (
    <li ref={ref} className="flex min-w-0 flex-col gap-2 overflow-hidden rounded bg-main-50 pb-3 shadow dark:bg-main-950" data-video={video.id}>
      <video
        src={near ? video.url : undefined}
        preload="metadata"
        controls
        playsInline
        aria-label={`Vista previa: ${stored || name}`}
        className="h-64 w-full bg-black object-contain"
        onLoadedMetadata={(e) => setDuration(e.target.duration)}
      />
      <div className="flex flex-col gap-2 px-3">
        {recent && (
          <p className="self-start rounded bg-sky-100 px-2 py-1 text-xs font-bold text-sky-900 dark:bg-sky-950 dark:text-sky-200">
            {recent}
          </p>
        )}
        {onPageNow && (
          <p className="rounded bg-green-100 px-2 py-1 text-xs font-bold text-green-900 dark:bg-green-950 dark:text-green-200">
            Es el que se ve arriba en la página
          </p>
        )}
        {known?.slow && (
          <p className="rounded bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            Tarda en arrancar
          </p>
        )}
        <p className="text-xs opacity-70">
          {[visible ? `Puesto ${position}` : "Oculto", ...info].join(" · ")}
        </p>

        <label className="flex flex-col gap-1 text-xs">
          Descripción
          <textarea
            rows={2}
            value={draft ?? stored}
            onChange={(e) => setDraft(e.target.value)}
            className="rounded bg-main-100 p-2 text-sm dark:bg-main-900"
          />
        </label>
        {draft !== null && draft !== stored && (
          <button
            type="button"
            className="button self-start text-xs"
            disabled={saving}
            onClick={async () => {
              if (await save(() => videoService.updateVideo(video.id, { description: draft }))) setDraft(null);
            }}
          >
            Guardar descripción
          </button>
        )}

        <PlacementSwitches
          value={{ inCarousel: video.inCarousel !== false, onPage: video.onPage === true }}
          disabled={saving}
          onChange={(field, on) => save(() => videoService.updateVideo(video.id, { [field]: on }))}
        />

        <div className="flex flex-wrap gap-2">
          {visible && (
            <>
              {/* aria-disabled keeps the keyboard focus on the button */}
              <button type="button" className="button text-xs aria-disabled:opacity-40" aria-disabled={position === 1} onClick={() => position > 1 && onMove(video.id, -1)}>
                Mover antes
              </button>
              <button type="button" className="button text-xs aria-disabled:opacity-40" aria-disabled={position === visibleCount} onClick={() => position < visibleCount && onMove(video.id, 1)}>
                Mover después
              </button>
            </>
          )}
          <button type="button" className="button text-xs" onClick={() => picker.current.click()}>
            Cambiar archivo
          </button>
          <button type="button" className="button text-xs" onClick={repair}>
            Reparar
          </button>
          <button type="button" className="button !bg-red-600 text-xs" onClick={remove} disabled={saving}>
            Borrar
          </button>
          <input
            ref={picker}
            type="file"
            accept="video/*"
            hidden
            onChange={(e) => {
              if (e.target.files[0]) replace(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </div>
      </div>
    </li>
  );
}
