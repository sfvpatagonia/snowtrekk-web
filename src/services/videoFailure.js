// What a failed request gives back: always the HTTP status, also when the answer is
// an HTML page (a proxy or the server itself) and not JSON.
export default function videoFailure({ response }) {
  if (!response) return { ok: false, message: "Network error" };
  const body = typeof response.data === "object" ? response.data : null;
  return { ...body, ok: false, status: response.status };
}
