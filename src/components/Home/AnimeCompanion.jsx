import { useEffect, useRef } from 'react';
import { addTicker } from '../3d/scrollState';
import { pointerState, startPointerTracking, tickPointer } from '../3d/pointerState';

/*
  The anime character peeking over the project-assistant panel.
  A tiny WebGL quad: the artwork plus a hand-made depth map (R = depth,
  G = head weight, B = torso). Shifting texture lookups by depth toward the
  pointer makes the head turn and look at the cursor; a light from the
  pointer's side rims the edges. One draw call, paused while off-screen.
*/

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); // y down
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uImg;
uniform sampler2D uDepth;
uniform vec2 uLook;    // -1..1, y down
uniform float uBreath; // -1..1
uniform float uReveal; // 0..1 fade-in
varying vec2 vUv;

void main() {
  vec3 m = texture2D(uDepth, vUv).rgb;
  float depth = m.r;
  float head = m.g;
  float torso = m.b;

  // Near parts move further toward the pointer -> the head turns to look.
  vec2 shift = uLook * vec2(0.05, 0.03) * depth * (0.25 + 0.75 * head);
  shift.y += uBreath * 0.004 * torso;
  vec2 uv = vUv - shift;

  vec4 c = texture2D(uImg, uv);

  // Light from the pointer's side, using the depth map's slope as a normal.
  float e = 0.006;
  float dx = texture2D(uDepth, uv + vec2(e, 0.0)).r - texture2D(uDepth, uv - vec2(e, 0.0)).r;
  float dy = texture2D(uDepth, uv + vec2(0.0, e)).r - texture2D(uDepth, uv - vec2(0.0, e)).r;
  vec2 slope = vec2(-dx, -dy) * 9.0;
  float facing = clamp(dot(slope, normalize(uLook + vec2(0.0001))), 0.0, 1.0);
  float lit = facing * clamp(length(uLook) * 1.4, 0.0, 1.0);
  c.rgb += vec3(0.2, 0.7, 1.0) * lit * 0.55 * c.a;

  // Fade out below the shoulders (that part sits behind the panel).
  float fade = 1.0 - smoothstep(0.32, 0.62, vUv.y);
  float a = c.a * fade * uReveal;
  gl_FragColor = vec4(c.rgb * a, a); // premultiplied
}`;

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
    let ready = false;
    let visible = true;
    let removeTicker = () => {};
    const look = { x: 0, y: 0 };
    let reveal = 0;
    let start = 0;
    let u = {};
    let frame = 0;
    let rect = canvas.getBoundingClientRect();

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
    u = {
      img: gl.getUniformLocation(prog, 'uImg'),
      depth: gl.getUniformLocation(prog, 'uDepth'),
      look: gl.getUniformLocation(prog, 'uLook'),
      breath: gl.getUniformLocation(prog, 'uBreath'),
      reveal: gl.getUniformLocation(prog, 'uReveal'),
    };
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);

    const base = import.meta.env.BASE_URL;
    Promise.all([loadImage(`${base}hero/anime.webp`), loadImage(`${base}hero/anime-depth.png`)])
      .then(([img, depth]) => {
        if (disposed) return;
        texture(gl, img, 0);
        texture(gl, depth, 1);
        gl.uniform1i(u.img, 0);
        gl.uniform1i(u.depth, 1);
        resize();
        ready = true;

        removeTicker = addTicker((time) => {
          if (!visible || document.hidden) return;
          if (!start) start = time;
          tickPointer(time);

          // Pointer relative to the character's head on screen (the rect is
          // re-measured every few frames, not every frame).
          if (frame++ % 12 === 0) rect = canvas.getBoundingClientRect();
          const r = rect;
          const headX = r.left + r.width * 0.42;
          const headY = r.top + r.height * 0.13;
          const range = Math.max(320, window.innerWidth * 0.35);
          const tx = Math.max(-1, Math.min(1, (pointerState.sx - headX) / range));
          const ty = Math.max(-1, Math.min(1, (pointerState.sy - headY) / range));
          look.x += (tx - look.x) * 0.12;
          look.y += (ty - look.y) * 0.12;
          reveal = Math.min(1, reveal + 0.03);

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
      io.disconnect();
      if (ready) gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  return <canvas ref={canvasRef} className="anime-companion" aria-hidden="true" />;
}
