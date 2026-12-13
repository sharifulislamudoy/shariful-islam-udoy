import { useEffect, useRef, useState } from 'react';

/*
  Lightweight custom cursor.
  - No React re-renders while the mouse moves: positions are written straight
    to the DOM from one requestAnimationFrame loop.
  - Only transform/opacity change per frame (compositor-only, no layout).
  - Hover states come from one delegated listener instead of hundreds.
  - No mix-blend-mode / backdrop-filter, which force the browser to re-blend
    the whole page every frame over the animated 3D background.
*/

const STATES = [
  ['download', '.hero-stack__resume, [download]'],
  ['input', 'input, textarea, select'],
  ['button', 'button, [role="button"]'],
  ['link', 'a'],
];

const SCALE = { default: 1, link: 1.6, button: 1.9, input: 1.2, download: 2.3 };

export default function CustomCursor() {
  const ringRef = useRef(null);
  const dotRef = useRef(null);
  const [enabled] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches &&
      window.innerWidth > 768
  );

  useEffect(() => {
    if (!enabled) return undefined;
    const ring = ringRef.current;
    const dot = dotRef.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const target = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    let scale = 1;
    let targetScale = 1;
    let pressed = false;
    let visible = false;
    let raf = 0;

    const setVisible = (v) => {
      if (v === visible) return;
      visible = v;
      ring.style.opacity = v ? '1' : '0';
      dot.style.opacity = v ? '1' : '0';
    };

    const onMove = (e) => {
      target.x = e.clientX;
      target.y = e.clientY;
      setVisible(true);
    };

    const onOver = (e) => {
      let state = 'default';
      const el = e.target instanceof Element ? e.target : null;
      if (el) {
        for (const [name, selector] of STATES) {
          if (el.closest(selector)) {
            state = name;
            break;
          }
        }
      }
      ring.dataset.state = state;
      targetScale = SCALE[state];
    };

    const onDown = () => (pressed = true);
    const onUp = () => (pressed = false);
    const onLeave = () => setVisible(false);

    const loop = () => {
      const follow = reduce ? 1 : 0.32;
      pos.x += (target.x - pos.x) * follow;
      pos.y += (target.y - pos.y) * follow;
      scale += ((pressed ? targetScale * 0.8 : targetScale) - scale) * 0.25;
      ring.style.transform = `translate3d(${pos.x - 8}px, ${pos.y - 8}px, 0) scale(${scale.toFixed(3)})`;
      dot.style.transform = `translate3d(${target.x - 2}px, ${target.y - 2}px, 0)`;
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div ref={ringRef} className="cc-ring" data-state="default" aria-hidden="true" />
      <div ref={dotRef} className="cc-dot" aria-hidden="true" />
      <style>{`
        @media (pointer: fine) {
          html, body, a, button, input, textarea, select, [role="button"] { cursor: none !important; }
        }
        .cc-ring, .cc-dot {
          position: fixed; left: 0; top: 0; pointer-events: none; border-radius: 50%;
          opacity: 0; transition: opacity .15s ease; will-change: transform; z-index: 9999;
        }
        .cc-ring {
          width: 16px; height: 16px;
          border: 2px solid #3b82f6;
          background: rgba(59, 130, 246, .1);
          box-shadow: 0 0 12px rgba(59, 130, 246, .45);
          transition: opacity .15s ease, background-color .2s ease, border-color .2s ease;
        }
        .cc-ring[data-state="link"] { background: rgba(59, 130, 246, .2); }
        .cc-ring[data-state="button"] { background: rgba(59, 130, 246, .28); border-color: #2563eb; }
        .cc-ring[data-state="input"] { background: rgba(59, 130, 246, .15); border-color: #60a5fa; }
        .cc-ring[data-state="download"] { background: rgba(59, 130, 246, .35); border-color: #22d3ee; }
        .cc-dot { width: 4px; height: 4px; background: #60a5fa; }
      `}</style>
    </>
  );
}
