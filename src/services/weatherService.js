import { fetchJson } from './http';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export const FORECAST_DAYS = 5;
export const HOURLY_SLOTS = 8;
const HOURLY_STEP = 3;

const CURRENT_FIELDS = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'is_day',
  'weather_code',
  'pressure_msl',
  'wind_speed_10m',
  'wind_direction_10m',
  'visibility',
];
const DAILY_FIELDS = ['weather_code', 'temperature_2m_max', 'temperature_2m_min', 'sunrise', 'sunset', 'uv_index_max'];
const HOURLY_FIELDS = ['temperature_2m', 'weather_code', 'is_day'];

const WMO_CODES = {
  0: ['Clear', 'Clear sky'],
  1: ['Clear', 'Mainly clear'],
  2: ['Clouds', 'Partly cloudy'],
  3: ['Clouds', 'Overcast'],
  45: ['Fog', 'Fog'],
  48: ['Fog', 'Freezing fog'],
  51: ['Drizzle', 'Light drizzle'],
  53: ['Drizzle', 'Drizzle'],
  55: ['Drizzle', 'Heavy drizzle'],
  56: ['Drizzle', 'Light freezing drizzle'],
  57: ['Drizzle', 'Freezing drizzle'],
  61: ['Rain', 'Light rain'],
  63: ['Rain', 'Rain'],
  65: ['Rain', 'Heavy rain'],
  66: ['Rain', 'Light freezing rain'],
  67: ['Rain', 'Freezing rain'],
  71: ['Snow', 'Light snow'],
  73: ['Snow', 'Snow'],
  75: ['Snow', 'Heavy snow'],
  77: ['Snow', 'Snow grains'],
  80: ['Rain', 'Light rain showers'],
  81: ['Rain', 'Rain showers'],
  82: ['Rain', 'Violent rain showers'],
  85: ['Snow', 'Light snow showers'],
  86: ['Snow', 'Snow showers'],
  95: ['Thunderstorm', 'Thunderstorm'],
  96: ['Thunderstorm', 'Thunderstorm with hail'],
  99: ['Thunderstorm', 'Thunderstorm with heavy hail'],
};

const ICONS = {
  Clear: '/icons/sunny.png',
  Clouds: '/icons/cloudy.png',
  Fog: '/icons/fog.png',
  Drizzle: '/icons/rainy.png',
  Rain: '/icons/rainy.png',
  Snow: '/icons/snow.png',
  Thunderstorm: '/icons/storm.png',
};

export const getWeatherCondition = (code) => {
  const [main, description] = WMO_CODES[code] ?? ['Unknown', 'Unknown conditions'];
  return { main, description };
};

export const getWeatherIconPath = (condition, isDay = true) => {
  if (condition === 'Clear' && !isDay) return '/icons/moon.svg';
  return ICONS[condition] ?? '/icons/thermometer.png';
};

export const getWindDirection = (degrees) => {
  if (!Number.isFinite(degrees)) return '';
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
  return directions[index];
};

export const buildForecastUrl = (latitude, longitude, units = 'metric') => {
  const imperial = units === 'imperial';
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: CURRENT_FIELDS.join(','),
    daily: DAILY_FIELDS.join(','),
    hourly: HOURLY_FIELDS.join(','),
    temperature_unit: imperial ? 'fahrenheit' : 'celsius',
    wind_speed_unit: imperial ? 'mph' : 'ms',
    timezone: 'auto',
    timeformat: 'unixtime',
    forecast_days: String(FORECAST_DAYS),
    forecast_hours: String(HOURLY_SLOTS * HOURLY_STEP),
  });
  return `${FORECAST_URL}?${params}`;
};

const round = (value) => (Number.isFinite(value) ? Math.round(value) : null);
const roundOne = (value) => (Number.isFinite(value) ? Math.round(value * 10) / 10 : null);

export const normalizeForecast = (data, units = 'metric') => {
  const { current, daily, hourly } = data;
  const condition = getWeatherCondition(current.weather_code);

  const days = daily.time.slice(0, FORECAST_DAYS).map((date, i) => ({
    date,
    tempMin: round(daily.temperature_2m_min[i]),
    tempMax: round(daily.temperature_2m_max[i]),
    ...getWeatherCondition(daily.weather_code[i]),
  }));

  const hours = hourly.time
    .map((time, i) => ({
      time,
      temperature: round(hourly.temperature_2m[i]),
      isDay: hourly.is_day?.[i] !== 0,
      ...getWeatherCondition(hourly.weather_code[i]),
    }))
    .filter((_, i) => i % HOURLY_STEP === 0)
    .slice(0, HOURLY_SLOTS);

  return {
    units,
    timezone: data.timezone,
    utcOffsetSeconds: data.utc_offset_seconds ?? 0,
    current: {
      time: current.time,
      temperature: round(current.temperature_2m),
      feelsLike: round(current.apparent_temperature),
      humidity: round(current.relative_humidity_2m),
      pressure: round(current.pressure_msl),
      windSpeed: roundOne(current.wind_speed_10m),
      windDirection: round(current.wind_direction_10m),
      visibility: Number.isFinite(current.visibility) ? current.visibility : null,
      isDay: current.is_day !== 0,
      ...condition,
    },
    today: {
      tempMin: days[0]?.tempMin ?? null,
      tempMax: days[0]?.tempMax ?? null,
      sunrise: daily.sunrise?.[0] ?? null,
      sunset: daily.sunset?.[0] ?? null,
      uvIndex: roundOne(daily.uv_index_max?.[0]),
    },
    daily: days,
    hourly: hours,
  };
};

export const getWeather = async (latitude, longitude, units = 'metric', { signal } = {}) => {
  const data = await fetchJson(buildForecastUrl(latitude, longitude, units), {
    signal,
    errorMessage: 'Could not load the weather',
  });
  return normalizeForecast(data, units);
};

const formatInZone = (unixSeconds, { timezone, utcOffsetSeconds = 0 } = {}, options) => {
  if (timezone) {
    try {
      return new Intl.DateTimeFormat('en-US', { ...options, timeZone: timezone }).format(unixSeconds * 1000);
    } catch {
    }
  }
  return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(
    (unixSeconds + utcOffsetSeconds) * 1000,
  );
};

export const formatTime = (unixSeconds, zone) =>
  formatInZone(unixSeconds, zone, { hour: 'numeric', minute: '2-digit' });

export const formatHour = (unixSeconds, zone) => formatInZone(unixSeconds, zone, { hour: 'numeric' });

export const formatWeekday = (unixSeconds, zone) => formatInZone(unixSeconds, zone, { weekday: 'short' });

export const formatDegrees = (value) => (value == null ? '–' : `${value}°`);

export const formatWindSpeed = (speed, units) =>
  speed == null ? '–' : `${speed} ${units === 'imperial' ? 'mph' : 'm/s'}`;

export const formatUvIndex = (uv) => {
  if (uv == null) return '–';
  const level = uv < 3 ? 'Low' : uv < 6 ? 'Moderate' : uv < 8 ? 'High' : uv < 11 ? 'Very high' : 'Extreme';
  return `${Math.round(uv)} · ${level}`;
};

export const formatVisibility = (meters, units) => {
  if (meters == null) return '–';
  if (units === 'imperial') return `${(meters / 1609.344).toFixed(1)} mi`;
  return `${(meters / 1000).toFixed(1)} km`;
};
