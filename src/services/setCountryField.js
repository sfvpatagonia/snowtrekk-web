const apiUrl = import.meta.env.VITE_API_URL;

export default async function setCountryField(country) {
  try {
    const response = await fetch(
      `${apiUrl}/country/${country.field}`,
      {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(country),
      }
    );
    const data = await response.json();

    return data;
  } catch (error) {
    return { ok: false, message: "Network error" };
  }
}
