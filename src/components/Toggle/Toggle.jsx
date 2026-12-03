import { useId } from 'react';
import './Toggle.scss';

const Toggle = ({ checked = false, onChange, label, id, className = '', ...props }) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <span className={`toggle ${className}`.trim()}>
      <input
        id={inputId}
        className="toggle__input"
        type="checkbox"
        role="switch"
        checked={checked}
        aria-label={label}
        onChange={(event) => onChange?.(event.target.checked)}
        {...props}
      />
      <label className="toggle__switch" htmlFor={inputId} aria-hidden="true" />
    </span>
  );
};

export default Toggle;
