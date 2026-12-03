import Button from '../Button/Button';
import { MoonIcon, SunIcon } from '../Icons/Icons';
import './ThemeToggle.scss';

const ThemeToggle = ({ theme, onToggle }) => {
  const dark = theme === 'dark';

  const handleClick = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    onToggle(dark ? 'light' : 'dark', { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  return (
    <Button
      variant="icon-btn"
      className="theme-toggle"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={handleClick}
      icon={
        <span key={theme} className="theme-toggle__icon">
          {dark ? <SunIcon /> : <MoonIcon />}
        </span>
      }
    />
  );
};

export default ThemeToggle;
