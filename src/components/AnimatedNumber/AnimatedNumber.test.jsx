import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AnimatedNumber from './AnimatedNumber';

const allowMotion = () =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} })),
  );

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('AnimatedNumber', () => {
  it('shows the first value straight away', () => {
    allowMotion();
    const { container } = render(<AnimatedNumber value={21} />);
    expect(container).toHaveTextContent('21');
  });

  it('jumps to a new value when motion is reduced', () => {
    const { container, rerender } = render(<AnimatedNumber value={21} />);
    rerender(<AnimatedNumber value={70} />);
    expect(container).toHaveTextContent('70');
  });

  it('counts smoothly to a new value', () => {
    allowMotion();
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    const { container, rerender } = render(<AnimatedNumber value={20} duration={600} />);

    rerender(<AnimatedNumber value={80} duration={600} />);
    expect(container).toHaveTextContent('20');

    act(() => vi.advanceTimersByTime(200));
    const midway = Number(container.textContent);
    expect(midway).toBeGreaterThan(20);
    expect(midway).toBeLessThan(80);

    act(() => vi.advanceTimersByTime(600));
    expect(container).toHaveTextContent('80');
  });
});
