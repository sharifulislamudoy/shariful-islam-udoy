import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { TECH_ICONS } from './techIcons';
import { scrollState, SECTION_SIDES, addTicker } from './scrollState';
import { pointerState, startPointerTracking, tickPointer } from './pointerState';

const FOV = 40;
const CAM_Z = 12;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
/** Half of the visible height (world units) at depth z. */
const halfHeightAt = (z) => (CAM_Z - z) * TAN;

const tmpVec = new THREE.Vector3();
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

function makeGlowTexture(inner = 'rgba(120,220,255,1)', outer = 'rgba(37,99,235,0)') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.25, 'rgba(56,189,248,0.45)');
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
        color: new THREE.Color(color).lerp(new THREE.Color('#0b1636'), dim),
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

const RING_COLORS = ['#22d3ee', '#3b82f6', '#818cf8'];

function OrbitRing({ radius, tilt, color, speed, offset }) {
  const sat = useRef();
  useFrame((state) => {
    const a = state.clock.elapsedTime * speed + offset;
    sat.current?.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
  });
  return (
    <group rotation={tilt}>
      <mesh>
        <torusGeometry args={[radius, 0.014, 6, 120]} />
        <meshBasicMaterial color={color} transparent opacity={0.85} toneMapped={false} />
      </mesh>
      <mesh ref={sat}>
        <sphereGeometry args={[0.075, 10, 10]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Dust({ count = 420 }) {
  const ref = useRef();
  const geometry = useMemo(() => {
    const rand = mulberry32(3);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const r = 2.0 + Math.pow(rand(), 1.6) * 1.6;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (rand() - 0.5) * 0.25;
      pos[i * 3 + 2] = Math.sin(a) * r;
      c.set(rand() > 0.5 ? '#67e8f9' : '#60a5fa');
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, [count]);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.08 * motionScale;
  });
  return (
    <points ref={ref} geometry={geometry} rotation={[0.42, 0, 0.18]}>
      <pointsMaterial
        size={0.035}
        vertexColors
        transparent
        opacity={0.9}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

function HeroEmblem({ compact }) {
  const root = useRef();
  const body = useRef();
  const crystal = useRef();
  const shell = useRef();
  const rings = useRef();
  const halo = useRef();
  const motionRef = useRef({ x: 3, y: 0, z: -3, s: 0, excite: 0, sections: [], lastLookup: -1 });
  const core = useRef();
  const glow = useMemo(() => makeGlowTexture(), []);
  const crystalGeo = useMemo(() => new THREE.IcosahedronGeometry(1.05, 0), []);
  const crystalEdges = useMemo(() => new THREE.EdgesGeometry(crystalGeo), [crystalGeo]);
  useEffect(
    () => () => {
      glow.dispose();
      crystalGeo.dispose();
      crystalEdges.dispose();
    },
    [glow, crystalGeo, crystalEdges]
  );

  useFrame((state, dt) => {
    const mv = motionRef.current;
    const t = state.clock.elapsedTime;
    const { width, height } = state.size;
    const aspect = width / height;
    dt = Math.min(dt, 0.05);

    // Measure section positions only about once a second (no per-frame
    // layout reads); in between, compare against the scroll position.
    if (t - mv.lastLookup > 1) {
      const sy = window.scrollY;
      mv.sections = SECTION_SIDES.map(([id, side]) => {
        const el = document.getElementById(id);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { id, side, top: r.top + sy, bottom: r.bottom + sy };
      }).filter(Boolean);
      mv.lastLookup = t;
    }
    let side = 1;
    let active = 'home';
    const probe = scrollState.y + height * 0.45;
    // Walk backwards: the hero is sticky, so it "contains" the probe forever.
    for (let i = mv.sections.length - 1; i >= 0; i--) {
      const sec = mv.sections[i];
      if (sec.top <= probe && sec.bottom > probe) {
        side = sec.side;
        active = sec.id;
        break;
      }
    }

    let tz, tx, ty, ts;
    if (active === 'home') {
      tz = compact ? -2 : -3.2;
      const hh = halfHeightAt(tz);
      const hw = hh * aspect;
      // Mobile: keep the left edge so it never covers the character above the chat.
      tx = compact ? -hw * 0.8 : hw * 0.5;
      ty = compact ? -hh * 0.05 : 0.1;
      ts = compact ? 0.42 : 1.0;
    } else {
      tz = compact ? -2.5 : -1.5;
      const hh = halfHeightAt(tz);
      const hw = hh * aspect;
      tx = side * hw * (compact ? 0.78 : 0.8);
      ty = compact ? hh * 0.45 : 0.2;
      ts = compact ? 0.36 : 0.66;
    }

    mv.x = THREE.MathUtils.damp(mv.x, tx, 2.4, dt);
    mv.y = THREE.MathUtils.damp(mv.y, ty, 2.4, dt);
    mv.z = THREE.MathUtils.damp(mv.z, tz, 2.4, dt);
    mv.s = THREE.MathUtils.damp(mv.s, ts, 2.2, dt);
    // Bank gently into the glide, based on the remaining distance (smooth,
    // frame-rate independent — no noisy per-frame velocity).
    const g = root.current;
    g.position.set(mv.x, mv.y + Math.sin(t * 0.6) * 0.1 * motionScale, mv.z);
    g.scale.setScalar(mv.s);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, THREE.MathUtils.clamp((mv.x - tx) * 0.06, -0.35, 0.35), 3, dt);

    // Where is the pointer relative to the emblem on screen?
    tmpVec.copy(g.position).project(state.camera);
    const ex = (tmpVec.x * 0.5 + 0.5) * width;
    const ey = (0.5 - tmpVec.y * 0.5) * height;
    const reach = Math.max(260, width * 0.28);
    const lx = THREE.MathUtils.clamp((pointerState.sx - ex) / reach, -1, 1);
    const ly = THREE.MathUtils.clamp((pointerState.sy - ey) / reach, -1, 1);
    const dist = Math.hypot(pointerState.sx - ex, pointerState.sy - ey);
    const near = 1 - THREE.MathUtils.smoothstep(dist, reach * 0.35, reach * 1.6);
    mv.excite = THREE.MathUtils.damp(mv.excite, near, 3, dt);
    const ex2 = mv.excite;

    const spin = (motionScale || 0) * (1 + ex2 * 2.2);
    crystal.current.rotation.y += dt * 0.3 * spin;
    crystal.current.rotation.x = Math.sin(t * 0.3) * 0.2 * spin;
    shell.current.rotation.y -= dt * 0.15 * spin;
    shell.current.rotation.z += dt * 0.05 * spin;
    rings.current.rotation.y += dt * 0.2 * spin;
    // The whole emblem turns to look at the pointer.
    body.current.rotation.x = THREE.MathUtils.damp(body.current.rotation.x, ly * 0.55, 4, dt);
    body.current.rotation.y = THREE.MathUtils.damp(body.current.rotation.y, lx * 0.75, 4, dt);
    core.current.rotation.y -= dt * 0.6 * spin;
    core.current.rotation.x += dt * 0.35 * spin;
    core.current.scale.setScalar(1 + Math.sin(t * 1.2) * 0.05 * motionScale + ex2 * 0.35);
    halo.current.material.opacity = 0.7 + Math.sin(t * 0.9) * 0.08 * motionScale + ex2 * 0.3;
  });

  return (
    <group ref={root}>
      <sprite ref={halo} scale={[5.6, 5.6, 1]} position={[0, 0, -1.2]}>
        <spriteMaterial
          map={glow}
          transparent
          opacity={0.6}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      <group ref={body}>
        <group ref={crystal}>
          <mesh geometry={crystalGeo} renderOrder={2}>
            <meshPhysicalMaterial
              color="#2563eb"
              metalness={0.6}
              roughness={0.12}
              clearcoat={1}
              clearcoatRoughness={0.05}
              iridescence={1}
              iridescenceIOR={1.6}
              iridescenceThicknessRange={[200, 700]}
              emissive="#1d4ed8"
              emissiveIntensity={0.25}
              transparent
              opacity={0.38}
              depthWrite={false}
              envMapIntensity={1.8}
              flatShading
            />
          </mesh>
          <lineSegments geometry={crystalEdges} renderOrder={3}>
            <lineBasicMaterial color="#7dd3fc" transparent opacity={0.9} toneMapped={false} />
          </lineSegments>
          <mesh ref={core} renderOrder={1}>
            <octahedronGeometry args={[0.4, 0]} />
            <meshBasicMaterial color="#cffafe" toneMapped={false} />
          </mesh>
          <sprite scale={[2.6, 2.6, 1]} renderOrder={4}>
            <spriteMaterial
              map={glow}
              transparent
              opacity={0.85}
              depthWrite={false}
              depthTest={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </sprite>
        </group>
        <mesh ref={shell}>
          <icosahedronGeometry args={[1.55, 1]} />
          <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.22} toneMapped={false} />
        </mesh>
        <group ref={rings}>
          <OrbitRing radius={2.05} tilt={[Math.PI / 2.2, 0, 0]} color={RING_COLORS[0]} speed={0.5} offset={0} />
          <OrbitRing radius={2.3} tilt={[Math.PI / 2, Math.PI / 3, 0]} color={RING_COLORS[1]} speed={-0.4} offset={2} />
          <OrbitRing radius={2.55} tilt={[Math.PI / 2, -Math.PI / 3, 0]} color={RING_COLORS[2]} speed={0.3} offset={4} />
        </group>
        <Dust count={compact ? 160 : 300} />
      </group>
    </group>
  );
}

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

function FrameDriver() {
  // Render from the shared ticker (same frame as Lenis), not R3F's own loop.
  const advance = useThree((s) => s.advance);
  // rAF time is in milliseconds; R3F's clock expects seconds.
  useEffect(() => addTicker((time) => advance(time / 1000)), [advance]);
  return null;
}

function BackgroundGradient() {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const base = g.createLinearGradient(0, 0, 0, 256);
    base.addColorStop(0, '#050b1f');
    base.addColorStop(0.55, '#030712');
    base.addColorStop(1, '#02040d');
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    const glowA = g.createRadialGradient(192, 38, 0, 192, 38, 170);
    glowA.addColorStop(0, 'rgba(30,64,175,0.38)');
    glowA.addColorStop(1, 'rgba(30,64,175,0)');
    g.fillStyle = glowA;
    g.fillRect(0, 0, 256, 256);
    const glowB = g.createRadialGradient(26, 218, 0, 26, 218, 150);
    glowB.addColorStop(0, 'rgba(8,145,178,0.2)');
    glowB.addColorStop(1, 'rgba(8,145,178,0)');
    g.fillStyle = glowB;
    g.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    scene.background = tex;
    return () => {
      scene.background = null;
      tex.dispose();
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

  const compact = typeof window !== 'undefined' && window.innerWidth < 768;
  const deviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const maxDpr = Math.min(deviceDpr, compact ? 1.25 : 1.5);
  const [dpr, setDpr] = useState(maxDpr);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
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
        <FrameDriver />
        {/* Drop resolution on weaker GPUs instead of dropping frames. */}
        <PerformanceMonitor
          onDecline={() => setDpr(1)}
          onIncline={() => setDpr(maxDpr)}
          flipflops={3}
          onFallback={() => setDpr(1)}
        />
        <BackgroundGradient />
        <fog attach="fog" args={['#050b1f', 14, 30]} />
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
        <HeroEmblem compact={compact} />
      </Canvas>
    </div>
  );
}
