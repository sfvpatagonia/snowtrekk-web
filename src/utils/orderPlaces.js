// Applied where a response with destinations or cities enters the app.
import covers from "../coverPhotos.json";
import { orderPhotos } from "./orderPhotos";

const orderPlace = (place) =>
  Array.isArray(place?.Images) ? { ...place, Images: orderPhotos(place.Images, covers[place.id]?.file) } : place;

export function orderPlaces(response) {
  const body = response?.body;
  if (!body) return response;
  const next = { ...body };
  for (const key of ["destination", "city"]) if (body[key]) next[key] = orderPlace(body[key]);
  for (const key of ["destinations", "cities"]) if (Array.isArray(body[key])) next[key] = body[key].map(orderPlace);
  return { ...response, body: next };
}
