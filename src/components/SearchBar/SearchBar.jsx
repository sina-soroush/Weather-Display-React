import { useId, useRef, useState } from 'react';
import { PinIcon, SearchIcon } from '../Icons/Icons';
import './SearchBar.scss';

const formatDetails = (place) => [place.region, place.country].filter(Boolean).join(', ');

const SearchBar = ({
  value,
  onChange,
  onSubmit,
  onSelect,
  suggestions = [],
  loading = false,
  error = null,
  minLength = 2,
  label = 'Search for a city',
  placeholder = 'Search for a city…',
  className = '',
}) => {
  const listboxId = useId();
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const hasQuery = value.trim().length >= minLength;
  const showList = open && hasQuery && suggestions.length > 0;
  const showEmpty = open && hasQuery && !loading && suggestions.length === 0;
  const emptyText = error ? `${error} Press Enter to search anyway.` : 'No matching cities. Press Enter to search anyway.';
  const active = showList && activeIndex < suggestions.length ? activeIndex : -1;
  const optionId = (index) => `${listboxId}-option-${index}`;

  const close = () => {
    setOpen(false);
    setActiveIndex(-1);
  };

  const select = (place) => {
    close();
    onSelect?.(place);
  };

  const move = (step) => {
    if (suggestions.length === 0) return;
    setOpen(true);
    setActiveIndex((index) => {
      const current = index < suggestions.length ? index : -1;
      if (current === -1) return step > 0 ? 0 : suggestions.length - 1;
      return (current + step + suggestions.length) % suggestions.length;
    });
  };

  const handleKeyDown = (event) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        move(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        move(-1);
        break;
      case 'Enter':
        if (active >= 0) {
          event.preventDefault();
          select(suggestions[active]);
        }
        break;
      case 'Escape':
        if (open) close();
        else onChange?.('');
        break;
      default:
        break;
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!value.trim()) return;
    close();
    onSubmit?.(value);
  };

  const statusText = (() => {
    if (!open || !hasQuery || loading) return '';
    if (suggestions.length === 0) return error ?? 'No matching cities.';
    return `${suggestions.length} ${suggestions.length === 1 ? 'city' : 'cities'} found. Use the up and down arrows to choose.`;
  })();

  return (
    <form className={`search ${className}`.trim()} role="search" ref={rootRef} onSubmit={handleSubmit}>
      <SearchIcon className="search__icon icon" />
      <input
        className="search__input"
        type="text"
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listboxId}
        aria-activedescendant={active >= 0 ? optionId(active) : undefined}
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        enterKeyHint="search"
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          onChange?.(event.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={(event) => {
          if (!rootRef.current?.contains(event.relatedTarget)) close();
        }}
        onKeyDown={handleKeyDown}
      />

      {loading && open && hasQuery && <span className="search__spinner" aria-hidden="true" />}

      <ul id={listboxId} className="search__suggestions" role="listbox" aria-label="City suggestions" hidden={!showList}>
        {suggestions.map((place, index) => (
          <li
            key={place.id}
            id={optionId(index)}
            role="option"
            aria-selected={index === active}
            className={`search__option${index === active ? ' is-active' : ''}`}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => select(place)}
            onMouseMove={() => index !== activeIndex && setActiveIndex(index)}
          >
            <PinIcon className="search__option-icon icon" />
            <span className="search__option-text">
              <span className="search__option-name">{place.name}</span>
              {formatDetails(place) && <span className="search__option-details">{formatDetails(place)}</span>}
            </span>
          </li>
        ))}
      </ul>

      {showEmpty && (
        <p className="search__empty" aria-hidden="true">
          {emptyText}
        </p>
      )}

      <span className="visually-hidden" role="status" aria-live="polite">
        {statusText}
      </span>
    </form>
  );
};

export default SearchBar;
