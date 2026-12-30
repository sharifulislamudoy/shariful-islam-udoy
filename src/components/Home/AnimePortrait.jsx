import { useEffect, useRef } from 'react';
import { addTicker } from '../3d/scrollState';
import { pointerState, startPointerTracking, tickPointer } from '../3d/pointerState';
import './AnimePortrait.css';

/*
  Front-facing portrait that looks at the pointer.
  One WebGL quad: the artwork plus a data map
  (R = face depth, G = head weight, B = eye opening).
  - Head: texture lookups shift by depth inside the head region (nose more
    than cheeks), with a slight roll, so the head turns toward the pointer.
  - Eyes: inside the eye opening the iris is redrawn at an offset and the
    space it leaves is filled with sclera, so the eyes look at the pointer.
  - Blinks: the upper lid (lash line + lid skin) slides down over the eye.
  Motion uses springs (eyes fast, head slower with a little overshoot),
  random blinks, breathing and an idle drift, so it never feels mechanical.
*/

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); // y down, like the image
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
uniform sampler2D uImg;
uniform sampler2D uMaps;
uniform vec2 uHead;    // head turn, -1..1 (y down)
uniform vec2 uEye;     // iris offset, -1..1
uniform float uRoll;   // radians
uniform float uBlink;  // 0 open .. 1 closed
uniform float uBreath; // -1..1
uniform float uReveal; // 0..1
uniform vec2 uLight;   // light direction (screen space, y down)
varying vec2 vUv;

const float ASPECT = 896.0 / 1200.0;      // image width / height
const vec2 PIVOT = vec2(0.5, 0.66);       // neck
// Eyes: centre of the opening, iris centre (image UV).
const vec2 EYE_L = vec2(0.3828, 0.3650);
const vec2 IRIS_L = vec2(0.3850, 0.3667);
const vec2 EYE_R = vec2(0.6004, 0.3642);
const vec2 IRIS_R = vec2(0.5938, 0.3642);
const vec2 EYE_RAD = vec2(0.0580, 0.0125);  // opening half size (lid curve)
const vec2 IRIS_RAD = vec2(0.0223, 0.0167); // iris radius (20px)
const float LASH = 0.0060;                  // lash line thickness

vec4 tex(vec2 uv) { return texture2D(uImg, uv); }

// Upper lid slides down to blink; returns colour and how much it applies.
vec4 blinkEye(vec2 p, vec2 c, out float hit) {
  hit = 0.0;
  float dx = (p.x - c.x) / EYE_RAD.x;
  if (uBlink <= 0.001 || abs(dx) >= 1.12) return vec4(0.0);
  float k = sqrt(max(0.0, 1.0 - dx * dx));
  float top = c.y - EYE_RAD.y * k;          // original lash line
  float bottom = c.y + EYE_RAD.y * 0.95 * k;
  float lid = mix(top, bottom, uBlink);     // where the lid edge is now
  if (p.y < top - LASH - 0.004 || p.y > lid) return vec4(0.0);
  // soft at the eye corners and along the top of the lid
  hit = (1.0 - smoothstep(0.82, 1.1, abs(dx))) * smoothstep(top - LASH - 0.004, top - LASH, p.y);
  if (p.y > lid - LASH) {
    // lash band, moved down with the lid
    return tex(vec2(p.x, p.y - (lid - top)));
  }
  // lid skin: the smooth skin tone just under the eye, averaged wide so
  // it has no streaks, then shaded a little darker toward the lashes
  vec4 skin = vec4(0.0);
  for (int i = -2; i <= 2; i++) {
    float ox = float(i) * 0.012;
    skin += tex(vec2(c.x + ox, c.y + EYE_RAD.y + 0.024));
    skin += tex(vec2(c.x + ox, c.y + EYE_RAD.y + 0.032));
  }
  skin /= 10.0;
  float toLash = smoothstep(top - LASH, lid - LASH, p.y);
  skin.rgb *= mix(0.86, 0.72, toLash);
  return skin;
}

vec4 irisEye(vec2 p, vec2 iris, vec4 base, float opening) {
  vec2 off = uEye * vec2(0.0115, 0.0055);
  vec2 dDest = (p - iris - off) / IRIS_RAD;
  vec2 dOrig = (p - iris) / IRIS_RAD;
  vec4 col = base;
  if (dot(dDest, dDest) < 1.0) {
    col = tex(p - off);
  } else if (dot(dOrig, dOrig) < 1.0) {
    // where the iris was: sclera, shaded darker under the upper lid
    float t = clamp((p.y - (iris.y - IRIS_RAD.y)) / (2.0 * IRIS_RAD.y), 0.0, 1.0);
    col = vec4(mix(vec3(0.62, 0.55, 0.55), vec3(0.93, 0.87, 0.84), smoothstep(0.0, 0.7, t)), 1.0);
  }
  return mix(base, col, opening);
}

