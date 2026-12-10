const apiUrl = import.meta.env.VITE_API_URL;

export default async function newDestination(destination) {
  try {
    const response = await fetch(`${apiUrl}/destination/`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(destination),
    });
    const data = await response.json();

    return data;
  } catch (error) {
    return { ok: false, message: "Network error" };
  }
}
