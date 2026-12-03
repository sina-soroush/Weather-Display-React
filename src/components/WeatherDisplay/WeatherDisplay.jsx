import { useRef, useState } from 'react';
import useCitySuggestions from '../../hooks/useCitySuggestions';
import useGeolocation from '../../hooks/useGeolocation';
import useStoredState from '../../hooks/useStoredState';
import useTheme from '../../hooks/useTheme';
import useWeather from '../../hooks/useWeather';
import { findPlace, MIN_QUERY_LENGTH } from '../../services/locationService';
import { runThemeTransition } from '../../utils/themeTransition';
import Button from '../Button/Button';
import CurrentWeather from '../CurrentWeather/CurrentWeather';
import Forecast from '../Forecast/Forecast';
import HourlyForecast from '../HourlyForecast/HourlyForecast';
import { AlertIcon, LocateIcon } from '../Icons/Icons';
import SearchBar from '../SearchBar/SearchBar';
import StatusCard from '../StatusCard/StatusCard';
import ThemeToggle from '../ThemeToggle/ThemeToggle';
import Toggle from '../Toggle/Toggle';
import WeatherSkeleton from '../WeatherSkeleton/WeatherSkeleton';
import './WeatherDisplay.scss';

const UNITS = ['metric', 'imperial'];
const isUnits = (value) => UNITS.includes(value);

const Notice = ({ children, actionLabel, onAction }) => (
  <div className="weather-display__notice" role="alert">
    <AlertIcon className="icon" />
    <p>{children}</p>
    {onAction && (
      <button type="button" className="weather-display__notice-action" onClick={onAction}>
        {actionLabel}
      </button>
    )}
  </div>
);

const WeatherDisplay = () => {
  const { location: detectedPlace, loading: locating, error: locateError, locate } = useGeolocation();
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [units, setUnits] = useStoredState('weather-display:units', 'metric', isUnits);
  const { theme, setTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [searchError, setSearchError] = useState(null);
  const [searching, setSearching] = useState(false);
  const searchRequest = useRef(0);

  const place = selectedPlace ?? detectedPlace;
  const { weather, loading: weatherLoading, error: weatherError, reload } = useWeather(place, units);
  const { suggestions, loading: suggestionsLoading, error: suggestionsError } = useCitySuggestions(query);

  const resetSearch = () => {
    searchRequest.current += 1;
    setSearchError(null);
    setSearching(false);
  };

  const choosePlace = (nextPlace) => {
    resetSearch();
    setSelectedPlace(nextPlace);
    setQuery('');
  };

  const searchFor = async (text) => {
    const request = ++searchRequest.current;
    setSearchError(null);
    setSearching(true);
    try {
      const found = await findPlace(text);
      if (request === searchRequest.current) choosePlace(found);
    } catch (error) {
      if (request !== searchRequest.current) return;
      setSearchError(error.message);
      setSearching(false);
    }
  };

  const showMyLocation = () => {
    resetSearch();
    setSelectedPlace(null);
    setQuery('');
    locate();
  };

  const handleQueryChange = (text) => {
    resetSearch();
    setQuery(text);
  };

  let notice = null;
  if (searchError) {
    notice = <Notice>{searchError}</Notice>;
  } else if (weather && weatherError) {
    notice = (
      <Notice actionLabel="Try again" onAction={reload}>
        Couldn't refresh the weather. {weatherError}
      </Notice>
    );
  } else if (!selectedPlace && detectedPlace && locateError) {
    notice = (
      <Notice actionLabel="Try again" onAction={locate}>
        {locateError} Showing your last known location.
      </Notice>
    );
  }

  let content;
  if (weather && place) {
    content = (
      <div
        key={`${place.latitude},${place.longitude}`}
        className={`weather-display__content${weatherLoading ? ' is-refreshing' : ''}`}
        aria-busy={weatherLoading}
      >
        <CurrentWeather place={place} weather={weather} />
        <HourlyForecast hours={weather.hourly} zone={weather} />
        <Forecast days={weather.daily} zone={weather} />
      </div>
    );
  } else if (place && weatherError) {
    content = (
      <StatusCard title="Couldn't load the weather" message={weatherError} onRetry={reload} />
    );
  } else if (place) {
    content = <WeatherSkeleton message={`Loading the weather for ${place.name || 'your location'}…`} />;
  } else if (locating) {
    content = <WeatherSkeleton message="Finding your location… Allow location access, or search for a city above." />;
  } else {
    content = (
      <StatusCard
        title="Where are you?"
        message={`${locateError ?? ''} Search for a city above, or try detecting your location again.`.trim()}
        onRetry={locate}
      />
    );
  }

  return (
    <main className="weather-display">
      <header className="weather-display__header">
        <h1>Weather Display</h1>
        <img className="weather-display__logo" src="/icons/thermometer.png" alt="" width="72" height="72" />
        <div className="weather-display__controls">
          <div className="units-toggle">
            <span className={units === 'metric' ? 'is-active' : ''} aria-hidden="true">
              °C
            </span>
            <Toggle
              checked={units === 'imperial'}
              onChange={(imperial) => setUnits(imperial ? 'imperial' : 'metric')}
              label="Show temperatures in Fahrenheit"
            />
            <span className={units === 'imperial' ? 'is-active' : ''} aria-hidden="true">
              °F
            </span>
          </div>
          <ThemeToggle theme={theme} onToggle={(next, origin) => runThemeTransition(() => setTheme(next), origin)} />
        </div>
      </header>

      <div className="weather-display__search">
        <SearchBar
          value={query}
          onChange={handleQueryChange}
          onSubmit={searchFor}
          onSelect={choosePlace}
          suggestions={suggestions}
          loading={suggestionsLoading || searching}
          error={suggestionsError}
          minLength={MIN_QUERY_LENGTH}
        />
        <Button
          variant="icon-btn"
          icon={<LocateIcon />}
          onClick={showMyLocation}
          disabled={locating}
          aria-label="Show weather for my current location"
          title="My location"
        />
      </div>

      {notice}

      {content}

      <footer className="weather-display__footer">
        <p>
          Weather data by{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo.com
          </a>{' '}
          (CC BY 4.0). Place names ©{' '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap contributors
          </a>
          .
        </p>
      </footer>
    </main>
  );
};

export default WeatherDisplay;
