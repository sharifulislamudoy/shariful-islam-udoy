import { useEffect, useRef } from 'react';
import { addTicker, SECTION_SIDES } from './scrollState';

/*
  Rainbow road along the path the old emblem used to travel: it runs down
  each section's outer gutter (left or right, per SECTION_SIDES) and swings
  across to the other side between sections, so scrolling feels like
  travelling a winding road.
  - A fixed, viewport-sized 2D canvas; only the visible stretch is drawn.
  - The path is rebuilt from section positions about once a second.
  - Lane markings flow with scroll and a light marks "you are here".
*/

const STEP = 10; // px between samples on straight runs

function gutterInset(width) {
  const gutter = width >= 1024 ? 32 : width >= 640 ? 24 : 20;
  return Math.max(gutter, (width - 1280) / 2);
}

function buildPath(width, vh) {
  const inset = gutterInset(width);
  const sideX = (side) => (side > 0 ? width - inset * 0.5 : inset * 0.5);
  const sway = Math.min(12, inset * 0.18);
  const pts = [];
  const push = (x, y) => pts.push({ x, y, len: 0 });

  let prev = null;
  const sy = window.scrollY;

  for (const [id, side] of SECTION_SIDES) {
    if (id === 'home') continue;
    const el = document.getElementById(id);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 2) continue;
    const top = r.top + sy;
    const bottom = r.bottom + sy;
    const pad = Math.min(vh * 0.22, (bottom - top) * 0.2);
    const x = sideX(side);
    const y1 = prev ? Math.max(prev.y + 40, top + pad) : top + pad;
    const y2 = Math.max(y1, bottom - pad);

    if (!prev) {
      // The road begins inside the first section, never over the hero.
      prev = { x, y: y1 };
      push(x, y1);
    }
    // Curve across from the previous run (vertical tangents at both ends).
    const k = (y1 - prev.y) * 0.5;
    for (let i = 1; i <= 40; i++) {
      const t = i / 40;
      const mt = 1 - t;
      const bx = mt * mt * mt * prev.x + 3 * mt * mt * t * prev.x + 3 * mt * t * t * x + t * t * t * x;
      const by = mt * mt * mt * prev.y + 3 * mt * mt * t * (prev.y + k) + 3 * mt * t * t * (y1 - k) + t * t * t * y1;
      push(bx, by);
    }
    // Straight-ish run down the gutter with a gentle sway.
    for (let y = y1 + STEP; y <= y2; y += STEP) {
      const f = Math.min(1, (y - y1) / 300, (y2 - y) / 300);
      push(x + Math.sin((y - y1) / 220) * sway * f, y);
    }
    prev = pts[pts.length - 1];
  }

  for (let i = 1; i < pts.length; i++) {
    pts[i].len = pts[i - 1].len + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return { pts, inset };
}

// First index whose y is >= y (points are sorted by y).
function lowerBound(pts, y) {
  let lo = 0;
  let hi = pts.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].y < y) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export default function RainbowRoad() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let path = { pts: [], inset: 32 };
    let builtAt = -1e9;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      builtAt = -1e9;
    };
    resize();
    window.addEventListener('resize', resize);

    let lastY = -1;
    let lastDraw = -1e9;
    const remove = addTicker((time) => {
      if (document.hidden) return;
      // Redraw every frame only while the page moves; when it is still the
      // slow colour flow only needs ~20 frames a second.
      const moved = window.scrollY !== lastY;
      if (!moved && time - lastDraw < 50) return;
      lastY = window.scrollY;
      lastDraw = time;
      if (time - builtAt > 1000) {
        path = buildPath(w, h);
        builtAt = time;
      }
      const { pts, inset } = path;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (pts.length < 2) return;

      const sy = window.scrollY;
      const flowT = reduce ? 0 : time / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, -sy * dpr);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const roadW = Math.max(8, Math.min(26, inset * 0.34));
      const start = Math.max(1, lowerBound(pts, sy - roadW * 2));
      const end = Math.min(pts.length - 1, lowerBound(pts, sy + h + roadW * 2));
      if (start > end) return;
      const hueAt = (len) => (len * 0.22 - flowT * 30) % 360;

      // The path always runs downward, so a vertical gradient with a stop at
      // every visible point colours the road by its length. One continuous
      // stroke per layer: no overlapping caps, no beading.
      const y0 = pts[start - 1].y;
      const yN = pts[end].y;
      const span = Math.max(1, yN - y0);
      const grad = (light, alpha) => {
        const g = ctx.createLinearGradient(0, y0, 0, yN);
        for (let i = start - 1; i <= end; i += 2) {
          // the first ~240px of road fade in
          const a = alpha * Math.min(1, 0.05 + pts[i].len / 240);
          g.addColorStop(Math.min(1, Math.max(0, (pts[i].y - y0) / span)), `hsla(${hueAt(pts[i].len)}, 95%, ${light}%, ${a})`);
        }
        return g;
      };
      ctx.beginPath();
      ctx.moveTo(pts[start - 1].x, pts[start - 1].y);
      for (let i = start; i <= end; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineWidth = roadW * 2.3; // soft glow
      ctx.strokeStyle = grad(55, 0.1);
      ctx.stroke();
      ctx.lineWidth = roadW; // road surface
      ctx.strokeStyle = grad(52, 0.32);
      ctx.stroke();

      // 3) bright dashed lane line that flows as you scroll.
      ctx.setLineDash([22, 24]);
      ctx.lineDashOffset = -(sy * 0.9 + flowT * 30) + pts[start - 1].len;
      ctx.lineWidth = Math.max(1.5, roadW * 0.12);
      ctx.strokeStyle = grad(78, 0.9);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4) "you are here": a light on the road at the middle of the screen.
      const my = sy + h * 0.5;
      const j = lowerBound(pts, my);
      if (j > 0 && j < pts.length) {
        const a = pts[j - 1];
        const b = pts[j];
        const t = (my - a.y) / Math.max(0.001, b.y - a.y);
        const x = a.x + (b.x - a.x) * t;
        const hue = hueAt(a.len + (b.len - a.len) * t);
        const r = roadW * 2.4;
        const g = ctx.createRadialGradient(x, my, 0, x, my, r);
        g.addColorStop(0, 'rgba(255,255,255,0.95)');
        g.addColorStop(0.25, `hsla(${hue}, 100%, 70%, 0.75)`);
        g.addColorStop(1, `hsla(${hue}, 100%, 60%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, my, r, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    return () => {
      remove();
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] h-full w-full"
    />
  );
}
