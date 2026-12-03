export const forecastResponse = {
  latitude: 40.71,
  longitude: -73.99,
  utc_offset_seconds: -18000,
  timezone: 'America/New_York',
  current: {
    time: 1796283900,
    temperature_2m: 37.9,
    relative_humidity_2m: 61,
    apparent_temperature: 31.26,
    is_day: 0,
    weather_code: 3,
    pressure_msl: 1021.64,
    wind_speed_10m: 4.24,
    wind_direction_10m: 352,
    visibility: 16900,
  },
  daily: {
    time: [1796274000, 1796360400, 1796446800, 1796533200, 1796619600],
    weather_code: [3, 61, 71, 0, 95],
    temperature_2m_max: [52.4, 40.1, 33.6, 30.2, 45],
    temperature_2m_min: [35.2, 30.9, 21.4, 18.8, 31],
    sunrise: [1796299800, 1796386260, 1796472720, 1796559180, 1796645640],
    sunset: [1796333700, 1796420100, 1796506500, 1796592900, 1796679300],
    uv_index_max: [2.35, 1.1, 3.9, 0.4, 2],
  },
  hourly: {
    time: Array.from({ length: 24 }, (_, i) => 1796281200 + i * 3600),
    temperature_2m: Array.from({ length: 24 }, (_, i) => 38 + i * 0.5),
    weather_code: Array.from({ length: 24 }, (_, i) => (i < 12 ? 0 : 61)),
    is_day: Array.from({ length: 24 }, (_, i) => (i >= 5 && i < 15 ? 1 : 0)),
  },
};

export const geocodingResponse = {
  results: [
    {
      id: 2988507,
      name: 'Paris',
      latitude: 48.85341,
      longitude: 2.3488,
      country: 'France',
      admin1: 'Île-de-France',
    },
    {
      id: 4717560,
      name: 'Paris',
      latitude: 33.66094,
      longitude: -95.55551,
      country: 'United States',
      admin1: 'Texas',
    },
  ],
};

export const jsonResponse = (body, { status = 200 } = {}) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
