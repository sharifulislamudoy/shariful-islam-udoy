import { useEffect, useRef } from 'react';
import { addTicker, SECTION_SIDES } from './scrollState';

/*
  A glowing rainbow ribbon along the path the old emblem used to travel: it
  runs down each section's outer gutter (left or right, per SECTION_SIDES)
  and swings across to the other side between sections.

  Built to cost nothing while scrolling:
  - The ribbon is drawn into page-anchored canvas tiles that scroll with the
    page natively. Each tile is drawn once (ahead of time, when the browser
    is idle) and only redrawn if the layout changes.
  - Tiles are drawn at reduced resolution; the ribbon is a soft glow, so
    the upscale is invisible and fills far fewer pixels.
  - The only per-frame work is moving one small "you are here" light.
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

const SCALE = 0.5; // tile resolution relative to CSS pixels

// Dark, muted ribbon: deep navy -> indigo -> violet -> teal, drifting slowly
// along its length, with deeper shadow bands. No neon glow.
const PALETTE = [
  [218, 55, 16], // deep navy
  [238, 45, 20], // indigo
  [262, 38, 19], // dark violet
  [196, 50, 15], // dark teal
];
function toneAt(len) {
  const f = (len / 900) % PALETTE.length;
  const i = Math.floor(f);
  const t = f - i;
  const e = t * t * (3 - 2 * t);
  const a = PALETTE[i];
  const b = PALETTE[(i + 1) % PALETTE.length];
  const shade = 0.75 + 0.25 * Math.sin(len * 0.0037); // shadow bands
  return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, (a[2] + (b[2] - a[2]) * e) * shade];
}
const hueAt = (len) => toneAt(len)[0];

// ~50px on desktop, narrower on small screens so it stays in the margin.
const ribbonWidth = (width) => (width >= 1024 ? 50 : width >= 640 ? 36 : 24);

function drawTile(ctx, path, top, tileH, width) {
  const { pts } = path;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (pts.length < 2) return;
  const W = ribbonWidth(width);
  const margin = W * 2;
  const start = Math.max(1, lowerBound(pts, top - margin));
  const end = Math.min(pts.length - 1, lowerBound(pts, top + tileH + margin));
  if (start > end) return;

  ctx.setTransform(SCALE, 0, 0, SCALE, 0, -top * SCALE);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const y0 = pts[start - 1].y;
  const span = Math.max(1, pts[end].y - y0);
  const grad = (lift, alpha) => {
    const g = ctx.createLinearGradient(0, y0, 0, y0 + span);
    for (let i = start - 1; i <= end; i += 2) {
      const p = pts[i];
      const [h, sat, l] = toneAt(p.len);
      // the first ~260px fade in
      const a = alpha * Math.min(1, 0.04 + p.len / 260);
      g.addColorStop(Math.min(1, Math.max(0, (p.y - y0) / span)), `hsla(${h}, ${sat}%, ${l + lift}%, ${a})`);
    }
    return g;
  };

  ctx.beginPath();
  ctx.moveTo(pts[start - 1].x, pts[start - 1].y);
  for (let i = start; i <= end; i++) ctx.lineTo(pts[i].x, pts[i].y);

  const canFilter = 'filter' in ctx;
  // 1) soft dark edge so it melts into the black background
  if (canFilter) ctx.filter = `blur(${Math.round(W * 0.25 * SCALE)}px)`;
  ctx.lineWidth = W * 1.25;
  ctx.strokeStyle = grad(-4, 0.55);
  ctx.stroke();
  if (canFilter) ctx.filter = 'none';
  // 2) body
  ctx.lineWidth = W;
  ctx.strokeStyle = grad(0, 0.85);
  ctx.stroke();
  // 3) faint centre sheen for a little depth (not a glow)
  ctx.lineWidth = W * 0.35;
  ctx.strokeStyle = grad(7, 0.35);
  ctx.stroke();
}

export default function RainbowRoad() {
  const layerRef = useRef(null);
  const lightRef = useRef(null);

  useEffect(() => {
    const layer = layerRef.current;
    const light = lightRef.current;
    if (!layer || !light) return undefined;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
    const cancelIdle = window.cancelIdleCallback || clearTimeout;

    let width = 0;
    let vh = 0;
    let tileH = 0;
    let path = { pts: [], inset: 32 };
    let signature = '';
    const tiles = new Map(); // index -> canvas
    const spare = [];
    let idleId = 0;
    let checkedAt = -1e9;

    const signatureNow = () =>
      SECTION_SIDES.map(([id]) => {
        const el = document.getElementById(id);
        if (!el) return '-';
        const r = el.getBoundingClientRect();
        return `${Math.round(r.top + window.scrollY)}:${Math.round(r.height)}`;
      }).join('|') + `|${width}`;

    const dropTiles = () => {
      tiles.forEach((c) => {
        c.style.display = 'none';
        spare.push(c);
      });
      tiles.clear();
    };

    const rebuild = () => {
      width = document.documentElement.clientWidth;
      vh = window.innerHeight;
      tileH = Math.round(vh * 1.5);
      path = buildPath(width, vh);
      signature = signatureNow();
      // Measure the page without this layer, so it never props the page open.
      layer.style.height = '0px';
      layer.style.height = `${document.documentElement.scrollHeight}px`;
      dropTiles();
    };

    const ensureTile = (k) => {
      if (k < 0 || tiles.has(k)) return;
      const c = spare.pop() || layer.appendChild(document.createElement('canvas'));
      c.width = Math.max(1, Math.round(width * SCALE));
      c.height = Math.max(1, Math.round(tileH * SCALE));
      c.style.cssText = `position:absolute;left:0;top:${k * tileH}px;width:${width}px;height:${tileH}px;display:block;`;
      drawTile(c.getContext('2d'), path, k * tileH, tileH, width);
      tiles.set(k, c);
    };

    const update = () => {
      const sy = window.scrollY;
      const first = Math.floor(sy / tileH);
      const last = Math.floor((sy + vh) / tileH);
      for (let k = first; k <= last; k++) ensureTile(k);
      // Recycle tiles far from the screen.
      tiles.forEach((c, k) => {
        if (k < first - 2 || k > last + 2) {
          c.style.display = 'none';
          spare.push(c);
          tiles.delete(k);
        }
      });
      // Draw the neighbours while the browser is idle, before they're needed.
      cancelIdle(idleId);
      idleId = idle(() => {
        ensureTile(last + 1);
        ensureTile(first - 1);
      });
    };

    rebuild();
    update();
    const onResize = () => {
      rebuild();
      update();
    };
    window.addEventListener('resize', onResize);

    let lastY = -1;
    let lightX = -1;
    let lightYv = -1;
    const remove = addTicker((time) => {
      if (document.hidden) return;
      // Layout can shift as images and lazy content load: check now and then.
      if (time - checkedAt > 1500) {
        checkedAt = time;
        if (signatureNow() !== signature) rebuild();
        lastY = -1;
      }
      const sy = window.scrollY;
      if (sy === lastY) return;
      lastY = sy;
      update();

      // "You are here": a light on the ribbon at the middle of the screen.
      const { pts } = path;
      const my = sy + vh * 0.5;
      const j = lowerBound(pts, my);
      if (j > 0 && j < pts.length) {
        const a = pts[j - 1];
        const b = pts[j];
        const t = (my - a.y) / Math.max(0.001, b.y - a.y);
        const x = a.x + (b.x - a.x) * t;
        if (Math.abs(x - lightX) > 0.5 || lightYv !== 1) {
          lightX = x;
          lightYv = 1;
          const hue = Math.round(hueAt(a.len + (b.len - a.len) * t));
          light.style.opacity = '1';
          light.style.transform = `translate3d(${x.toFixed(1)}px, ${(vh * 0.5).toFixed(1)}px, 0)`;
          light.style.setProperty('--hue', hue);
        }
      } else if (lightYv !== 0) {
        lightYv = 0;
        light.style.opacity = '0';
      }
    });

    return () => {
      remove();
      cancelIdle(idleId);
      window.removeEventListener('resize', onResize);
      layer.replaceChildren();
    };
  }, []);

  return (
    <>
      <div
        ref={layerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[5] overflow-hidden"
      />
      <div
        ref={lightRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[5] h-0 w-0 opacity-0 transition-opacity duration-300"
      >
        <div
          className="absolute -left-10 -top-10 h-20 w-20 rounded-full"
          style={{
            background:
              'radial-gradient(circle, hsla(var(--hue, 220), 60%, 62%, 0.55) 0%, hsla(var(--hue, 220), 55%, 40%, 0.25) 30%, hsla(var(--hue, 220), 50%, 30%, 0) 68%)',
          }}
        />
      </div>
    </>
  );
}
