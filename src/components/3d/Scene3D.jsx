import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { TECH_ICONS } from './techIcons';
import { scrollState, addTicker } from './scrollState';
import { pointerState, startPointerTracking, tickPointer } from './pointerState';

const FOV = 40;
const CAM_Z = 12;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
/** Half of the visible height (world units) at depth z. */
const halfHeightAt = (z) => (CAM_Z - z) * TAN;

const reduceMotion =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const motionScale = reduceMotion ? 0 : 1;

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const svgLoader = new SVGLoader();

function buildIconGeometry(icon) {
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${icon.viewBox}">${icon.paths
    .map((d) => `<path d="${d}"/>`)
    .join('')}</svg>`;
  const data = svgLoader.parse(markup);
  const shapes = data.paths.flatMap((p) => SVGLoader.createShapes(p));
  const geometry = new THREE.ExtrudeGeometry(shapes, {
    depth: 2.4,
    bevelEnabled: true,
    bevelThickness: 0.45,
    bevelSize: 0.26,
    bevelSegments: 1,
    curveSegments: 4,
  });
  geometry.center();
  geometry.rotateX(Math.PI); // SVG is y-down
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const size = Math.max(box.max.x - box.min.x, box.max.y - box.min.y);
  geometry.scale(1 / size, 1 / size, 1 / size);
  geometry.computeVertexNormals();
  return geometry;
}


/* ------------------------------------------------------------------ */
/* Floating tech logos                                                 */
/* ------------------------------------------------------------------ */

function TechLogo({ geometry, color, layout }) {
  const dim = layout.dim || 0;
  const ref = useRef();

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        // Logos behind the text are blended toward the background colour.
        color: new THREE.Color(color).lerp(new THREE.Color('#06080f'), dim),
        metalness: 0.5,
        roughness: 0.28,
        emissive: color,
        emissiveIntensity: 0.08 * (1 - dim),
        envMapIntensity: 1.4 * (1 - dim),
      }),
    [color, dim]
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state) => {
    const m = ref.current;
    if (!m) return;
    const t = state.clock.elapsedTime;
    const { width, height } = state.size;
    const aspect = width / height;
    const { z, fx, base, parallax, scale, phase } = layout;

    const hh = halfHeightAt(z);
    const hw = hh * aspect;
    const range = hh * 2 + 3.2;
    // Scroll moves the field upward (like content) but slower with depth.
    const scrollUnits = (scrollState.y / height) * hh * 2 * parallax;
    let y = base * range + scrollUnits;
    y = ((((y + range / 2) % range) + range) % range) - range / 2;

    // Slow, calm float: nothing reacts to scroll speed or the mouse.
    const bob = Math.sin(t * 0.5 + phase) * 0.15 * motionScale;
    m.position.set(fx * hw + Math.sin(t * 0.3 + phase) * 0.1 * motionScale, y + bob, z);
    // Logos gently turn to face the cursor / finger.
    m.rotation.y = Math.sin(t * 0.35 + phase) * 0.3 * motionScale + pointerState.nx * 0.45;
    m.rotation.x = Math.sin(t * 0.25 + phase * 2) * 0.1 * motionScale - pointerState.ny * 0.3;
    m.rotation.z = 0;
    m.scale.setScalar(scale);
  });

  return <mesh ref={ref} geometry={geometry} material={material} />;
}

// Logo meshes are built once and cached for the page's lifetime. Building
// starts in idle time as soon as this module loads (during the intro screen),
// so nothing heavy happens on the frame the portfolio appears.
let iconGeometryCache = null;
function getIconGeometries() {
  if (!iconGeometryCache) {
    iconGeometryCache = {};
    TECH_ICONS.forEach((icon) => {
      try {
        iconGeometryCache[icon.id] = buildIconGeometry(icon);
      } catch {
        /* skip an icon that fails to triangulate */
      }
    });
  }
  return iconGeometryCache;
}
if (typeof window !== 'undefined') {
  (window.requestIdleCallback || ((fn) => setTimeout(fn, 200)))(() => getIconGeometries());
}

function TechField({ compact }) {
  const geometries = useMemo(getIconGeometries, []);

  const layouts = useMemo(() => {
    const rand = mulberry32(7);
    const icons = TECH_ICONS.filter((i) => geometries[i.id]);
    const list = compact ? icons.slice(0, 9) : icons;
    // Spread the logos over the whole screen on a jittered grid. Logos near
    // the centre (behind the text) sit deeper, so fog keeps them subtle.
    const cols = compact ? 3 : 4;
    const rows = Math.ceil(list.length / cols);
    return list.map((icon, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const colCenter = ((col + 0.5) / cols) * 2 - 1; // -1..1
      const fx = THREE.MathUtils.clamp(colCenter + (rand() - 0.5) * (1.2 / cols), -0.94, 0.94);
      const centreness = 1 - Math.min(1, Math.abs(fx) / 0.7); // 1 in the middle
      const z = -7 - centreness * 5 - rand() * 2.5;
      return {
        icon,
        z,
        fx,
        // stagger rows and offset alternate columns so it never looks gridded
        base: (row + (col % 2) * 0.5 + (rand() - 0.5) * 0.35) / rows,
        parallax: 0.45 - centreness * 0.15,
        scale: (compact ? 0.85 : 1.25) * (0.85 + rand() * 0.35),
        phase: rand() * Math.PI * 2,
        dim: centreness * 0.65,
      };
    });
  }, [geometries, compact]);

  return layouts.map((layout) => (
    <TechLogo
      key={layout.icon.id}
      geometry={geometries[layout.icon.id]}
      color={layout.icon.color}
      layout={layout}
    />
  ));
}

/* ------------------------------------------------------------------ */
/* Hero emblem – an iridescent crystal core with orbiting rings          */
/* ------------------------------------------------------------------ */
/* Background star field                                               */
/* ------------------------------------------------------------------ */

function StarField({ count = 900 }) {
  const ref = useRef();
  const geometry = useMemo(() => {
    const rand = mulberry32(11);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();
    const palette = ['#93c5fd', '#67e8f9', '#e0f2fe', '#818cf8'];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rand() - 0.5) * 60;
      pos[i * 3 + 1] = (rand() - 0.5) * 40;
      pos[i * 3 + 2] = -6 - rand() * 26;
      c.set(palette[Math.floor(rand() * palette.length)]);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, [count]);

  useFrame((state) => {
    if (!ref.current) return;
    const h = state.size.height;
    // Slow parallax drift, wrapped so the field never runs out.
    const y = ((scrollState.y / h) * 2.2) % 40;
    ref.current.position.y = y > 20 ? y - 40 : y;
    ref.current.rotation.z = state.clock.elapsedTime * 0.004 * motionScale;
  });

  return (
    <group ref={ref}>
      {[-40, 0, 40].map((o) => (
        <points key={o} geometry={geometry} position={[0, o, 0]}>
          <pointsMaterial
            size={0.07}
            vertexColors
            transparent
            opacity={0.75}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </points>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Scroll sampling, frame driver, background, camera                    */
/* ------------------------------------------------------------------ */

function ScrollSampler() {
  // Runs before everything else each frame: sample scroll + velocity.
  const prev = useRef(window.scrollY);
  useFrame((state) => {
    tickPointer(state.clock.elapsedTime * 1000);
    const y = window.scrollY;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollState.velocity = y - prev.current;
    scrollState.y = y;
    scrollState.progress = Math.min(1, Math.max(0, y / max));
    prev.current = y;
  }, -1);
  return null;
}

function FrameDriver({ wrapRef }) {
  // Render from the shared ticker (same frame as Lenis), not R3F's own loop.
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    // The 3D field belongs to the hero: it fades out as the next section
    // slides over the hero and then stops rendering entirely, so the rest
    // of the page scrolls with the GPU free.
    let endY = Infinity;
    let measuredAt = -1e9;
    let shown = -1;
    return addTicker((time) => {
      if (time - measuredAt > 1000) {
        measuredAt = time;
        const next = document.getElementById('about');
        endY = next ? next.getBoundingClientRect().top + window.scrollY : Infinity;
      }
      const vh = window.innerHeight;
      const start = endY - vh * 0.9;
      const f = Math.min(1, Math.max(0, (window.scrollY - start) / (endY - start)));
      const opacity = 1 - f * f * (3 - 2 * f);
      const el = wrapRef.current;
      if (el && Math.abs(opacity - shown) > 0.004) {
        shown = opacity;
        el.style.opacity = String(opacity * (el.dataset.base ? Number(el.dataset.base) : 1));
        el.style.visibility = opacity > 0 ? 'visible' : 'hidden';
      }
      if (opacity <= 0) return; // off screen: no rendering at all
      // rAF time is in milliseconds; R3F's clock expects seconds.
      advance(time / 1000);
    });
  }, [advance, wrapRef]);
  return null;
}

function BackgroundGradient() {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    // Pure black backdrop (the earlier navy gradient lives in git history).
    scene.background = new THREE.Color('#000000');
    return () => {
      scene.background = null;
    };
  }, [scene]);
  return null;
}

function CameraRig() {
  useFrame((state) => {
    // Fixed camera: the background never shifts when the mouse moves.
    state.camera.lookAt(0, 0, -4);
  }, -1);
  return null;
}

/* ------------------------------------------------------------------ */

export default function Scene3D() {
  useEffect(() => startPointerTracking(), []);
  const wrapRef = useRef(null);

  const compact = typeof window !== 'undefined' && window.innerWidth < 768;
  const deviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  // The logos sit behind fog and content, so full retina resolution buys
  // little and costs most of the GPU time; 1.25 keeps them crisp enough.
  const maxDpr = Math.min(deviceDpr, compact ? 1 : 1.25);
  const [dpr, setDpr] = useState(maxDpr);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
      data-base={compact ? '0.8' : '1'}
      style={compact ? { opacity: 0.8 } : undefined}
    >
      <Canvas
        frameloop="never"
        dpr={dpr}
        gl={{
          antialias: !compact,
          alpha: false,
          stencil: false,
          powerPreference: 'high-performance',
        }}
        camera={{ fov: FOV, position: [0, 0, CAM_Z], near: 0.1, far: 80 }}
      >
        <FrameDriver wrapRef={wrapRef} />
        {/* Drop resolution on weaker GPUs instead of dropping frames. */}
        <PerformanceMonitor
          onDecline={() => setDpr(1)}
          onIncline={() => setDpr(maxDpr)}
          flipflops={3}
          onFallback={() => setDpr(1)}
        />
        <BackgroundGradient />
        <fog attach="fog" args={['#000000', 14, 30]} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 7, 8]} intensity={1.8} color="#dbeafe" />
        <directionalLight position={[-7, -3, -4]} intensity={1.2} color="#3b82f6" />

        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={2.4} color="#e0f2fe" position={[0, 6, 4]} scale={[12, 2, 1]} rotation-x={Math.PI / 2} />
          <Lightformer form="rect" intensity={3} color="#22d3ee" position={[-7, 1, 2]} scale={[2, 8, 1]} rotation-y={Math.PI / 2} />
          <Lightformer form="rect" intensity={3} color="#3b82f6" position={[7, -1, 2]} scale={[2, 8, 1]} rotation-y={-Math.PI / 2} />
          <Lightformer form="ring" intensity={2} color="#818cf8" position={[0, 0, -8]} scale={6} />
        </Environment>

        <ScrollSampler />
        <CameraRig />
        <StarField count={compact ? 260 : 520} />
        <TechField compact={compact} />
      </Canvas>
    </div>
  );
}
