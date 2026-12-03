import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import SearchBar from './SearchBar';

const places = [
  { id: '1', name: 'Paris', region: 'Île-de-France', country: 'France' },
  { id: '2', name: 'Paris', region: 'Texas', country: 'United States' },
];

const Harness = ({ suggestions = places, ...props }) => {
  const [value, setValue] = useState('');
  return (
    <>
      <SearchBar value={value} onChange={setValue} suggestions={suggestions} {...props} />
      <button type="button">Next control</button>
    </>
  );
};

describe('SearchBar', () => {
  it('is an accessible combobox', async () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Search for a city' });

    expect(input).toHaveAttribute('aria-expanded', 'false');
    await userEvent.type(input, 'Pa');

    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('listbox')).toBeVisible();
    expect(screen.getAllByRole('option')).toHaveLength(2);
    expect(screen.getByRole('status')).toHaveTextContent('2 cities found');
  });

  it('picks a suggestion with the keyboard', async () => {
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);
    const input = screen.getByRole('combobox');

    await userEvent.type(input, 'Par{ArrowDown}{ArrowDown}');
    expect(input).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[1].id);
    expect(screen.getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true');

    await userEvent.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith(places[1]);
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('wraps around with ArrowUp', async () => {
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);

    await userEvent.type(screen.getByRole('combobox'), 'Par{ArrowUp}{Enter}');
    expect(onSelect).toHaveBeenCalledWith(places[1]);
  });

  it('picks a suggestion with the mouse', async () => {
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);

    await userEvent.type(screen.getByRole('combobox'), 'Par');
    await userEvent.click(screen.getByText('Texas, United States'));
    expect(onSelect).toHaveBeenCalledWith(places[1]);
  });

  it('submits free text when no suggestion is highlighted', async () => {
    const onSubmit = vi.fn();
    const onSelect = vi.fn();
    render(<Harness onSubmit={onSubmit} onSelect={onSelect} />);

    await userEvent.type(screen.getByRole('combobox'), 'Paris, Texas{Enter}');
    expect(onSubmit).toHaveBeenCalledWith('Paris, Texas');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('closes with Escape, then clears with a second Escape', async () => {
    render(<Harness />);
    const input = screen.getByRole('combobox');

    await userEvent.type(input, 'Par{Escape}');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveValue('Par');

    await userEvent.keyboard('{Escape}');
    expect(input).toHaveValue('');
  });

  it('closes when focus moves away with Tab', async () => {
    render(<Harness />);
    const input = screen.getByRole('combobox');

    await userEvent.type(input, 'Par');
    expect(input).toHaveAttribute('aria-expanded', 'true');

    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Next control' })).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('listbox', { hidden: true })).not.toBeVisible();
  });

  it('reports a failed lookup instead of "no matches"', async () => {
    render(<Harness suggestions={[]} error="City search failed (HTTP 429)." />);
    await userEvent.type(screen.getByRole('combobox'), 'Lon');
    expect(screen.getByRole('status')).toHaveTextContent('City search failed (HTTP 429).');
    expect(screen.queryByText(/No matching cities/)).not.toBeInTheDocument();
  });

  it('says so when nothing matches', async () => {
    render(<Harness suggestions={[]} />);
    await userEvent.type(screen.getByRole('combobox'), 'Zzz');
    expect(screen.getByRole('status')).toHaveTextContent('No matching cities.');
  });
});
