import { describe, expect, it } from 'vitest';
import { getRangeBars, MIN_BAR_PERCENT } from './rangeBars';

const inBounds = ({ bottom, height }) => bottom >= 0 && height >= 0 && bottom + height <= 100.0001;

describe('getRangeBars', () => {
  it('places each range on a shared scale', () => {
    const bars = getRangeBars([
      { tempMin: 0, tempMax: 10 },
      { tempMin: 10, tempMax: 20 },
    ]);
    expect(bars).toEqual([
      { bottom: 0, height: 50 },
      { bottom: 50, height: 50 },
    ]);
  });

  it('handles sub-zero and mixed temperatures', () => {
    const bars = getRangeBars([
      { tempMin: -12, tempMax: -4 },
      { tempMin: -8, tempMax: 0 },
      { tempMin: -2, tempMax: 3 },
    ]);
    expect(bars.every(inBounds)).toBe(true);
    expect(bars[0].bottom).toBe(0);
    expect(bars[2].bottom + bars[2].height).toBeCloseTo(100);
  });

  it('keeps tiny or flat ranges visible and inside the track', () => {
    const bars = getRangeBars([
      { tempMin: 5, tempMax: 5 },
      { tempMin: 5, tempMax: 5 },
    ]);
    expect(bars.every((bar) => bar.height === MIN_BAR_PERCENT && inBounds(bar))).toBe(true);
  });

  it('ignores missing values', () => {
    const bars = getRangeBars([
      { tempMin: null, tempMax: null },
      { tempMin: 1, tempMax: 9 },
    ]);
    expect(bars[0]).toEqual({ bottom: 0, height: 0 });
    expect(bars[1]).toEqual({ bottom: 0, height: 100 });
  });
});
