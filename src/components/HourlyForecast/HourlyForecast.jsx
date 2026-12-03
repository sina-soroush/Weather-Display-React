import { formatDegrees, formatHour, getWeatherIconPath } from '../../services/weatherService';
import './HourlyForecast.scss';

const HourlyForecast = ({ hours, zone }) => (
  <section className="hourly" aria-labelledby="hourly-title">
    <h3 id="hourly-title">Next 24 Hours</h3>
    <ol className="hourly__list">
      {hours.map((hour, index) => (
        <li key={hour.time} className="hourly__item" style={{ '--i': index }}>
          <span className="hourly__time">{index === 0 ? 'Now' : formatHour(hour.time, zone)}</span>
          <img
            className="hourly__icon"
            src={getWeatherIconPath(hour.main, hour.isDay)}
            alt={hour.description}
            title={hour.description}
            width="40"
            height="40"
            loading="lazy"
          />
          <span className="hourly__temp">{formatDegrees(hour.temperature)}</span>
        </li>
      ))}
    </ol>
  </section>
);

export default HourlyForecast;
