import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../../utils/motion';

const easeOutCubic = (t) => 1 - (1 - t) ** 3;

const AnimatedNumber = ({ value, duration = 600 }) => {
  const [{ shown, target }, setState] = useState({ shown: value, target: value });

  if (target !== value) {
    const animate = Number.isFinite(shown) && Number.isFinite(value) && !prefersReducedMotion();
    setState({ shown: animate ? shown : value, target: value });
  }

  useEffect(() => {
    if (shown === target) return undefined;

    const from = shown;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const next = progress < 1 ? Math.round(from + (target - from) * easeOutCubic(progress)) : target;
      setState((state) => (state.target === target ? { target, shown: next } : state));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, duration]);

  return shown;
};

export default AnimatedNumber;
