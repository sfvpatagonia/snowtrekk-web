export const BUSY = ["waiting", "downloading", "preparing", "uploading"];

// the same file for the same place: same video (or destination), name, size and date
const same = (a, b) =>
  a.videoId === b.videoId &&
  a.destinationId === b.destinationId &&
  a.repair === b.repair &&
  a.name === b.name &&
  a.file?.size === b.file?.size &&
  a.file?.lastModified === b.file?.lastModified;

// The queue with one more pick. A failed line is used again; one on its way is left alone.
export function queued(jobs, job) {
  const twin = jobs.find((other) => other.state !== "done" && same(other, job));
  if (!twin) return [...jobs, { fields: {}, ...job, state: "waiting" }];
  if (BUSY.includes(twin.state)) return jobs;
  return jobs.map((other) =>
    other === twin ? { ...other, file: job.file, fields: job.fields ?? {}, state: "waiting", error: null } : other,
  );
}
