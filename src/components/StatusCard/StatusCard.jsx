import Button from '../Button/Button';
import { AlertIcon, RefreshIcon } from '../Icons/Icons';
import './StatusCard.scss';

const StatusCard = ({ title, message, onRetry, retryLabel = 'Try again' }) => (
  <div className="status-card" role="alert">
    <AlertIcon className="status-card__icon icon" />
    {title && <h2>{title}</h2>}
    <p>{message}</p>
    {onRetry && (
      <Button variant="oval-sm" onClick={onRetry} icon={<RefreshIcon />}>
        {retryLabel}
      </Button>
    )}
  </div>
);

export default StatusCard;
