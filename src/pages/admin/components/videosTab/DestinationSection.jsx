import { useState } from "react";
import { useDropzone } from "react-dropzone";
import videoService from "@/services/video";
import { pageVideo } from "@/pages/destination/pageVideo";
import { errorText } from "./errorText";
import JobLine from "./JobLine";
import PlacementSwitches from "./PlacementSwitches";
import { addJob } from "./uploads";
import VideoCard from "./VideoCard";

// Place of this destination among the others in the carousel: rarely needed, so tucked away.
function CarouselPlace({ destinationId, current, change }) {
  const [draft, setDraft] = useState(null);
  return (
    <details className="text-sm">
      <summary className="cursor-pointer opacity-70">Orden en el carrusel: {current}</summary>
      <div className="flex items-center gap-2 pt-2">
        <label className="flex items-center gap-2">
          Lugar entre destinos
          <input
            type="number"
            min="0"
            value={draft ?? current}
            onChange={(e) => setDraft(e.target.value)}
            className="w-20 rounded bg-main-100 p-1 dark:bg-main-900"
          />
        </label>
        <button
          type="button"
          className="button text-xs"
          disabled={draft === null}
          onClick={async () => {
            if (await change(() => videoService.reorderDestinations(destinationId, Number(draft)))) setDraft(null);
          }}
        >
          Guardar
        </button>
      </div>
    </details>
  );
}

export default function DestinationSection({ destination, videos, jobs, reload }) {
  const [placement, setPlacement] = useState({ inCarousel: false, onPage: true });
  const [error, setError] = useState(null);

  // finished files leave the list; their video carries a mark until the page is reloaded
  const lines = jobs.filter((job) => job.state !== "done");
  const recent = new Map(
    jobs.filter((job) => job.result).map((job) => [job.result, job.videoId ? "Recién cambiado" : "Recién subido"]),
  );

  // whatever happens, the screen then shows what the server has
  const change = async (request) => {
    const data = await request();
    setError(data?.ok ? null : errorText(data));
    await reload();
    return Boolean(data?.ok);
  };

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    noClick: true,
    noKeyboard: true,
    onDrop: (accepted, rejected) => {
      for (const file of [...accepted, ...rejected.map((r) => r.file)])
        addJob({ destinationId: destination.id, file, name: file.name, fields: { idDestination: destination.id, ...placement } });
    },
  });

  const visible = videos.filter((v) => v.videoOrder !== 0).sort((a, b) => a.videoOrder - b.videoOrder);
  const hidden = videos.filter((v) => v.videoOrder === 0);
  const onPageNow = pageVideo(videos)?.id;

  const move = (id, step) => {
    const ids = visible.map((v) => v.id);
    const from = ids.indexOf(id);
    [ids[from], ids[from + step]] = [ids[from + step], ids[from]];
    change(() => videoService.orderVideos(destination.id, ids));
  };

  const uploadButton = (
    <button type="button" className="button" onClick={open}>
      Subir videos
    </button>
  );

  return (
    <section
      {...getRootProps({ className: `flex flex-col gap-3 rounded border-2 p-3 ${isDragActive ? "border-dashed border-green-600" : "border-main-200 dark:border-main-800"}` })}
      data-destination={destination.name}
    >
      <input {...getInputProps({ accept: "video/*" })} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">{destination.name}</h3>
        <div className="flex flex-wrap items-center gap-3">
          <a className="text-sm text-green-700 underline dark:text-green-500" href={`/destination/${destination.id}`} target="_blank" rel="noreferrer">
            Ver página
          </a>
          {videos.length > 0 && uploadButton}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 text-sm">
        <span className="opacity-70">Lo que subas se muestra en:</span>
        <PlacementSwitches value={placement} onChange={(name, on) => setPlacement((p) => ({ ...p, [name]: on }))} />
      </div>

      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {lines.length > 0 && (
        <div className="flex flex-col gap-2 rounded bg-sky-100 p-2 dark:bg-sky-950">
          <h4 className="text-sm font-bold">Archivos que estás subiendo</h4>
          <ul className="flex flex-col gap-2">
            {lines.map((job) => <JobLine key={job.key} job={job} />)}
          </ul>
        </div>
      )}

      {videos.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded border border-dashed border-main-400 p-6 text-center text-sm">
          <p>Este destino todavía no tiene videos. Arrastrá los archivos acá o elegilos.</p>
          {uploadButton}
        </div>
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {[...visible, ...hidden].map((video, i) => (
              <VideoCard
                key={video.id}
                video={video}
                destination={destination}
                position={i + 1}
                visibleCount={visible.length}
                onPageNow={video.id === onPageNow}
                recent={recent.get(video.id)}
                change={change}
                onMove={move}
              />
            ))}
          </ul>
          <CarouselPlace destinationId={destination.id} current={videos[0].destinationOrder} change={change} />
        </>
      )}
    </section>
  );
}
