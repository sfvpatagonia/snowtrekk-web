// The upload queue lives outside React, so changing tabs or screens does not stop or
// forget it. One file at a time; a failure does not stop the others.
import videoService from "@/services/video";
import prepareVideo from "./prepareVideo";
import { errorText, uploadErrorText } from "./errorText";
import { BUSY, queued } from "./jobRules";

let jobs = [];
let running = false;
let nextKey = 1;
const listeners = new Set();
const aborts = new Map();

// what is known about a stored file, by its address: { bytes, slow }
export const facts = {};

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getJobs = () => jobs;
const set = (next) => {
  jobs = next;
  listeners.forEach((listener) => listener());
};
const patch = (key, changes) => set(jobs.map((job) => (job.key === key ? { ...job, ...changes } : job)));

export const isBusy = (job) => BUSY.includes(job.state);

window.addEventListener("beforeunload", (event) => {
  if (!jobs.some(isBusy)) return;
  event.preventDefault();
  event.returnValue = "";
});

async function work({ key }) {
  const job = () => jobs.find((item) => item.key === key);
  const abort = new AbortController();
  aborts.set(key, abort);
  const { signal } = abort;
  try {
    let { prepared } = job();
    if (!prepared) {
      let { file } = job();
      if (job().repair) {
        patch(key, { state: "downloading", progress: null });
        const { data } = await videoService.getVideoFile(job().videoId, { responseType: "blob", signal });
        file = new File([data], job().name, { type: data.type });
      }
      patch(key, { state: "preparing", progress: 0 });
      prepared = await prepareVideo(file, {
        signal,
        onProgress: (part) => patch(key, { progress: Math.round(part * 100) }),
        confirmNoSound: () =>
          window.confirm(`"${job().name}": este navegador no puede conservar el sonido. ¿Subirlo sin sonido?`),
      });
      // kept, so that "Reintentar" does not convert again
      patch(key, { prepared });
    }
    signal.throwIfAborted();

    const { videoId, fields } = job();
    const form = new FormData();
    for (const [name, value] of Object.entries(fields)) form.append(name, value);
    form.append("width", prepared.width);
    form.append("height", prepared.height);
    form.append("video", prepared.file);
    patch(key, { state: "uploading", progress: 0 });
    const config = {
      signal,
      onUploadProgress: (event) => event.total && patch(key, { progress: Math.round((100 * event.loaded) / event.total) }),
    };
    const data = videoId
      ? await videoService.updateVideo(videoId, form, config)
      : await videoService.createVideo(form, config);
    signal.throwIfAborted();
    if (!data?.ok) throw new Error(uploadErrorText(data));
    facts[data.video.url] = { bytes: prepared.file.size, slow: false };
    // the line leaves the screen; `result` marks that video until the page is reloaded
    patch(key, { state: "done", result: data.video.id, prepared: null, file: null });
  } catch (error) {
    const message = signal.aborted
      ? "Cancelado."
      : error.response
        ? uploadErrorText({ message: `El servidor respondió ${error.response.status}`, status: error.response.status })
        : error.isAxiosError
          ? errorText({ message: "Network error" })
          : error.message;
    patch(key, { state: "error", error: message });
  } finally {
    aborts.delete(key);
  }
}

async function run() {
  if (running) return;
  running = true;
  let next;
  while ((next = jobs.find((job) => job.state === "waiting"))) await work(next);
  running = false;
}

export const addJob = (job) => {
  set(queued(jobs, { ...job, key: nextKey++ }));
  run();
};
export const retryJob = (key) => {
  patch(key, { state: "waiting", error: null });
  run();
};
export const cancelJob = (key) => {
  if (aborts.has(key)) aborts.get(key).abort();
  else patch(key, { state: "error", error: "Cancelado." });
};
export const removeJob = (key) => set(jobs.filter((job) => job.key !== key));
