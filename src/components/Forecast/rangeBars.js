export const MIN_BAR_PERCENT = 12;

export const getRangeBars = (days) => {
  const valid = days.filter((d) => Number.isFinite(d.tempMin) && Number.isFinite(d.tempMax));
  if (valid.length === 0) return days.map(() => ({ bottom: 0, height: 0 }));

  const low = Math.min(...valid.map((d) => d.tempMin));
  const high = Math.max(...valid.map((d) => d.tempMax));
  const span = high - low || 1;

  return days.map(({ tempMin, tempMax }) => {
    if (!Number.isFinite(tempMin) || !Number.isFinite(tempMax)) return { bottom: 0, height: 0 };

    let bottom = ((tempMin - low) / span) * 100;
    let height = ((tempMax - tempMin) / span) * 100;

    if (height < MIN_BAR_PERCENT) {
      bottom = Math.min(Math.max(bottom - (MIN_BAR_PERCENT - height) / 2, 0), 100 - MIN_BAR_PERCENT);
      height = MIN_BAR_PERCENT;
    }

    return { bottom, height };
  });
};
