const NOMINATIM = 'https://nominatim.openstreetmap.org';

export const DEFAULT_CENTER = [23.8103, 90.4125]; // Dhaka

const toPlace = (item, index) => ({
  id: `${item.place_id ?? index}`,
  name: item.display_name || '',
  latitude: Number.parseFloat(item.lat),
  longitude: Number.parseFloat(item.lon),
});

const fetchJson = async (url, signal) => {
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`OpenStreetMap request failed (${response.status})`);
  return response.json();
};

export const searchPlaces = async (query, { limit = 8, signal } = {}) => {
  const data = await fetchJson(
    `${NOMINATIM}/search?format=jsonv2&q=${encodeURIComponent(query)}&limit=${limit}`,
    signal
  );
  return data.map(toPlace).filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
};

export const reverseGeocode = async (latitude, longitude) => {
  const fallback = `Pinned location (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;
  try {
    const data = await fetchJson(
      `${NOMINATIM}/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
    );
    return data.display_name || fallback;
  } catch {
    return fallback;
  }
};

/** [lat, lng] for a listing, or null when it has no usable coordinates. */
export const getCoordinates = (listing) => {
  const latitude = Number.parseFloat(listing?.latitude);
  const longitude = Number.parseFloat(listing?.longitude);
  return Number.isFinite(latitude) && Number.isFinite(longitude) ? [latitude, longitude] : null;
};
