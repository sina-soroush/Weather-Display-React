import { afterEach, describe, expect, it, vi } from 'vitest';
import { geocodingResponse, jsonResponse } from '../test/fixtures';
import { detectLocation, findPlace, getLocationByIP, POSITION_WAIT_MS, searchPlaces } from './locationService';

afterEach(() => vi.unstubAllGlobals());

describe('searchPlaces', () => {
  it('does not call the API for very short queries', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    expect(await searchPlaces(' p ')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps geocoding results to places', async () => {
    const fetchMock = vi.fn(() => jsonResponse(geocodingResponse));
    vi.stubGlobal('fetch', fetchMock);

    const places = await searchPlaces('Paris', { limit: 2 });

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.hostname).toBe('geocoding-api.open-meteo.com');
    expect(url.searchParams.get('name')).toBe('Paris');
    expect(url.searchParams.get('count')).toBe('2');
    expect(places[1]).toEqual({
      id: '4717560',
      name: 'Paris',
      region: 'Texas',
      country: 'United States',
      latitude: 33.66094,
      longitude: -95.55551,
      source: 'search',
    });
  });

  it('returns an empty list when nothing matches', async () => {
    vi.stubGlobal('fetch', vi.fn(() => jsonResponse({ generationtime_ms: 0.1 })));
    expect(await searchPlaces('zzqqxx')).toEqual([]);
  });
});

describe('findPlace', () => {
  it('returns the best match', async () => {
    vi.stubGlobal('fetch', vi.fn(() => jsonResponse(geocodingResponse)));
    await expect(findPlace('Paris')).resolves.toMatchObject({ country: 'France' });
  });

  it('explains when no city matches', async () => {
    vi.stubGlobal('fetch', vi.fn(() => jsonResponse({})));
    await expect(findPlace('  Atlantis ')).rejects.toThrow('No city found matching "Atlantis".');
  });
});

describe('location detection', () => {
  const ipBody = { success: true, latitude: 51.5, longitude: -0.12, city: 'London', region: 'England', country: 'United Kingdom' };
  const london = { latitude: 51.5, longitude: -0.12, name: 'London', region: 'England', country: 'United Kingdom' };

  it('reads an IP-based location', async () => {
    vi.stubGlobal('fetch', vi.fn(() => jsonResponse(ipBody)));
    await expect(getLocationByIP()).resolves.toEqual(london);
  });

  it('tries the next IP provider when one is rate limited', async () => {
    const fetchMock = vi.fn((input) => {
      const { hostname } = new URL(input);
      if (hostname === 'ipwho.is') return jsonResponse({ success: false, message: 'Rate limited' });
      if (hostname === 'ipinfo.io') return jsonResponse({}, { status: 429 });
      return jsonResponse({ latitude: '51.5', longitude: '-0.12', city: 'London', region: 'England', country: 'United Kingdom' });
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(getLocationByIP()).resolves.toEqual(london);
    expect(fetchMock.mock.calls.map(([url]) => new URL(url).hostname)).toEqual([
      'ipwho.is',
      'ipinfo.io',
      'get.geojs.io',
    ]);
  });

  it('reads coordinates and the country code from ipinfo', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input) =>
        new URL(input).hostname === 'ipinfo.io'
          ? jsonResponse({ loc: '51.5,-0.12', city: 'London', region: 'England', country: 'GB' })
          : jsonResponse({}, { status: 503 }),
      ),
    );
    await expect(getLocationByIP()).resolves.toEqual(london);
  });

  it('fails when every IP provider fails', async () => {
    vi.stubGlobal('fetch', vi.fn(() => jsonResponse({}, { status: 429 })));
    await expect(getLocationByIP()).rejects.toThrow('IP location lookup failed.');
  });

  it('falls back to the IP location when geolocation is unavailable', async () => {
    vi.stubGlobal('navigator', { geolocation: undefined });
    vi.stubGlobal('fetch', vi.fn(() => jsonResponse(ipBody)));

    await expect(detectLocation()).resolves.toMatchObject({ name: 'London', source: 'ip' });
  });

  it('uses GPS and reverse geocoding when allowed', async () => {
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (resolve) => resolve({ coords: { latitude: 48.85, longitude: 2.35 } }),
      },
    });
    const fetchMock = vi.fn(() => jsonResponse({ address: { city: 'Paris', state: 'Île-de-France', country: 'France' } }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(detectLocation()).resolves.toEqual({
      id: 'gps',
      latitude: 48.85,
      longitude: 2.35,
      name: 'Paris',
      region: 'Île-de-France',
      country: 'France',
      source: 'gps',
    });
    expect(new URL(fetchMock.mock.calls[0][0]).hostname).toBe('nominatim.openstreetmap.org');
  });

  it('falls back to IP when the permission prompt is never answered', async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: () => {} } });
      vi.stubGlobal('fetch', vi.fn(() => jsonResponse(ipBody)));

      const detected = detectLocation();
      await vi.advanceTimersByTimeAsync(POSITION_WAIT_MS);

      await expect(detected).resolves.toMatchObject({ name: 'London', source: 'ip' });
    } finally {
      vi.useRealTimers();
    }
  });

  it('explains when every method fails', async () => {
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (_resolve, reject) => reject({ code: 1, PERMISSION_DENIED: 1 }),
      },
    });
    vi.stubGlobal('fetch', vi.fn(() => jsonResponse({}, { status: 429 })));

    await expect(detectLocation()).rejects.toThrow(
      "We couldn't detect your location. Location permission was denied.",
    );
  });
});
