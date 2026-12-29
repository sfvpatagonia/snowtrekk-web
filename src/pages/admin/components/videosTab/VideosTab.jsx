import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Autocomplete, Skeleton, TextField, createFilterOptions } from "@mui/material";
import videoService from "@/services/video";
import getDestinationsNames from "@/services/getDestinationsName";
import DestinationSection from "./DestinationSection";
import { errorText } from "./errorText";
import { mp4Layout } from "./mp4Layout";
import { probeVideo } from "./prepareVideo";
import { facts, getJobs, subscribe } from "./uploads";

const PAGE = 30;
const byName = createFilterOptions({ ignoreAccents: true, limit: 50 });

// Reads only the start of a stored file, and saves its size if it is missing.
async function review(video) {
  let size;
  const read = async (at, length) => {
    const response = await videoService.getVideoFile(video.id, {
      responseType: "arraybuffer",
      headers: { Range: `bytes=${at}-${at + length - 1}` },
    });
    size ??= Number(response.headers["content-range"]?.split("/")[1]);
    return new Uint8Array(response.data);
  };
  await read(0, 16);
  if (!size) throw new Error("no size");
  const { fragmented } = await mp4Layout(read, size);
  facts[video.url] = { bytes: size, slow: fragmented };
  if (!video.width) {
    const found = await probeVideo(video.url, 60000);
    if (!found) throw new Error("no metadata");
    const data = await videoService.updateVideo(video.id, { width: found.width, height: found.height });
    if (!data.ok) throw new Error(data.message);
  }
  return fragmented;
}

export default function VideosTab({ active }) {
  const [videos, setVideos] = useState(null);
  const [destinations, setDestinations] = useState(null);
  const [error, setError] = useState(null);
  const [picked, setPicked] = useState(null);
  const [filter, setFilter] = useState(null);
  const [shown, setShown] = useState(PAGE);
  const [reviewing, setReviewing] = useState(false);
  const [reviewText, setReviewText] = useState("");
  const jobs = useSyncExternalStore(subscribe, getJobs);
  const done = jobs.filter((job) => job.state === "done").length;

  const reload = useCallback(async () => {
    const data = await videoService.getAllVideos();
    if (data.ok) setVideos(data.videos);
    setError(data.ok ? null : errorText(data));
  }, []);

  const load = useCallback(async () => {
    const names = await getDestinationsNames();
    if (names?.ok) setDestinations(names.body.destinationsNames);
    else setError(errorText(names));
    await reload();
  }, [reload]);

  useEffect(() => {
    if (active) load();
  }, [active, load]);

  // a finished upload changed the server
  useEffect(() => {
    if (done) reload();
  }, [done, reload]);

  const { list, groups, withCount } = useMemo(() => {
    const groups = new Map();
    for (const video of videos ?? []) {
      if (!groups.has(video.idDestination)) groups.set(video.idDestination, []);
      groups.get(video.idDestination).push(video);
    }
    const place = (d) => groups.get(d.id)?.[0].destinationOrder ?? Infinity;
    // with videos first, in the order of the carousel; then the rest by name
    const list = [...(destinations ?? [])].sort((a, b) => place(a) - place(b) || a.name.localeCompare(b.name, "es"));
    return { list, groups, withCount: list.filter((d) => groups.has(d.id)).length };
  }, [videos, destinations]);

  const reviewAll = async () => {
    setReviewing(true);
    let slow = 0;
    const failed = [];
    for (const [i, video] of videos.entries()) {
      setReviewText(`Revisando ${i + 1} de ${videos.length}…`);
      try {
        if (await review(video)) slow++;
      } catch {
        failed.push(video.Destination?.name ?? video.id);
      }
    }
    await reload();
    setReviewText(
      `Revisados ${videos.length}: ${slow} tardan en arrancar.` +
        (failed.length ? ` No se pudieron revisar ${failed.length} (${[...new Set(failed)].join(", ")}).` : ""),
    );
    setReviewing(false);
  };

  if (!active) return null;

  const filtered = list.filter((d) => !filter || groups.has(d.id) === (filter === "with"));
  const visible = picked ? [picked] : filtered.slice(0, shown);
  const filters = [
    ["with", "Con videos", withCount],
    ["without", "Sin videos", list.length - withCount],
  ];

  return (
    <div className="flex flex-col gap-4 py-5 text-left text-main-0 dark:text-main-1000">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-main-600 pb-4 dark:border-main-400">
        <h2 className="text-2xl font-bold">Videos</h2>
        <button type="button" className="button" onClick={reviewAll} disabled={reviewing || !videos?.length}>
          Revisar videos
        </button>
      </div>
      {reviewText && <p role="status" className="text-sm">{reviewText}</p>}
      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-red-600 dark:text-red-400">
          {error}
          <button type="button" className="button text-xs" onClick={load}>Reintentar</button>
        </div>
      )}

      {videos === null || destinations === null ? (
        !error && <Skeleton variant="rectangular" height={300} />
      ) : (
        <>
          <Autocomplete
            options={list}
            value={picked}
            onChange={(_, destination) => setPicked(destination)}
            filterOptions={byName}
            getOptionLabel={(option) => option.name}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            autoHighlight
            noOptionsText="Ningún destino con ese nombre."
            renderInput={(params) => <TextField {...params} label="Buscar destino" />}
            sx={{
              maxWidth: 480,
              "& .MuiInputBase-root, & .MuiInputLabel-root, & .MuiSvgIcon-root": { color: "inherit" },
              "& .MuiOutlinedInput-notchedOutline": { borderColor: "var(--color-400)" },
            }}
            slotProps={{ paper: { className: "!bg-main-50 dark:!bg-main-900 !text-main-0 dark:!text-main-1000" } }}
          />
          {!picked && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar destinos">
              {filters.map(([value, label, count]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => {
                    setFilter(filter === value ? null : value);
                    setShown(PAGE);
                  }}
                  className="cursor-pointer rounded-full border border-main-400 px-4 py-1 text-sm aria-pressed:border-green-700 aria-pressed:bg-green-700 aria-pressed:text-white"
                >
                  {label} ({count})
                </button>
              ))}
            </div>
          )}
          {visible.map((destination) => (
            <DestinationSection
              key={destination.id}
              destination={destination}
              videos={groups.get(destination.id) ?? []}
              jobs={jobs.filter((job) => job.destinationId === destination.id)}
              reload={reload}
            />
          ))}
          {!picked && filtered.length > shown && (
            <button type="button" className="button self-center" onClick={() => setShown(shown + PAGE)}>
              Ver más ({filtered.length - shown})
            </button>
          )}
        </>
      )}
    </div>
  );
}
