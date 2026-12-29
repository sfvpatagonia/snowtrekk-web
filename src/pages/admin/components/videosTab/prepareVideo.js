// Turns a chosen file into the one to upload: an MP4 that browsers start quickly.
// mediabunny loads only when a file is prepared, so it stays out of the public bundle.
import { mp4Layout } from "./mp4Layout";

const MB = 1024 * 1024;
export const MAX_BYTES = 100 * MB;
const COPY_LIMIT = 25 * MB;

const CANNOT_PLAY = "Este navegador no puede leer este video. Probá con Chrome actualizado o exportalo como MP4 H.264.";
const NOT_A_VIDEO = "No se pudo leer el archivo: no es un video o está dañado. Probá exportarlo como MP4 H.264.";

// Size in pixels as the browser shows it (rotation included) and duration, or null.
export const probeVideo = (src, limit = 30000) =>
  new Promise((done) => {
    const video = document.createElement("video");
    let timer;
    const end = (found) => {
      clearTimeout(timer);
      video.onloadedmetadata = video.onerror = null;
      video.removeAttribute("src");
      video.load();
      done(found);
    };
    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = () =>
      end(video.videoWidth ? { width: video.videoWidth, height: video.videoHeight, duration: video.duration } : null);
    video.onerror = () => end(null);
    timer = setTimeout(end, limit, null);
    video.src = src;
  });

const seconds = async (track) => (await track.computeDuration()) - (await track.getFirstTimestamp());

export default async function prepareVideo(file, { onProgress, signal, confirmNoSound } = {}) {
  const { Input, Output, Conversion, BlobSource, BufferTarget, Mp4OutputFormat, ALL_FORMATS } = await import("mediabunny");
  const open = (blob) => new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });

  const input = open(file);
  let picture, sound, width, height, before, copyable;
  try {
    picture = await input.getPrimaryVideoTrack();
    sound = await input.getPrimaryAudioTrack();
    width = await picture.getDisplayWidth();
    height = await picture.getDisplayHeight();
    before = await seconds(picture);
    copyable = (await picture.getCodec()) === "avc" && (!sound || (await sound.getCodec()) === "aac");
  } catch {
    throw new Error(NOT_A_VIDEO);
  }

  const start = async (options) => {
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
    return { output, conversion: await Conversion.init({ input, output, showWarnings: false, ...options }) };
  };

  // light H.264: only the container is rewritten, no quality is lost
  let action = "remux";
  let job = null;
  if (copyable && Math.max(width, height) <= 1920 && file.size <= COPY_LIMIT)
    job = await start({ copy: { mode: "forced", shiftTolerance: Infinity } });
  if (!job?.conversion.isValid || job.conversion.discardedTracks.some((d) => d.reason === "cannot_copy")) {
    action = "convert";
    const scale = Math.min(1, 1280 / Math.max(width, height));
    const even = (side) => Math.max(2, 2 * Math.floor((side * scale) / 2));
    job = await start({
      video: { codec: "avc", bitrate: 3_000_000, width: even(width), height: even(height), fit: "fill", forceTranscode: true },
      audio: { codec: "aac" },
    });
  }

  const lost = job.conversion.discardedTracks;
  const lostSound = lost.filter((d) => d.track.isAudioTrack());
  if (!job.conversion.isValid || lost.length > lostSound.length) throw new Error(CANNOT_PLAY);
  if (lostSound.length && !(await confirmNoSound?.())) throw new Error("No se subió, porque se habría perdido el sonido.");

  signal?.throwIfAborted();
  const cancel = () => job.conversion.cancel();
  signal?.addEventListener("abort", cancel);
  job.conversion.onProgress = onProgress;
  try {
    await job.conversion.execute();
  } catch {
    signal?.throwIfAborted();
    throw new Error(CANNOT_PLAY);
  } finally {
    signal?.removeEventListener("abort", cancel);
  }

  const result = new File([job.output.target.buffer], file.name.replace(/\.[^.]*$/, "") + ".mp4", { type: "video/mp4" });
  if (result.size > MAX_BYTES)
    throw new Error("Aun preparado pesa más de 100 MB. Recortalo o exportalo con menos calidad.");

  // nothing goes up without passing these
  const read = async (at, length) => new Uint8Array(await result.slice(at, at + length).arrayBuffer());
  const layout = await mp4Layout(read, result.size, { whole: true });
  const after = await seconds(await open(result).getPrimaryVideoTrack());
  const url = URL.createObjectURL(result);
  const shown = await probeVideo(url);
  URL.revokeObjectURL(url);
  if (!shown) throw new Error(CANNOT_PLAY);
  if (!layout.moovFirst || layout.fragmented || Math.abs(after - before) > 0.2)
    throw new Error("El archivo preparado no pasó la revisión. Exportalo como MP4 H.264 y probá de nuevo.");

  return { file: result, width: shown.width, height: shown.height, duration: shown.duration, action };
}
