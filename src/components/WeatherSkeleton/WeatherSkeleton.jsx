import './WeatherSkeleton.scss';

const Bone = ({ variant }) => <span className={`skeleton__bone skeleton__bone--${variant}`} />;

const WeatherSkeleton = ({ message }) => (
  <div className="skeleton" role="status">
    <p className="skeleton__message">{message}</p>

    <div className="skeleton__card" aria-hidden="true">
      <div className="skeleton__top">
        <div className="skeleton__stack">
          <Bone variant="title" />
          <Bone variant="line" />
          <Bone variant="short" />
        </div>
        <div className="skeleton__stack skeleton__stack--end">
          <Bone variant="temp" />
          <Bone variant="line" />
        </div>
      </div>
      <div className="skeleton__tiles">
        {Array.from({ length: 8 }, (_, i) => (
          <Bone key={i} variant="tile" />
        ))}
      </div>
    </div>

    <div className="skeleton__card" aria-hidden="true">
      <div className="skeleton__tiles skeleton__tiles--hourly">
        {Array.from({ length: 8 }, (_, i) => (
          <Bone key={i} variant="hour" />
        ))}
      </div>
    </div>
  </div>
);

export default WeatherSkeleton;