void main() {
  vec3 m0 = texture2D(uMaps, vUv).rgb;
  float head = m0.g;

  // Roll around the neck, in square (aspect-corrected) space.
  vec2 q = (vUv - PIVOT) * vec2(ASPECT, 1.0);
  float a = -uRoll * head;
  q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
  vec2 uv = PIVOT + q / vec2(ASPECT, 1.0);

  // Turn: near parts move further.
  vec3 m = texture2D(uMaps, uv).rgb;
  vec2 shift = uHead * vec2(0.030, 0.018) * (0.35 + 0.65 * m.r) * head;
  uv -= shift;
  // Breathing: shoulders rise a touch.
  uv.y += uBreath * 0.0022 * (1.0 - head);

  vec4 c = tex(uv);
  float opening = texture2D(uMaps, uv).b;
  if (opening > 0.0) {
    c = uv.x < 0.49 ? irisEye(uv, IRIS_L, c, opening) : irisEye(uv, IRIS_R, c, opening);
  }
  float hit;
  vec4 lid = blinkEye(uv, uv.x < 0.49 ? EYE_L : EYE_R, hit);
  c = mix(c, lid, hit);

  // Soft rim light from the pointer's side, from the depth map's slope.
  float e = 0.006;
  float dx = texture2D(uMaps, uv + vec2(e, 0.0)).r - texture2D(uMaps, uv - vec2(e, 0.0)).r;
  float dy = texture2D(uMaps, uv + vec2(0.0, e)).r - texture2D(uMaps, uv - vec2(0.0, e)).r;
  float facing = clamp(dot(vec2(-dx, -dy) * 7.0, uLight), 0.0, 1.0);
  c.rgb += vec3(0.25, 0.65, 1.0) * facing * length(uLight) * 0.28 * c.a;

  // Chest melts into the page.
  float fade = (1.0 - smoothstep(0.80, 0.995, vUv.y))
    * smoothstep(0.0, 0.12, vUv.x) * smoothstep(0.0, 0.12, 1.0 - vUv.x);
  float alpha = c.a * fade * uReveal;
  gl_FragColor = vec4(c.rgb * alpha, alpha); // premultiplied
}`;

// Between the eyes, in image UV: where the look is aimed from.
const FACE_U = 0.492;
const FACE_V = 0.365;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function compile(gl, type, source) {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'shader error');
  }
  return s;
}

function texture(gl, img, unit) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

// Damped spring toward a target (semi-implicit Euler, stable at 60fps).
function spring(s, target, omega, zeta, dt) {
  const f = omega * omega * (target - s.x) - 2 * zeta * omega * s.v;
  s.v += f * dt;
  s.x += s.v * dt;
}

export default function AnimePortrait({ className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    startPointerTracking();

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });
    if (!gl) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false;
    let removeTicker = () => {};

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(
      ['uImg', 'uMaps', 'uHead', 'uEye', 'uRoll', 'uBlink', 'uBreath', 'uReveal', 'uLight'].map((n) => [
        n,
        gl.getUniformLocation(prog, n),
      ])
    );
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let rect = canvas.getBoundingClientRect();
    const resize = () => {
      rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Motion state
    const eyeX = { x: 0, v: 0 };
    const eyeY = { x: 0, v: 0 };
    const headX = { x: 0, v: 0 };
    const headY = { x: 0, v: 0 };
    let reveal = 0;
    let last = 0;
    let frame = 0;
    let nextBlink = performance.now() + 1800;
    let blinkStart = -1;
    let doubleBlink = false;
    let prevTx = 0;
    let prevTy = 0;

    const base = import.meta.env.BASE_URL;
    Promise.all([loadImage(`${base}hero/portrait.webp`), loadImage(`${base}hero/portrait-maps.webp`)])
      .then(([img, maps]) => {
        if (disposed) return;
        texture(gl, img, 0);
        texture(gl, maps, 1);
        gl.uniform1i(u.uImg, 0);
        gl.uniform1i(u.uMaps, 1);
        resize();

        let coverY = -1;
        removeTicker = addTicker((time) => {
          if (document.hidden) {
            last = 0;
            return;
          }
          const dt = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
          last = time;
          tickPointer(time);
          // The portrait moves with the page on small screens; re-measure
          // every few frames instead of forcing layout every frame.
          if (++frame % 4 === 0) rect = canvas.getBoundingClientRect();
          // On desktop the hero is sticky, so the portrait keeps its place on
          // screen while the next section covers it: stop drawing once that
          // section has slid all the way up.
          if (frame % 60 === 4 || coverY < 0) {
            const next = document.getElementById('about');
            coverY = next ? next.getBoundingClientRect().top + window.scrollY : Infinity;
          }
          const visible =
            rect.bottom > 0 && rect.top < window.innerHeight && window.scrollY < coverY;

          // Direction from between the eyes to the pointer.
          const fx = rect.left + rect.width * FACE_U;
          const fy = rect.top + rect.height * FACE_V;
          let dx = pointerState.sx - fx;
          let dy = pointerState.sy - fy;
          const dist = Math.hypot(dx, dy) || 1;
          const strength = Math.min(1, dist / 260);
          let tx = (dx / dist) * strength;
          let ty = (dy / dist) * strength;

          // Idle for a while: let the gaze wander softly instead of freezing.
          const t = time / 1000;
          const idle = Math.min(1, Math.max(0, (performance.now() - pointerState.lastInput - 3000) / 2000));
          if (idle > 0) {
            tx = tx * (1 - idle * 0.6) + idle * 0.35 * Math.sin(t * 0.37) * Math.cos(t * 0.13);
            ty = ty * (1 - idle * 0.6) + idle * 0.18 * Math.sin(t * 0.29 + 1.3);
          }
          if (reduce) {
            tx *= 0.4;
            ty *= 0.4;
          }

          // Big jumps of attention trigger a blink, like real eyes do.
          const now = performance.now();
          if (Math.hypot(tx - prevTx, ty - prevTy) > 0.9 && blinkStart < 0 && now > nextBlink - 1500) {
            nextBlink = now;
          }
          prevTx = tx;
          prevTy = ty;

          // Eyes lead quickly; the head follows more slowly with a small overshoot.
          spring(eyeX, tx, 22, 1, dt);
          spring(eyeY, ty, 22, 1, dt);
          spring(headX, tx * 0.85, 6.5, 0.78, dt);
          spring(headY, ty * 0.7, 6.5, 0.78, dt);
          // Eyes show what the head has not turned yet.
          const ex = Math.max(-1, Math.min(1, eyeX.x * 0.75 + (eyeX.x - headX.x) * 0.6));
          const ey = Math.max(-1, Math.min(1, eyeY.x * 0.6 + (eyeY.x - headY.x) * 0.5));

          // Blink: ~70ms close, ~110ms open, every 2.5–6s, sometimes twice.
          let blink = 0;
          if (blinkStart < 0 && now >= nextBlink) blinkStart = now;
          if (blinkStart >= 0) {
            const b = now - blinkStart;
            if (b < 70) blink = b / 70;
            else if (b < 180) blink = 1 - (b - 70) / 110;
            else {
              blinkStart = -1;
              if (doubleBlink) {
                doubleBlink = false;
                nextBlink = now + 120;
              } else {
                doubleBlink = Math.random() < 0.18;
                nextBlink = now + 2500 + Math.random() * 3500;
              }
            }
            blink = blink * blink * (3 - 2 * blink);
          }

          reveal = Math.min(1, reveal + dt * 1.6);
          if (!visible) return;

          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.uniform2f(u.uHead, headX.x, headY.x);
          gl.uniform2f(u.uEye, ex, ey);
          gl.uniform1f(u.uRoll, -headX.x * 0.045 + (reduce ? 0 : Math.sin(t * 0.21) * 0.006));
          gl.uniform1f(u.uBlink, blink);
          gl.uniform1f(u.uBreath, reduce ? 0 : Math.sin(t * 1.5));
          gl.uniform1f(u.uReveal, reveal);
          gl.uniform2f(u.uLight, headX.x, headY.x);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
      })
      .catch(() => {
        /* artwork failed to load: simply show nothing */
      });

    return () => {
      disposed = true;
      removeTicker();
      ro.disconnect();
    };
  }, []);

  return (
    <div className={`anime-portrait ${className}`} aria-hidden="true">
      <span className="anime-portrait__glow" />
      <canvas ref={canvasRef} className="anime-portrait__canvas" />
    </div>
  );
}
