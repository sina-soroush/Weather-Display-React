import { fetchJson } from './http';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const REVERSE_GEOCODING_URL = 'https://nominatim.openstreetmap.org/reverse';

export const MIN_QUERY_LENGTH = 2;

export const POSITION_WAIT_MS = 12_000;

const toPlace = (result) => ({
  id: String(result.id),
  name: result.name,
  region: result.admin1 ?? '',
  country: result.country ?? '',
  latitude: result.latitude,
  longitude: result.longitude,
  source: 'search',
});

export const searchPlaces = async (query, { limit = 5, signal } = {}) => {
  const name = query.trim();
  if (name.length < MIN_QUERY_LENGTH) return [];

  const params = new URLSearchParams({ name, count: String(limit), language: 'en', format: 'json' });
  const data = await fetchJson(`${GEOCODING_URL}?${params}`, {
    signal,
    errorMessage: 'City search failed',
  });
  return (data.results ?? []).map(toPlace);
};

export const findPlace = async (query, { signal } = {}) => {
  const [place] = await searchPlaces(query, { limit: 1, signal });
  if (!place) throw new Error(`No city found matching "${query.trim()}".`);
  return place;
};

export const reverseGeocode = async (latitude, longitude, { signal } = {}) => {
  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: String(latitude),
    lon: String(longitude),
    zoom: '10',
    'accept-language': 'en',
  });

  try {
    const data = await fetchJson(`${REVERSE_GEOCODING_URL}?${params}`, { signal });
    const address = data.address ?? {};
    return {
      name: address.city || address.town || address.village || address.municipality || address.county || '',
      region: address.state || address.region || '',
      country: address.country || '',
    };
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    return { name: '', region: '', country: '' };
  }
};

export const getBrowserPosition = ({ maxWait = POSITION_WAIT_MS } = {}) =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser.'));
      return;
    }

    const timer = setTimeout(() => reject(new Error('No answer to the location request.')), maxWait);

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        clearTimeout(timer);
        resolve({ latitude: coords.latitude, longitude: coords.longitude });
      },
      (error) => {
        clearTimeout(timer);
        const messages = {
          [error.PERMISSION_DENIED]: 'Location permission was denied.',
          [error.POSITION_UNAVAILABLE]: 'Your position is unavailable.',
          [error.TIMEOUT]: 'Finding your position took too long.',
        };
        reject(new Error(messages[error.code] ?? 'Could not get your position.'));
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    );
  });

const countryName = (code) => {
  if (!code) return '';
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
};

const IP_PROVIDERS = [
  {
    url: 'https://ipwho.is/',
    parse: (data) =>
      data.success === false
        ? null
        : { latitude: data.latitude, longitude: data.longitude, name: data.city, region: data.region, country: data.country },
  },
  {
    url: 'https://ipinfo.io/json',
    parse: (data) => {
      const [latitude, longitude] = String(data.loc ?? '').split(',').map(Number);
      return { latitude, longitude, name: data.city, region: data.region, country: countryName(data.country) };
    },
  },
  {
    url: 'https://get.geojs.io/v1/ip/geo.json',
    parse: (data) => ({
      latitude: Number(data.latitude),
      longitude: Number(data.longitude),
      name: data.city,
      region: data.region,
      country: data.country,
    }),
  },
];

const lookupIP = async ({ url, parse }, signal) => {
  const place = parse(await fetchJson(url, { signal }));
  if (!place || !Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) {
    throw new Error(`No usable location from ${new URL(url).hostname}.`);
  }
  return {
    latitude: place.latitude,
    longitude: place.longitude,
    name: place.name ?? '',
    region: place.region ?? '',
    country: place.country ?? '',
  };
};

export const getLocationByIP = async ({ signal } = {}) => {
  for (const provider of IP_PROVIDERS) {
    try {
      return await lookupIP(provider, signal);
    } catch (error) {
      if (error?.name === 'AbortError') throw error;
    }
  }
  throw new Error('IP location lookup failed.');
};

export const detectLocation = async () => {
  try {
    const { latitude, longitude } = await getBrowserPosition();
    const names = await reverseGeocode(latitude, longitude);
    return { id: 'gps', latitude, longitude, ...names, source: 'gps' };
  } catch (geoError) {
    try {
      const location = await getLocationByIP();
      return { id: 'ip', ...location, source: 'ip' };
    } catch {
      throw new Error(`We couldn't detect your location. ${geoError.message}`);
    }
  }
};
