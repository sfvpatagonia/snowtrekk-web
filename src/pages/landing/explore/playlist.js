// Videos in the admin's order (destination, then video; order 0 is hidden), and the
// carousel: featured destinations with a video in that order, then the rest.
export function buildPlaylist(videos, featured) {
  const ordered = (Array.isArray(videos) ? videos : [])
    .filter((video) => video.videoOrder !== 0)
    .sort((a, b) => a.destinationOrder - b.destinationOrder || a.videoOrder - b.videoOrder);
  const byDestination = new Map();
  for (const video of ordered) {
    if (!byDestination.has(video.idDestination)) byDestination.set(video.idDestination, []);
    byDestination.get(video.idDestination).push(video);
  }
  const order = [...byDestination.keys()];
  const rank = (destination) => {
    const index = order.indexOf(destination.id);
    return index < 0 ? order.length : index;
  };
  const destinations = [...(Array.isArray(featured) ? featured : [])].sort((a, b) => rank(a) - rank(b));
  const byId = {};
  for (const video of ordered) if (video.Destination) byId[video.idDestination] = video.Destination;
  for (const destination of destinations) byId[destination.id] = destination;
  return {
    playlist: [...byDestination.values()].flat(),
    videos: Object.fromEntries(byDestination),
    destinations,
    byId,
  };
}
