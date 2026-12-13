import { useEffect, useRef } from 'react';
import { addTicker } from '../3d/scrollState';
import { pointerState, startPointerTracking, tickPointer } from '../3d/pointerState';
import './AnimeCompanion.css';

/*
  Anime companion pinned to the bottom-right corner of the home page.
  A tiny WebGL quad: head-and-shoulders artwork plus a hand-made depth map
  (R = depth, G = head weight, B = torso).
  - Face: texture lookups shift by depth toward the pointer, so the head
    turns to face it.
  - Eyes: inside two eye ellipses the iris is shifted further, so the eyes
    look at the pointer too.
  - The look direction is the exact direction from his face to the pointer,
    so he stays aligned with the cursor wherever it is.
  One draw call per frame; nothing runs while the tab is hidden.
*/

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); // y down, like the image
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uImg;
uniform sampler2D uDepth;
uniform vec2 uLook;    // look direction * strength, -1..1, y down
uniform float uBreath; // -1..1
uniform float uReveal; // 0..1 fade-in
varying vec2 vUv;

// Eye ellipses in image UV (centre.xy, radius.zw).
const vec4 EYE_L = vec4(0.334, 0.286, 0.030, 0.013);
const vec4 EYE_R = vec4(0.442, 0.252, 0.038, 0.016);

float eyeMask(vec2 uv, vec4 e) {
  vec2 d = (uv - e.xy) / e.zw;
  return 1.0 - smoothstep(0.55, 1.0, dot(d, d));
}

void main() {
  vec3 m = texture2D(uDepth, vUv).rgb;
  float depth = m.r;
  float head = m.g;
  float torso = m.b;

  // Head turn: near parts (nose, face) move further toward the pointer.
  vec2 shift = uLook * vec2(0.036, 0.024) * depth * (0.2 + 0.8 * head);
  shift.y += uBreath * 0.003 * torso;
  vec2 uv = vUv - shift;

  // Eyes: move the iris inside the eye opening toward the pointer.
  float eyes = max(eyeMask(uv, EYE_L), eyeMask(uv, EYE_R));
  uv -= uLook * vec2(0.010, 0.0045) * eyes;

  vec4 c = texture2D(uImg, uv);

  // Soft light from the pointer's side, using the depth map's slope.
  float e = 0.008;
  float dx = texture2D(uDepth, uv + vec2(e, 0.0)).r - texture2D(uDepth, uv - vec2(e, 0.0)).r;
  float dy = texture2D(uDepth, uv + vec2(0.0, e)).r - texture2D(uDepth, uv - vec2(0.0, e)).r;
  vec2 slope = vec2(-dx, -dy) * 8.0;
  float facing = clamp(dot(slope, normalize(uLook + vec2(0.0001))), 0.0, 1.0);
  c.rgb += vec3(0.2, 0.7, 1.0) * facing * clamp(length(uLook), 0.0, 1.0) * 0.45 * c.a;

  // Chest fades into the corner.
  float fade = 1.0 - smoothstep(0.78, 0.99, vUv.y);
  float a = c.a * fade * uReveal;
  gl_FragColor = vec4(c.rgb * a, a); // premultiplied
}`;

// Face centre (between the eyes) in image UV, used to aim the look.
const FACE_U = 0.39;
const FACE_V = 0.29;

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

export default function AnimeCompanion() {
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
    const look = { x: -0.6, y: -0.6 };
    let reveal = 0;
    let start = 0;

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
    const u = {
      img: gl.getUniformLocation(prog, 'uImg'),
      depth: gl.getUniformLocation(prog, 'uDepth'),
      look: gl.getUniformLocation(prog, 'uLook'),
      breath: gl.getUniformLocation(prog, 'uBreath'),
      reveal: gl.getUniformLocation(prog, 'uReveal'),
    };
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // The canvas is fixed, so its rect only changes on resize.
    let rect = canvas.getBoundingClientRect();
    const resize = () => {
      rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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

    const base = import.meta.env.BASE_URL;
    Promise.all([
      loadImage(`${base}hero/anime-bust.webp`),
      loadImage(`${base}hero/anime-bust-depth.png`),
    ])
      .then(([img, depth]) => {
        if (disposed) return;
        texture(gl, img, 0);
        texture(gl, depth, 1);
        gl.uniform1i(u.img, 0);
        gl.uniform1i(u.depth, 1);
        resize();

        removeTicker = addTicker((time) => {
          if (document.hidden) return;
          if (!start) start = time;
          tickPointer(time);

          // Exact direction from his face to the pointer. Strength ramps up
          // over the first ~200px, then stays full, so the face always points
          // along the line to the cursor rather than drifting to a corner.
          const faceX = rect.left + rect.width * FACE_U;
          const faceY = rect.top + rect.height * FACE_V;
          const dx = pointerState.sx - faceX;
          const dy = pointerState.sy - faceY;
          const dist = Math.hypot(dx, dy) || 1;
          const strength = Math.min(1, dist / 200);
          const tx = (dx / dist) * strength;
          const ty = (dy / dist) * strength;
          look.x += (tx - look.x) * 0.16;
          look.y += (ty - look.y) * 0.16;
          reveal = Math.min(1, reveal + 0.025);

          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.uniform2f(u.look, look.x, look.y);
          gl.uniform1f(u.breath, reduce ? 0 : Math.sin(((time - start) / 1000) * 1.6));
          gl.uniform1f(u.reveal, reveal);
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
    <div className="anime-companion" aria-hidden="true">
      <span className="anime-companion__glow" />
      <canvas ref={canvasRef} className="anime-companion__canvas" />
    </div>
  );
}
