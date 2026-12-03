import { formatDegrees, formatWeekday, getWeatherIconPath } from '../../services/weatherService';
import { getRangeBars } from './rangeBars';
import './Forecast.scss';

const Forecast = ({ days, zone }) => {
  const bars = getRangeBars(days);

  return (
    <section className="forecast" aria-labelledby="forecast-title">
      <h3 id="forecast-title">{days.length}-Day Forecast</h3>
      <ol className="forecast__days">
        {days.map((day, index) => (
          <li key={day.date} className="forecast__day" style={{ '--i': index }}>
            <span className="forecast__name">{index === 0 ? 'Today' : formatWeekday(day.date, zone)}</span>
            <img
              className="forecast__icon"
              src={getWeatherIconPath(day.main)}
              alt={day.description}
              title={day.description}
              width="36"
              height="36"
              loading="lazy"
            />
            <span className="forecast__high">
              <span className="visually-hidden">High </span>
              {formatDegrees(day.tempMax)}
            </span>
            <span className="forecast__track" aria-hidden="true">
              <span
                className="forecast__fill"
                style={{ bottom: `${bars[index].bottom}%`, height: `${bars[index].height}%` }}
              />
            </span>
            <span className="forecast__low">
              <span className="visually-hidden">Low </span>
              {formatDegrees(day.tempMin)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default Forecast;
