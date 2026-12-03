import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { forecastResponse, geocodingResponse, jsonResponse } from '../../test/fixtures';
import WeatherDisplay from './WeatherDisplay';

const ipLocation = { success: true, latitude: 51.5, longitude: -0.12, city: 'London', region: 'England', country: 'United Kingdom' };

let forecastRequests;

const mockNetwork = ({ geocoding = geocodingResponse } = {}) => {
  forecastRequests = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((input) => {
      const url = new URL(input);
      if (url.hostname === 'ipwho.is') return jsonResponse(ipLocation);
      if (url.hostname === 'geocoding-api.open-meteo.com') return jsonResponse(geocoding);
      if (url.hostname === 'api.open-meteo.com') {
        forecastRequests.push(url.searchParams);
        return jsonResponse(forecastResponse);
      }
      return Promise.reject(new Error(`Unexpected request: ${url}`));
    }),
  );
};

const lastForecast = () => {
  const params = forecastRequests.at(-1);
  return {
    latitude: params.get('latitude'),
    longitude: params.get('longitude'),
    unit: params.get('temperature_unit'),
  };
};

beforeEach(() => {
  vi.stubGlobal('navigator', { ...navigator, geolocation: undefined });
  mockNetwork();
});

afterEach(() => vi.unstubAllGlobals());

describe('WeatherDisplay', () => {
  it('shows the weather for the detected location', async () => {
    render(<WeatherDisplay />);

    expect(await screen.findByRole('heading', { level: 2, name: 'London' })).toBeInTheDocument();
    expect(screen.getByText('Approximate location, based on your IP address')).toBeInTheDocument();
    expect(screen.getByText('Overcast')).toBeInTheDocument();
    expect(screen.getByText('16.9 km')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '5-Day Forecast' })).toBeInTheDocument();
    expect(lastForecast()).toEqual({ latitude: '51.5', longitude: '-0.12', unit: 'celsius' });
  });

  it('uses the exact coordinates of the chosen suggestion', async () => {
    render(<WeatherDisplay />);
    await screen.findByRole('heading', { level: 2, name: 'London' });

    await userEvent.type(screen.getByRole('combobox'), 'Paris');
    await userEvent.click(await screen.findByText('Texas, United States'));

    await screen.findByText('Texas, United States', { selector: '.current__region' });
    expect(lastForecast()).toMatchObject({ latitude: '33.66094', longitude: '-95.55551' });
  });

  it('keeps the searched city when switching units', async () => {
    render(<WeatherDisplay />);
    await screen.findByRole('heading', { level: 2, name: 'London' });

    await userEvent.type(screen.getByRole('combobox'), 'Paris{Enter}');
    await screen.findByRole('heading', { level: 2, name: 'Paris' });

    await userEvent.click(screen.getByRole('switch', { name: 'Show temperatures in Fahrenheit' }));

    await waitFor(() =>
      expect(lastForecast()).toEqual({ latitude: '48.85341', longitude: '2.3488', unit: 'fahrenheit' }),
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Paris' })).toBeInTheDocument();
    expect(window.localStorage.getItem('weather-display:units')).toBe('"imperial"');
  });

  it('remembers the unit preference', async () => {
    window.localStorage.setItem('weather-display:units', '"imperial"');
    render(<WeatherDisplay />);

    await screen.findByRole('heading', { level: 2, name: 'London' });
    expect(screen.getByRole('switch')).toBeChecked();
    expect(lastForecast().unit).toBe('fahrenheit');
  });

  it('reports an unknown city without losing the current weather', async () => {
    mockNetwork({ geocoding: {} });
    render(<WeatherDisplay />);
    await screen.findByRole('heading', { level: 2, name: 'London' });

    await userEvent.type(screen.getByRole('combobox'), 'Atlantis{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent('No city found matching "Atlantis".');
    expect(screen.getByRole('heading', { level: 2, name: 'London' })).toBeInTheDocument();
  });

  it('keeps the weather on screen when a refresh fails', async () => {
    render(<WeatherDisplay />);
    await screen.findByRole('heading', { level: 2, name: 'London' });

    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    await userEvent.click(screen.getByRole('switch'));

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't refresh the weather.");
    expect(screen.getByRole('heading', { level: 2, name: 'London' })).toBeInTheDocument();
    expect(screen.getByText('C', { selector: '.current__temp-unit' })).toBeInTheDocument();
  });

  it('ignores an Enter search the user has typed over', async () => {
    let resolveSearch;
    forecastRequests = [];
    vi.stubGlobal(
      'fetch',
      vi.fn((input) => {
        const url = new URL(input);
        if (url.hostname === 'ipwho.is') return jsonResponse(ipLocation);
        if (url.hostname === 'geocoding-api.open-meteo.com') {
          if (url.searchParams.get('count') === '1') {
            return new Promise((resolve) => {
              resolveSearch = () => resolve(new Response(JSON.stringify(geocodingResponse)));
            });
          }
          return jsonResponse(geocodingResponse);
        }
        forecastRequests.push(url.searchParams);
        return jsonResponse(forecastResponse);
      }),
    );
    render(<WeatherDisplay />);
    await screen.findByRole('heading', { level: 2, name: 'London' });

    const input = screen.getByRole('combobox');
    await userEvent.type(input, 'Paris{Enter}');
    await userEvent.type(input, ' and more');
    resolveSearch();

    await waitFor(() => expect(input).toHaveValue('Paris and more'));
    expect(screen.getByRole('heading', { level: 2, name: 'London' })).toBeInTheDocument();
    expect(lastForecast().latitude).toBe('51.5');
  });

  it('says so when re-detecting the location fails', async () => {
    render(<WeatherDisplay />);
    await screen.findByRole('heading', { level: 2, name: 'London' });

    vi.stubGlobal('fetch', vi.fn(() => jsonResponse({}, { status: 429 })));
    await userEvent.click(screen.getByRole('button', { name: 'Show weather for my current location' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Showing your last known location.');
    expect(screen.getByRole('heading', { level: 2, name: 'London' })).toBeInTheDocument();
  });

  it('offers a retry when the weather cannot be loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input) =>
        new URL(input).hostname === 'ipwho.is' ? jsonResponse(ipLocation) : jsonResponse({}, { status: 503 }),
      ),
    );
    render(<WeatherDisplay />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the weather (HTTP 503).');

    mockNetwork();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'London' })).toBeInTheDocument();
  });

  it('switches to dark mode and back', async () => {
    render(<WeatherDisplay />);
    const button = screen.getByRole('button', { name: 'Dark mode' });

    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement.dataset.theme).toBe('light');

    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('weather-display:theme')).toBe('dark');

    await userEvent.click(button);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('weather-display:theme')).toBeNull();
  });
});
