import { prefersReducedMotion } from './motion';

const REVEAL_MS = 550;
const FALLBACK_MS = 450;

export const runThemeTransition = (update, origin) => {
  if (prefersReducedMotion()) {
    update();
    return;
  }

  const root = document.documentElement;

  if (typeof document.startViewTransition !== 'function') {
    root.classList.add('theme-transition');
    update();
    window.setTimeout(() => root.classList.remove('theme-transition'), FALLBACK_MS);
    return;
  }

  const { innerWidth: width, innerHeight: height } = window;
  const x = origin?.x ?? width / 2;
  const y = origin?.y ?? height / 2;
  const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));

  const transition = document.startViewTransition(update);
  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: REVEAL_MS, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    })
    .catch(() => {
    });
};
