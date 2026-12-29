import { useCallback, useEffect, useRef, useState } from "react";
import videoService from "@/services/video";
import { isVertical, pageVideo } from "./pageVideo";

const METADATA_LIMIT = 20000;
const TOP = 40; // further down than this, the page does not change under the reader
const LIST_LIMIT = 4000; // how long a page that has to reserve room waits to know whether there is a video
// The first video of the destination, once its shape is known. Until then (or without one,
// or if anything fails) this is null and the page keeps its photo. `listed` comes much sooner:
// undefined until the list answers, then whether there is a video and its expected shape.
// With `hold`, a list slower than LIST_LIMIT counts as no video, so nothing moves later.
export default function useDestinationVideo(id, hold) {
  const [video, setVideo] = useState(null);
  const [list, setList] = useState(null);
  const holdRef = useRef(hold);
  holdRef.current = hold;

  useEffect(() => {
    let live = true;
    let probe;
    let timer;
    let whenBackUp;
    // only the metadata is read; the source is dropped as soon as it is known
    const release = () => {
      clearTimeout(timer);
      if (!probe) return;
      probe.onloadedmetadata = null;
      probe.removeAttribute("src");
      probe.load();
      probe = null;
    };
    const late = holdRef.current && setTimeout(() => {
      live = false;
      setList({ id, found: null });
    }, LIST_LIMIT);
    videoService.getVideosByDestination(id).then((result) => {
      if (!live) return;
      clearTimeout(late);
      if (!result?.ok) return setList({ id, found: null });
      const first = pageVideo(result.videos);
      setList({ id, found: first ? { vertical: isVertical(first) } : null });
      if (!first) return;
      probe = document.createElement("video");
      probe.preload = "metadata";
      probe.muted = true;
      probe.onloadedmetadata = () => {
        const found = { id, url: first.url, vertical: probe.videoWidth < probe.videoHeight };
        release();
        whenBackUp = () => {
          if (window.scrollY > TOP) return;
          window.removeEventListener("scroll", whenBackUp);
          setVideo(found);
        };
        window.addEventListener("scroll", whenBackUp, { passive: true });
        whenBackUp();
      };
      probe.src = first.url;
      timer = setTimeout(release, METADATA_LIMIT);
    });
    return () => {
      live = false;
      clearTimeout(late);
      window.removeEventListener("scroll", whenBackUp);
      release();
    };
  }, [id]);

  const drop = useCallback(() => setVideo(null), []);
  return [video?.id === id ? video : null, drop, list?.id === id ? list.found : undefined];
}
