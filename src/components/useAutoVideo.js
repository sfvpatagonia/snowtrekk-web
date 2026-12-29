import { useCallback, useEffect, useRef, useState } from "react";

const START_LIMIT = 8000;

// A muted video that starts on its own: autoplay refused, sound, hidden tab, search box and
// reduced motion. `saveData` also waits for the visitor under data saver; `away` is out of view.
export default function useAutoVideo(url, { saveData = false, away = false, startLimit = START_LIMIT } = {}) {
  const ref = useRef(null);
  const wantsPlay = useRef(false);
  const awayRef = useRef(away);
  const [reduced] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || (saveData && Boolean(navigator.connection?.saveData)),
  );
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
  const resume = useCallback(() => {
    const el = ref.current;
    if (el && wantsPlay.current && !el.ended && !document.hidden && !searching.current && !awayRef.current) play();
  }, [play]);

  useEffect(() => {
    const onSearch = ({ detail }) => {
      searching.current = detail;
      if (detail) ref.current?.pause();
      else resume();
    };
    window.addEventListener("st-search", onSearch);
    return () => window.removeEventListener("st-search", onSearch);
  }, [resume]);

  useEffect(() => {
    if (awayRef.current === away) return;
    awayRef.current = away;
    if (away) ref.current?.pause();
    else resume();
  }, [away, resume]);

  useEffect(() => {
    // a video seen before starts over: nothing of its last visit still holds
    setState({ url: null });
    wantsPlay.current = false;
    if (url && !reduced && !document.hidden && !searching.current && !awayRef.current) play();
    else if (url && !reduced) wantsPlay.current = true;
  }, [url, reduced, play]);

  useEffect(() => {
    const onVisibility = () => {
      setHidden(document.hidden);
      if (document.hidden) ref.current?.pause();
      else resume();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [resume]);

  useEffect(() => {
    if (!startLimit || !url || reduced || hidden || away || current.ready || current.failed || current.blocked) return;
    const timer = setTimeout(() => {
      wantsPlay.current = false;
      ref.current?.pause();
      patch({ failed: true });
    }, startLimit);
    return () => clearTimeout(timer);
  }, [startLimit, url, reduced, hidden, away, current.ready, current.failed, current.blocked, patch]);

  const pause = () => {
    wantsPlay.current = false;
    ref.current?.pause();
  };
  const toggleSound = () => {
    ref.current.muted = !muted;
    setMuted(!muted);
  };

  return { ref, reduced, hidden, muted, current, patch, play, pause, toggleSound };
}
