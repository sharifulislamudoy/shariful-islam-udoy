// Shared, mutable scroll state read by the 3D scene every frame.
// Kept outside React so scrolling never triggers re-renders.
export const scrollState = {
  y: 0, // smoothed scroll position in px
  velocity: 0, // px per frame, signed
  progress: 0, // 0..1 for the whole page
};

// Section ids in page order, with the side the hero emblem should sit on
// while that section is in view (1 = right, -1 = left, 0 = centre).
export const SECTION_SIDES = [
  ['home', 1],
  ['about', -1],
  ['skills', 1],
  ['projects', -1],
  ['experience', 1],
  ['education', -1],
  ['achievement', 1],
  ['contact', -1],
];

export function scrollToTarget(target, offset = -80) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  const lenis = window.__lenis;
  if (lenis) {
    lenis.scrollTo(el, { offset, duration: 1.4 });
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: 'smooth' });
  }
}

// One shared animation clock: Lenis updates the scroll position first, then
// the 3D scene renders in the same frame, so DOM and WebGL never drift apart.
const tickers = new Set();
export function addTicker(fn) {
  tickers.add(fn);
  return () => tickers.delete(fn);
}
export function runTickers(time) {
  tickers.forEach((fn) => fn(time));
}
