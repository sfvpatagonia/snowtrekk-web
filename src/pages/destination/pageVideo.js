// The video at the top of a destination page: the first one marked for the page,
// or the first of the carousel. The Admin labels it with the same rule.
export function pageVideo(videos) {
  const visible = (videos ?? [])
    .filter((video) => video.videoOrder !== 0 && video.url)
    .sort((a, b) => a.videoOrder - b.videoOrder);
  return visible.find((video) => video.onPage === true) ?? visible.find((video) => video.inCarousel !== false) ?? null;
}

// With no size it is taken as vertical; the real metadata then corrects it.
export const isVertical = ({ width, height }) => !width || !height || width < height;
