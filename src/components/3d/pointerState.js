// One shared, smoothed pointer for every interactive visual.
// Desktop: mouse. Mobile: finger position, plus phone tilt where the browser
// allows it without a permission prompt (Android). Values never cause React
// re-renders; consumers read them inside their animation frame.

export const pointerState = {
  // Raw target in CSS pixels (where the cursor / finger is).
  px: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 0,
  py: typeof window !== 'undefined' ? window.innerHeight * 0.4 : 0,
  // Smoothed position in CSS pixels, updated by tickPointer().
  sx: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 0,
  sy: typeof window !== 'undefined' ? window.innerHeight * 0.4 : 0,
  // Normalised smoothed position, -1..1 (y up).
  nx: 0,
  ny: 0,
  lastInput: 0,
};

let started = false;
let lastTick = 0;

export function startPointerTracking() {
  if (started || typeof window === 'undefined') return;
  started = true;

  const set = (x, y) => {
    pointerState.px = x;
    pointerState.py = y;
    pointerState.lastInput = performance.now();
  };

  window.addEventListener('pointermove', (e) => set(e.clientX, e.clientY), { passive: true });
  window.addEventListener(
    'touchstart',
    (e) => e.touches[0] && set(e.touches[0].clientX, e.touches[0].clientY),
    { passive: true }
  );
  window.addEventListener(
    'touchmove',
    (e) => e.touches[0] && set(e.touches[0].clientX, e.touches[0].clientY),
    { passive: true }
  );

  // Phone tilt (no prompt needed on Android; iOS simply never fires this).
  window.addEventListener(
    'deviceorientation',
    (e) => {
      if (e.gamma == null || e.beta == null) return;
      // Touch/mouse input wins for a couple of seconds after it happens.
      if (performance.now() - pointerState.lastInput < 2500) return;
      const gx = Math.max(-1, Math.min(1, e.gamma / 25));
      const gy = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
      pointerState.px = window.innerWidth * (0.5 + gx * 0.5);
      pointerState.py = window.innerHeight * (0.5 + gy * 0.5);
    },
    { passive: true }
  );
}

/** Advance smoothing once per frame (safe to call from several consumers). */
export function tickPointer(timeMs) {
  if (timeMs === lastTick) return;
  const dt = Math.min(0.05, Math.max(0, (timeMs - lastTick) / 1000 || 0.016));
  lastTick = timeMs;
  const k = 1 - Math.exp(-7 * dt); // frame-rate independent easing
  pointerState.sx += (pointerState.px - pointerState.sx) * k;
  pointerState.sy += (pointerState.py - pointerState.sy) * k;
  pointerState.nx = (pointerState.sx / window.innerWidth) * 2 - 1;
  pointerState.ny = -((pointerState.sy / window.innerHeight) * 2 - 1);
}
