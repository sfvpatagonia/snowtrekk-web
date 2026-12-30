// What to tell the owner when the server says no.
export function errorText(data) {
  const message = data?.message;
  if (["Invalid token", "No token provided", "Second factor required"].includes(message) || data?.status === 401)
    return "Tu sesión venció. Volvé a entrar en otra pestaña y probá de nuevo.";
  if (message === "Network error") return "No hubo respuesta del servidor. Revisá la conexión y probá de nuevo.";
  if (data?.status === 413) return "El servidor no acepta un archivo tan grande.";
  return message ? `No se pudo: ${message}` : "No se pudo: el servidor no dio una respuesta válida.";
}

// For an upload line: when it is our side that failed, say so and what to do.
export function uploadErrorText(data) {
  const ours = data?.status >= 500 || (!data?.message && ![401, 413].includes(data?.status));
  return ours
    ? "Falló nuestro servidor, no tu archivo. Tocá Reintentar. Si vuelve a fallar, avisale a soporte técnico."
    : errorText(data);
}
