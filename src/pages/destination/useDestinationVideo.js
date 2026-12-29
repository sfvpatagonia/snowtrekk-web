import { useCallback, useEffect, useState } from "react";
import videoService from "@/services/video";

const METADATA_LIMIT = 8000;

// The first video of the destination, once its shape is known. Until then (or without one,
// or if anything fails) this is null and the page keeps its photo.
export default function useDestinationVideo(id) {
  const [video, setVideo] = useState(null);

  useEffect(() => {
    let live = true;
    let probe;
    let timer;
    // only the metadata is read; the source is dropped as soon as it is known
    const release = () => {
      clearTimeout(timer);
      if (!probe) return;
      probe.onloadedmetadata = null;
      probe.removeAttribute("src");
      probe.load();
      probe = null;
    };
    videoService.getVideosByDestination(id).then((result) => {
      if (!live || !result?.ok) return;
      const [first] = (result.videos ?? [])
        .filter((item) => item.videoOrder !== 0 && item.url)
        .sort((a, b) => a.videoOrder - b.videoOrder);
      if (!first) return;
      probe = document.createElement("video");
      probe.preload = "metadata";
      probe.muted = true;
      probe.onloadedmetadata = () => {
        setVideo({ id, url: first.url, vertical: probe.videoWidth < probe.videoHeight });
        release();
      };
      probe.src = first.url;
      timer = setTimeout(release, METADATA_LIMIT);
    });
    return () => {
      live = false;
      release();
    };
  }, [id]);

  const drop = useCallback(() => setVideo(null), []);
  return [video?.id === id ? video : null, drop];
}
