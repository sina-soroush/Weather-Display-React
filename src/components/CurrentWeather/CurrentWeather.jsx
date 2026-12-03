import {
  formatDegrees as degrees,
  formatTime,
  formatUvIndex,
  formatVisibility,
  formatWindSpeed,
  getWeatherIconPath,
  getWindDirection,
} from '../../services/weatherService';
import AnimatedNumber from '../AnimatedNumber/AnimatedNumber';
import { PinIcon, SunriseIcon, SunsetIcon } from '../Icons/Icons';
import './CurrentWeather.scss';

const SOURCE_LABELS = {
  gps: 'Your current location',
  ip: 'Approximate location, based on your IP address',
};

const CurrentWeather = ({ place, weather }) => {
  const { current, today, units } = weather;
  const zone = { timezone: weather.timezone, utcOffsetSeconds: weather.utcOffsetSeconds };
  const region = [place.region, place.country].filter(Boolean).join(', ');
  const wind = [formatWindSpeed(current.windSpeed, units), getWindDirection(current.windDirection)]
    .filter(Boolean)
    .join(' ');

  const details = [
    { label: 'Feels like', value: degrees(current.feelsLike) },
    { label: 'Humidity', value: current.humidity == null ? '–' : `${current.humidity}%` },
    { label: 'Wind', value: wind },
    { label: 'Pressure', value: current.pressure == null ? '–' : `${current.pressure} hPa` },
    { label: 'Visibility', value: formatVisibility(current.visibility, units) },
    { label: 'UV index', value: formatUvIndex(today.uvIndex) },
    today.sunrise && { label: 'Sunrise', icon: <SunriseIcon className="icon" />, value: formatTime(today.sunrise, zone) },
    today.sunset && { label: 'Sunset', icon: <SunsetIcon className="icon" />, value: formatTime(today.sunset, zone) },
  ].filter(Boolean);

  return (
    <section className="current" aria-labelledby="current-title">
      <div className="current__top">
        <header className="current__location">
          <h2 id="current-title">{place.name || 'Your location'}</h2>
          {region && <p className="current__region">{region}</p>}
        </header>

        {SOURCE_LABELS[place.source] && (
          <p className="current__source">
            <PinIcon className="icon" />
            <span>{SOURCE_LABELS[place.source]}</span>
          </p>
        )}

        <div className="current__now">
          <div className="current__main">
            <img
              key={current.main + current.isDay}
              className="current__icon"
              src={getWeatherIconPath(current.main, current.isDay)}
              alt=""
              width="88"
              height="88"
            />
            <p className="current__temp">
              <span className="current__temp-value">
                {current.temperature == null ? '–' : <><AnimatedNumber value={current.temperature} />°</>}
              </span>
              <span className="current__temp-unit">{units === 'imperial' ? 'F' : 'C'}</span>
            </p>
          </div>
          <p className="current__description">{current.description}</p>
          <p className="current__range">
            <span>
              <span aria-hidden="true">H: </span>
              <span className="visually-hidden">High </span>
              {degrees(today.tempMax)}
            </span>
            <span>
              <span aria-hidden="true">L: </span>
              <span className="visually-hidden">Low </span>
              {degrees(today.tempMin)}
            </span>
          </p>
        </div>
      </div>

      <dl className="current__details">
        {details.map(({ label, icon, value }, index) => (
          <div key={label} className="current__detail" style={{ '--i': index }}>
            <dt>
              {icon}
              {label}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <p className="current__updated">Updated {formatTime(current.time, zone)} local time</p>
    </section>
  );
};

export default CurrentWeather;
