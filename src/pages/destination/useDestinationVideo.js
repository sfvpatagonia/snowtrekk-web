import { useCallback, useEffect, useRef, useState } from "react";
import videoService from "@/services/video";

const METADATA_LIMIT = 20000;
const TOP = 40; // further down than this, the page does not change under the reader
const LIST_LIMIT = 4000; // how long a page that has to reserve room waits to know whether there is a video
// ponytail: the API gives no size, so the landscape (and square) videos of 29/12 are named here. A new
// one reserves the tall box and shrinks once; store width and height on upload to drop this list.
const WIDE = new Set([
  "60b45a5b-f2a3-487b-ad97-4ab0e2ee8de8",
  "bb54331c-b1fb-4fa1-a12b-3cd168b349ab",
  "17988fb5-efad-4cbc-8744-af939b3edf50",
  "53172d18-1912-4ac8-aee5-153458c7ba11",
  "5983af8d-bed6-4ce8-9f4e-497b672aae6a",
  "bf631c37-3774-46e7-ae63-38f763a7e6ce",
  "6cbae5e8-5520-4931-8170-e8e1ec415e4f",
]);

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
      const [first] = (result.videos ?? [])
        .filter((item) => item.videoOrder !== 0 && item.url)
        .sort((a, b) => a.videoOrder - b.videoOrder);
      setList({ id, found: first ? { vertical: !WIDE.has(first.id) } : null });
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
