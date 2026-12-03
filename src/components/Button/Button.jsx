import './Button.scss';

const Button = ({
  children,
  variant = 'oval-lg',
  icon,
  iconPosition = 'left',
  className = '',
  type = 'button',
  ...props
}) => {
  const label = children ? <span className="button__label">{children}</span> : null;

  return (
    <button type={type} className={`button ${variant} ${className}`.trim()} {...props}>
      {variant === 'icon-btn' ? (
        icon
      ) : (
        <>
          {iconPosition === 'left' && icon}
          {label}
          {iconPosition === 'right' && icon}
        </>
      )}
    </button>
  );
};

export default Button;
