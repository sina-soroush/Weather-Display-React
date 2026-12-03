import { afterEach, describe, expect, it, vi } from 'vitest';
import { forecastResponse, jsonResponse } from '../test/fixtures';
import {
  buildForecastUrl,
  formatHour,
  formatTime,
  formatUvIndex,
  formatVisibility,
  formatWeekday,
  getWeather,
  getWeatherCondition,
  getWeatherIconPath,
  getWindDirection,
  normalizeForecast,
} from './weatherService';

const newYork = { timezone: 'America/New_York', utcOffsetSeconds: -18000 };

afterEach(() => vi.unstubAllGlobals());

describe('getWeatherCondition', () => {
  it.each([
    [0, 'Clear', 'Clear sky'],
    [2, 'Clouds', 'Partly cloudy'],
    [3, 'Clouds', 'Overcast'],
    [53, 'Drizzle', 'Drizzle'],
    [65, 'Rain', 'Heavy rain'],
    [86, 'Snow', 'Snow showers'],
    [99, 'Thunderstorm', 'Thunderstorm with heavy hail'],
  ])('maps WMO code %i to %s / %s', (code, main, description) => {
    expect(getWeatherCondition(code)).toEqual({ main, description });
  });

  it('shows a moon for clear nights only', () => {
    expect(getWeatherIconPath('Clear', false)).toBe('/icons/moon.svg');
    expect(getWeatherIconPath('Clear', true)).toBe('/icons/sunny.png');
    expect(getWeatherIconPath('Rain', false)).toBe('/icons/rainy.png');
  });

  it('handles unknown codes', () => {
    expect(getWeatherCondition(42)).toEqual({ main: 'Unknown', description: 'Unknown conditions' });
    expect(getWeatherIconPath('Unknown')).toBe('/icons/thermometer.png');
  });
});

describe('getWindDirection', () => {
  it.each([
    [0, 'N'],
    [44, 'NE'],
    [180, 'S'],
    [350, 'N'],
    [360, 'N'],
    [-90, 'W'],
  ])('%i° is %s', (degrees, expected) => {
    expect(getWindDirection(degrees)).toBe(expected);
  });

  it('returns an empty string without data', () => {
    expect(getWindDirection(undefined)).toBe('');
    expect(getWindDirection(null)).toBe('');
  });
});

describe('date formatting in the location time zone', () => {
  const thursdayMidnightNY = 1796274000;

  it('uses the location weekday, not the viewer one', () => {
    expect(formatWeekday(thursdayMidnightNY, newYork)).toBe('Thu');
  });

  it('falls back to the fixed offset when the zone name is unknown', () => {
    expect(formatWeekday(thursdayMidnightNY, { timezone: 'Not/AZone', utcOffsetSeconds: -18000 })).toBe('Thu');
    expect(formatWeekday(thursdayMidnightNY, { utcOffsetSeconds: -18000 })).toBe('Thu');
  });

  it('formats times and hours', () => {
    expect(formatTime(1796299800, newYork)).toBe('7:10 AM');
    expect(formatHour(1796281200 + 3 * 3600, newYork)).toBe('5 AM');
  });
});

describe('unit formatting', () => {
  it('formats visibility in km or miles', () => {
    expect(formatVisibility(16900, 'metric')).toBe('16.9 km');
    expect(formatVisibility(16093.44, 'imperial')).toBe('10.0 mi');
    expect(formatVisibility(null, 'metric')).toBe('–');
  });

  it('labels the UV index', () => {
    expect(formatUvIndex(2.35)).toBe('2 · Low');
    expect(formatUvIndex(6)).toBe('6 · High');
    expect(formatUvIndex(11.2)).toBe('11 · Extreme');
    expect(formatUvIndex(null)).toBe('–');
  });
});

describe('buildForecastUrl', () => {
  it('requests metric units by default', () => {
    const url = new URL(buildForecastUrl(51.5, -0.12));
    expect(url.searchParams.get('temperature_unit')).toBe('celsius');
    expect(url.searchParams.get('wind_speed_unit')).toBe('ms');
    expect(url.searchParams.get('timeformat')).toBe('unixtime');
    expect(url.searchParams.get('current')).toContain('visibility');
    expect(url.searchParams.get('daily')).toContain('sunrise');
  });

  it('requests imperial units', () => {
    const url = new URL(buildForecastUrl(40.71, -74, 'imperial'));
    expect(url.searchParams.get('temperature_unit')).toBe('fahrenheit');
    expect(url.searchParams.get('wind_speed_unit')).toBe('mph');
    expect(url.searchParams.get('latitude')).toBe('40.71');
  });
});

describe('normalizeForecast', () => {
  const weather = normalizeForecast(forecastResponse, 'imperial');

  it('uses real values instead of placeholders', () => {
    expect(weather.current).toMatchObject({
      temperature: 38,
      feelsLike: 31,
      humidity: 61,
      pressure: 1022,
      windSpeed: 4.2,
      windDirection: 352,
      visibility: 16900,
      main: 'Clouds',
      description: 'Overcast',
      isDay: false,
    });
    expect(weather.today).toEqual({
      tempMin: 35,
      tempMax: 52,
      sunrise: 1796299800,
      sunset: 1796333700,
      uvIndex: 2.4,
    });
    expect(weather.units).toBe('imperial');
    expect(weather.timezone).toBe('America/New_York');
  });

  it('returns 5 days and 8 three-hourly slots', () => {
    expect(weather.daily).toHaveLength(5);
    expect(weather.daily[4]).toMatchObject({ tempMin: 31, tempMax: 45, main: 'Thunderstorm' });
    expect(weather.hourly).toHaveLength(8);
    expect(weather.hourly.map((h) => h.isDay)).toEqual([false, false, true, true, true, false, false, false]);
    expect(weather.hourly.map((h) => h.time - weather.hourly[0].time)).toEqual(
      [0, 3, 6, 9, 12, 15, 18, 21].map((h) => h * 3600),
    );
  });
});

describe('getWeather', () => {
  it('fetches once and normalizes the result', async () => {
    const fetchMock = vi.fn(() => jsonResponse(forecastResponse));
    vi.stubGlobal('fetch', fetchMock);

    const weather = await getWeather(40.71, -74, 'imperial');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(weather.current.temperature).toBe(38);
  });

  it('reports HTTP errors', async () => {
    vi.stubGlobal('fetch', vi.fn(() => jsonResponse({ reason: 'bad' }, { status: 400 })));
    await expect(getWeather(0, 0)).rejects.toThrow('Could not load the weather (HTTP 400).');
  });

  it('turns network failures into a readable message', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(getWeather(0, 0)).rejects.toThrow(/network error/);
  });
});
