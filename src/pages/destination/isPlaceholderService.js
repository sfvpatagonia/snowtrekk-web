// Placeholder services the Data Collector creates by itself: not for sale, so not shown.
export const isPlaceholderService = (service) =>
  Boolean(service.sourceCollectorId) &&
  Number(service.price) === 0 &&
  !service.Images?.length &&
  Boolean(service.description?.startsWith("Servicio generado automáticamente"));
