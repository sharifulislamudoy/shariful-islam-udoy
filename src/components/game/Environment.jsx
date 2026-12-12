import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { FOG_COLOR, MOON_DIR as GLOW_DIR } from './gameData';

/*
 * Neon coastal night: deep navy sky with a pink sunset glow behind the skyline,
 * a calm reflective ocean, a curving wet road with street lamps and palm trees,
 * a lit bridge across the bay and neon-edged towers.
 */

const PLAZA_RADIUS = 44;
const ROAD_OUTER = 52;
const WALK_OUTER = 56;
const SHORE = 60;

// Ocean covers the half of the world facing the skyline; land with low buildings is behind.
const GLOW_ANGLE = Math.atan2(GLOW_DIR.z, GLOW_DIR.x);
const OCEAN_HALF_WIDTH = THREE.MathUtils.degToRad(105);

function isOceanSide(angle) {
  const d = Math.atan2(Math.sin(angle - GLOW_ANGLE), Math.cos(angle - GLOW_ANGLE));
  return Math.abs(d) < OCEAN_HALF_WIDTH;
}

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function mergeGeometries(geometries) {
  const parts = geometries.map((g) => (g.index ? g.toNonIndexed() : g));
  const total = parts.reduce((n, g) => n + g.attributes.position.count, 0);
  const merged = new THREE.BufferGeometry();
  ['position', 'normal', 'uv'].forEach((name) => {
    const itemSize = parts[0].attributes[name].itemSize;
    const array = new Float32Array(total * itemSize);
    let offset = 0;
    parts.forEach((g) => {
      array.set(g.attributes[name].array, offset);
      offset += g.attributes[name].array.length;
    });
    merged.setAttribute(name, new THREE.BufferAttribute(array, itemSize));
  });
  return merged;
}

function radialTexture(stops, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([k, color]) => g.addColorStop(k, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- shared sky colour (dome + ocean reflections) ---------- */

const SKY_GLSL = /* glsl */ `
  uniform vec3 uGlowDir;
  uniform float uTime;
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise2(p); p *= 2.03; a *= 0.5; }
    return v;
  }
  vec3 skyColor(vec3 d, bool withStars) {
    float h = clamp(d.y, -0.1, 1.0);
    vec3 zenith = vec3(0.012, 0.02, 0.07);
    vec3 mid = vec3(0.04, 0.06, 0.2);
    vec3 horizon = vec3(0.09, 0.09, 0.3);
    vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));
    col = mix(col, zenith, smoothstep(0.18, 0.75, h));

    vec2 flatD = normalize(d.xz + 1e-5);
    vec2 flatG = normalize(uGlowDir.xz);
    float side = max(dot(flatD, flatG), 0.0);
    float low = 1.0 - smoothstep(0.0, 0.14, h);
    col += vec3(1.0, 0.22, 0.45) * pow(side, 4.0) * low * 0.8;
    col += vec3(1.0, 0.45, 0.35) * pow(side, 10.0) * (1.0 - smoothstep(0.0, 0.08, h)) * 0.6;
    col += vec3(0.35, 0.18, 0.7) * pow(side, 2.0) * low * 0.2;

    vec2 uv = d.xz / max(d.y + 0.12, 0.05);
    float c = fbm(uv * 0.55 + vec2(uTime * 0.008, uTime * 0.003));
    float cloud = smoothstep(0.45, 0.85, c) * smoothstep(0.02, 0.15, h) * (1.0 - smoothstep(0.55, 0.9, h));
    vec3 cloudCol = mix(vec3(0.03, 0.04, 0.12), vec3(0.75, 0.22, 0.45), pow(side, 2.5) * (1.0 - smoothstep(0.05, 0.35, h)));
    col = mix(col, cloudCol, cloud * 0.85);

    if (withStars) {
      vec3 cell = floor(d * 240.0);
      float s = fract(sin(dot(cell, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
      float star = step(0.9975, s) * smoothstep(0.25, 0.6, h) * (1.0 - cloud);
      col += vec3(star) * (0.5 + 0.5 * sin(uTime * (1.0 + s * 3.0) + s * 40.0));
    }
    return col;
  }
`;

function SkyDome() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { uTime: { value: 0 }, uGlowDir: { value: GLOW_DIR } },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          ${SKY_GLSL}
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            vec3 col = skyColor(d, true);
            col *= mix(0.3, 1.0, smoothstep(-0.08, 0.01, d.y));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [],
  );
  const dome = useRef();
  useFrame(({ clock, camera }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
    dome.current.position.copy(camera.position);
  });
  return (
    <mesh ref={dome} material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[450, 48, 24]} />
    </mesh>
  );
}

/* ---------- ocean ---------- */

function Ocean() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        fog: false,
        uniforms: {
          uTime: { value: 0 },
          uGlowDir: { value: GLOW_DIR },
          uFog: { value: new THREE.Color(FOG_COLOR) },
          uShore: { value: SHORE },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          void main() {
            vec4 w = modelMatrix * vec4(position, 1.0);
            vWorld = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }
        `,
        fragmentShader: /* glsl */ `
          ${SKY_GLSL}
          uniform vec3 uFog;
          uniform float uShore;
          varying vec3 vWorld;
          void main() {
            vec2 p = vWorld.xz;
            float t = uTime;
            float n1 = noise2(p * 0.08 + vec2(t * 0.05, t * 0.03));
            float n2 = noise2(p * 0.35 - vec2(t * 0.12, -t * 0.08));
            float n3 = noise2(p * 1.4 + vec2(t * 0.3, t * 0.2));
            vec3 n = normalize(vec3((n1 - 0.5) * 0.25 + (n2 - 0.5) * 0.18 + (n3 - 0.5) * 0.08, 1.0,
                                    (n2 - 0.5) * 0.25 + (n3 - 0.5) * 0.12 + (n1 - 0.5) * 0.1));
            vec3 viewDir = normalize(vWorld - cameraPosition);
            vec3 r = reflect(viewDir, n);
            r.y = abs(r.y);
            vec3 refl = skyColor(r, false);
            float fresnel = 0.08 + 0.92 * pow(1.0 - max(dot(-viewDir, n), 0.0), 4.0);
            vec3 col = mix(vec3(0.01, 0.02, 0.06), refl, fresnel);

            vec2 fd = normalize(p - cameraPosition.xz);
            float towards = pow(max(dot(fd, normalize(uGlowDir.xz)), 0.0), 6.0);
            col += vec3(1.0, 0.45, 0.7) * smoothstep(0.78, 0.95, n3) * towards * 0.8;

            float dist0 = length(p);
            float foam = (1.0 - smoothstep(uShore, uShore + 3.5, dist0)) * smoothstep(0.45, 0.8, noise2(p * 1.2 + t * 0.4));
            col += vec3(0.5, 0.7, 1.0) * foam * 0.35;

            float dist = length(vWorld - cameraPosition);
            col = mix(col, uFog, smoothstep(140.0, 420.0, dist) * 0.85);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [],
  );
  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
  });
  // RingGeometry lies in XY; rotated flat, angle θ maps to (cos θ, -sin θ) in XZ.
  const thetaCenter = -GLOW_ANGLE;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]} material={material}>
      <ringGeometry args={[SHORE - 2, 700, 128, 8, thetaCenter - OCEAN_HALF_WIDTH, OCEAN_HALF_WIDTH * 2]} />
    </mesh>
  );
}

/* ---------- wet ground with road markings ---------- */

function useGroundTexture() {
  return useMemo(() => {
    const size = 2048;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const px = size / (2 * SHORE);
    const cx = size / 2;
    const disc = (r, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cx, r * px, 0, Math.PI * 2);
      ctx.fill();
    };
    const ring = (r, color, width) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width * px;
      ctx.beginPath();
      ctx.arc(cx, cx, r * px, 0, Math.PI * 2);
      ctx.stroke();
    };
    ctx.fillStyle = '#05060c';
    ctx.fillRect(0, 0, size, size);
    disc(WALK_OUTER, '#1a1c30');
    disc(ROAD_OUTER, '#090a14');
    disc(PLAZA_RADIUS, '#121528');

    ctx.strokeStyle = 'rgba(120,130,200,0.08)';
    ctx.lineWidth = 2;
    for (let r = 4; r < PLAZA_RADIUS; r += 4) {
      ctx.beginPath();
      ctx.arc(cx, cx, r * px, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 48; i += 1) {
      const a = (i / 48) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 3 * px, cx + Math.sin(a) * 3 * px);
      ctx.lineTo(cx + Math.cos(a) * PLAZA_RADIUS * px, cx + Math.sin(a) * PLAZA_RADIUS * px);
      ctx.stroke();
    }
    ring(PLAZA_RADIUS, '#3a3f5c', 0.35);
    ring(ROAD_OUTER, '#3a3f5c', 0.35);
    ring(PLAZA_RADIUS + 0.6, 'rgba(240,190,90,0.6)', 0.12);
    ring(ROAD_OUTER - 0.6, 'rgba(240,190,90,0.6)', 0.12);
    ctx.setLineDash([3 * px, 3 * px]);
    ring((PLAZA_RADIUS + ROAD_OUTER) / 2, 'rgba(230,230,240,0.55)', 0.14);
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 160; i += 1) {
      const a = (i / 160) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * ROAD_OUTER * px, cx + Math.sin(a) * ROAD_OUTER * px);
      ctx.lineTo(cx + Math.cos(a) * WALK_OUTER * px, cx + Math.sin(a) * WALK_OUTER * px);
      ctx.stroke();
    }
    // Puddles: darker patches read as wetter, more mirror-like spots.
    const rand = seeded(5);
    for (let i = 0; i < 260; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = rand() * WALK_OUTER;
      const s = (0.6 + rand() * 2.4) * px;
      const x = cx + Math.cos(a) * r * px;
      const y = cx + Math.sin(a) * r * px;
      const g = ctx.createRadialGradient(x, y, 0, x, y, s);
      g.addColorStop(0, 'rgba(0,0,0,0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - s, y - s, s * 2, s * 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, []);
}

function WetGround({ reflections }) {
  const map = useGroundTexture();
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow name="ground">
      <circleGeometry args={[SHORE, 128]} />
      {reflections ? (
        <MeshReflectorMaterial
          map={map}
          resolution={512}
          blur={[400, 120]}
          mixBlur={1}
          mixStrength={3.2}
          mixContrast={1.1}
          depthScale={1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.3}
          mirror={0.75}
          roughness={0.75}
          metalness={0.5}
          color="#b7bede"
        />
      ) : (
        <meshStandardMaterial map={map} roughness={0.35} metalness={0.6} color="#c4c9e6" />
      )}
    </mesh>
  );
}

/* ---------- rocks, lamps, palms ---------- */

function Rocks() {
  const ref = useRef();
  const items = useMemo(() => {
    const rand = seeded(77);
    const list = [];
    for (let i = 0; i < 220; i += 1) {
      const a = rand() * Math.PI * 2;
      const keep = rand();
      if (!isOceanSide(a) && keep < 0.7) continue;
      list.push({ a, r: WALK_OUTER + 0.8 + rand() * 4.5, s: 0.5 + rand() * 1.4, rot: [rand() * 3, rand() * 3, rand() * 3] });
    }
    return list;
  }, []);
  useEffect(() => {
    const dummy = new THREE.Object3D();
    items.forEach((it, i) => {
      dummy.position.set(Math.cos(it.a) * it.r, -0.35, Math.sin(it.a) * it.r);
      dummy.rotation.set(...it.rot);
      dummy.scale.set(it.s, it.s * 0.6, it.s);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow receiveShadow>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#141626" roughness={0.6} metalness={0.2} />
    </instancedMesh>
  );
}

function StreetLamps() {
  const count = 28;
  const poles = useRef();
  const bulbs = useRef();
  const pools = useRef();
  const placements = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + 0.06;
        return { x: Math.cos(a) * (ROAD_OUTER + 1.2), z: Math.sin(a) * (ROAD_OUTER + 1.2) };
      }),
    [],
  );
  const poleGeometry = useMemo(() => {
    const pole = new THREE.CylinderGeometry(0.08, 0.12, 6, 8);
    pole.translate(0, 3, 0);
    const arm = new THREE.BoxGeometry(0.08, 0.08, 1.4);
    arm.translate(0, 5.95, -0.65);
    const head = new THREE.BoxGeometry(0.3, 0.14, 0.5);
    head.translate(0, 5.9, -1.3);
    return mergeGeometries([pole, arm, head]);
  }, []);
  const poolTexture = useMemo(
    () => radialTexture([[0, 'rgba(255,190,110,0.85)'], [0.4, 'rgba(255,150,80,0.3)'], [1, 'rgba(255,120,60,0)']]),
    [],
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    placements.forEach((p, i) => {
      // Local -Z (the arm) points towards the centre, over the road.
      dummy.position.set(p.x, 0, p.z);
      dummy.rotation.set(0, Math.atan2(p.x, p.z), 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      poles.current.setMatrixAt(i, dummy.matrix);

      const inward = new THREE.Vector3(-p.x, 0, -p.z).normalize();
      dummy.position.set(p.x + inward.x * 1.3, 5.78, p.z + inward.z * 1.3);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bulbs.current.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x + inward.x * 1.6, 0.03, p.z + inward.z * 1.6);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(7);
      dummy.updateMatrix();
      pools.current.setMatrixAt(i, dummy.matrix);
    });
    [poles, bulbs, pools].forEach((r) => {
      r.current.instanceMatrix.needsUpdate = true;
    });
  }, [placements]);

  return (
    <group>
      <instancedMesh ref={poles} args={[poleGeometry, undefined, count]} castShadow>
        <meshStandardMaterial color="#0d0f1c" roughness={0.4} metalness={0.7} />
      </instancedMesh>
      <instancedMesh ref={bulbs} args={[undefined, undefined, count]}>
        <sphereGeometry args={[0.16, 12, 8]} />
        <meshBasicMaterial color="#ffd29a" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={pools} args={[undefined, undefined, count]} renderOrder={2}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={poolTexture} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

function usePalmGeometry() {
  return useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.25, 3, 0),
      new THREE.Vector3(0.9, 6, 0),
      new THREE.Vector3(1.8, 8.6, 0),
    ]);
    const trunk = new THREE.TubeGeometry(curve, 24, 0.22, 7, false);
    const pos = trunk.attributes.position;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 1) {
      tmp.fromBufferAttribute(pos, i);
      const k = THREE.MathUtils.clamp(tmp.y / 8.6, 0, 1);
      const centre = curve.getPoint(k);
      tmp.sub(centre).multiplyScalar(1.15 - k * 0.55).add(centre);
      pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
    trunk.computeVertexNormals();

    const top = curve.getPoint(1);
    const fronds = [];
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2;
      const leaf = new THREE.PlaneGeometry(0.9, 4.2, 1, 8);
      const lp = leaf.attributes.position;
      for (let j = 0; j < lp.count; j += 1) {
        const y = lp.getY(j) + 2.1;
        const x = lp.getX(j) * (1 - y / 4.6);
        lp.setXYZ(j, x, -Math.pow(y / 4.2, 2) * 2.2, y);
      }
      leaf.rotateX(-0.25);
      leaf.rotateY(a);
      leaf.translate(top.x, top.y, top.z);
      leaf.computeVertexNormals();
      fronds.push(leaf);
    }
    return { trunk, fronds: mergeGeometries(fronds) };
  }, []);
}

function Palms() {
  const { trunk, fronds } = usePalmGeometry();
  const trunkRef = useRef();
  const frondRef = useRef();
  const items = useMemo(() => {
    const rand = seeded(19);
    const list = [];
    for (let i = 0; i < 22; i += 1) {
      const a = (i / 22) * Math.PI * 2 + 0.2;
      list.push({ a, r: WALK_OUTER - 1.2, s: 0.85 + rand() * 0.35, yaw: rand() * Math.PI * 2 });
    }
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2 + Math.PI / 8;
      list.push({ a, r: 37, s: 0.75 + rand() * 0.25, yaw: rand() * Math.PI * 2 });
    }
    for (let i = 0; i < 40; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = 64 + rand() * 30;
      const s = 0.9 + rand() * 0.5;
      const yaw = rand() * Math.PI * 2;
      if (!isOceanSide(a)) list.push({ a, r, s, yaw });
    }
    return list;
  }, []);
  useEffect(() => {
    const dummy = new THREE.Object3D();
    items.forEach((it, i) => {
      dummy.position.set(Math.cos(it.a) * it.r, 0, Math.sin(it.a) * it.r);
      dummy.rotation.set(0, it.yaw, 0);
      dummy.scale.setScalar(it.s);
      dummy.updateMatrix();
      trunkRef.current.setMatrixAt(i, dummy.matrix);
      frondRef.current.setMatrixAt(i, dummy.matrix);
    });
    trunkRef.current.instanceMatrix.needsUpdate = true;
    frondRef.current.instanceMatrix.needsUpdate = true;
  }, [items]);
  return (
    <group>
      <instancedMesh ref={trunkRef} args={[trunk, undefined, items.length]} castShadow>
        <meshStandardMaterial color="#1a1420" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={frondRef} args={[fronds, undefined, items.length]} castShadow>
        <meshStandardMaterial color="#0c1a1c" roughness={0.8} side={THREE.DoubleSide} emissive="#0a1630" emissiveIntensity={0.4} />
      </instancedMesh>
    </group>
  );
}

/* ---------- skyline, bridge and shore buildings ---------- */

const NEON = ['#22d3ee', '#a855f7', '#f472b6', '#60a5fa', '#38bdf8'];

function Skyline() {
  const data = useMemo(() => {
    const rand = seeded(2024);
    const towers = [];
    const windowPos = [];
    const windowCol = [];
    const warm = new THREE.Color('#ffcf8a');
    const cool = new THREE.Color('#9be7ff');
    const pink = new THREE.Color('#f9a8d4');
    for (let i = 0; i < 90; i += 1) {
      const spread = (rand() - 0.5) * 2;
      const a = GLOW_ANGLE + spread * THREE.MathUtils.degToRad(70);
      const r = 230 + rand() * 130 + Math.abs(spread) * 30;
      const centre = 1 - Math.abs(spread);
      const h = 8 + Math.pow(rand(), 1.8) * 42 * (0.35 + centre) + (i < 5 ? 34 : 0);
      const w = 6 + rand() * 10;
      const d = 6 + rand() * 10;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const neonPick = rand();
      const neonIndex = Math.floor(rand() * NEON.length);
      const round = rand() < 0.15;
      towers.push({ x, z, w, d, h, yaw: -a, neon: neonPick < 0.45 ? NEON[neonIndex] : null, round });
      const nx = Math.cos(a);
      const nz = Math.sin(a);
      const rows = Math.floor(h / 2.2);
      const cols = Math.max(2, Math.floor(w / 1.6));
      for (let row = 1; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          if (rand() < 0.55) continue;
          const off = (col / (cols - 1) - 0.5) * (w - 1.5);
          windowPos.push(x - nx * (d / 2 + 0.05) - nz * off, row * 2.2, z - nz * (d / 2 + 0.05) + nx * off);
          const pick = rand();
          const c = pick < 0.6 ? warm : pick < 0.85 ? cool : pink;
          windowCol.push(c.r, c.g, c.b);
        }
      }
    }
    const windows = new THREE.BufferGeometry();
    windows.setAttribute('position', new THREE.Float32BufferAttribute(windowPos, 3));
    windows.setAttribute('color', new THREE.Float32BufferAttribute(windowCol, 3));
    return { towers, plain: towers.filter((t) => !t.round), windows };
  }, []);

  const boxRef = useRef();
  useEffect(() => {
    const dummy = new THREE.Object3D();
    data.plain.forEach((t, i) => {
      dummy.position.set(t.x, t.h / 2 - 1, t.z);
      dummy.rotation.set(0, t.yaw, 0);
      dummy.scale.set(t.d, t.h, t.w);
      dummy.updateMatrix();
      boxRef.current.setMatrixAt(i, dummy.matrix);
    });
    boxRef.current.instanceMatrix.needsUpdate = true;
  }, [data]);

  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), []);

  return (
    <group>
      <instancedMesh ref={boxRef} args={[undefined, undefined, data.plain.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#0a0d22" roughness={0.3} metalness={0.8} emissive="#0b1035" emissiveIntensity={0.35} />
      </instancedMesh>
      {data.plain
        .filter((t) => t.neon)
        .map((t, i) => (
          <lineSegments key={i} geometry={edges} position={[t.x, t.h / 2 - 1, t.z]} rotation={[0, t.yaw, 0]} scale={[t.d, t.h, t.w]}>
            <lineBasicMaterial color={t.neon} toneMapped={false} fog={false} />
          </lineSegments>
        ))}
      {/* Rounded landmark towers with glowing crowns, like the curved tower in the artwork */}
      {data.towers
        .filter((t) => t.round)
        .map((t, i) => (
          <group key={`r${i}`} position={[t.x, 0, t.z]}>
            <mesh position={[0, t.h / 2, 0]}>
              <cylinderGeometry args={[t.w / 2, t.w / 2 + 1, t.h, 24]} />
              <meshStandardMaterial color="#0b1030" roughness={0.25} metalness={0.85} emissive="#101a4a" emissiveIntensity={0.4} />
            </mesh>
            <mesh position={[0, t.h + 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[t.w / 2, 0.25, 6, 32]} />
              <meshBasicMaterial color={t.neon || '#22d3ee'} toneMapped={false} fog={false} />
            </mesh>
            <mesh position={[t.w / 2 + 0.05, t.h / 2, 0]}>
              <boxGeometry args={[0.3, t.h, 0.3]} />
              <meshBasicMaterial color={t.neon || '#22d3ee'} toneMapped={false} fog={false} />
            </mesh>
          </group>
        ))}
      <points geometry={data.windows}>
        <pointsMaterial size={1.1} vertexColors sizeAttenuation transparent opacity={0.95} toneMapped={false} fog={false} />
      </points>
    </group>
  );
}

function Bridge() {
  const geo = useMemo(() => {
    const centre = new THREE.Vector2(Math.cos(GLOW_ANGLE), Math.sin(GLOW_ANGLE)).multiplyScalar(150);
    const along = new THREE.Vector2(-Math.sin(GLOW_ANGLE), Math.cos(GLOW_ANGLE));
    const start = centre.clone().addScaledVector(along, -170);
    const end = centre.clone().addScaledVector(along, 60);
    const length = start.distanceTo(end);
    const spans = Math.floor(length / 14);
    const pts = [];
    for (let i = 0; i <= spans * 2; i += 1) {
      const x = -length / 2 + (i / (spans * 2)) * length;
      pts.push(x, 5.4, 1.6, x, 5.4, -1.6);
    }
    const lights = new THREE.BufferGeometry();
    lights.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return {
      length,
      spans,
      lights,
      angle: Math.atan2(end.y - start.y, end.x - start.x),
      mid: start.clone().add(end).multiplyScalar(0.5),
    };
  }, []);
  const { length, spans, lights, angle, mid } = geo;

  return (
    <group position={[mid.x, -0.6, mid.y]} rotation={[0, -angle, 0]}>
      <mesh position={[0, 4.6, 0]}>
        <boxGeometry args={[length, 0.8, 4]} />
        <meshStandardMaterial color="#0b0d1d" roughness={0.6} metalness={0.4} />
      </mesh>
      {Array.from({ length: spans }, (_, i) => {
        const x = -length / 2 + (i + 0.5) * (length / spans);
        return (
          <group key={i} position={[x, 0, 0]}>
            <mesh position={[0, 2.1, 0]}>
              <boxGeometry args={[1.2, 4.2, 3]} />
              <meshStandardMaterial color="#0a0c19" roughness={0.7} />
            </mesh>
          </group>
        );
      })}
      <points geometry={lights}>
        <pointsMaterial color="#ffc27a" size={0.9} sizeAttenuation toneMapped={false} fog={false} />
      </points>
    </group>
  );
}

function ShoreTown() {
  const data = useMemo(() => {
    const rand = seeded(88);
    const list = [];
    for (let i = 0; i < 140; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = 72 + rand() * 70;
      const w = 6 + rand() * 8;
      const d = 6 + rand() * 8;
      const h = 5 + Math.pow(rand(), 1.8) * 26;
      const trim = NEON[Math.floor(rand() * NEON.length)];
      if (!isOceanSide(a)) list.push({ a, r, w, d, h, trim });
    }
    const windowPos = [];
    const windowCol = [];
    const c1 = new THREE.Color('#ffc98a');
    const c2 = new THREE.Color('#c4b5fd');
    list.forEach((b) => {
      const nx = Math.cos(b.a);
      const nz = Math.sin(b.a);
      const x = nx * b.r;
      const z = nz * b.r;
      for (let row = 1; row < b.h / 2.4; row += 1) {
        for (let col = -2; col <= 2; col += 1) {
          if (rand() < 0.5) continue;
          const off = col * (b.w / 5.5);
          windowPos.push(x - nx * (b.d / 2 + 0.05) - nz * off, row * 2.4, z - nz * (b.d / 2 + 0.05) + nx * off);
          const c = rand() < 0.7 ? c1 : c2;
          windowCol.push(c.r, c.g, c.b);
        }
      }
    });
    const windows = new THREE.BufferGeometry();
    windows.setAttribute('position', new THREE.Float32BufferAttribute(windowPos, 3));
    windows.setAttribute('color', new THREE.Float32BufferAttribute(windowCol, 3));
    return { list, windows };
  }, []);

  const blocks = useRef();
  const trims = useRef();
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    data.list.forEach((b, i) => {
      const x = Math.cos(b.a) * b.r;
      const z = Math.sin(b.a) * b.r;
      dummy.position.set(x, b.h / 2 - 0.5, z);
      dummy.rotation.set(0, -b.a, 0);
      dummy.scale.set(b.d, b.h, b.w);
      dummy.updateMatrix();
      blocks.current.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, b.h - 0.3, z);
      dummy.scale.set(b.d + 0.3, 0.35, b.w + 0.3);
      dummy.updateMatrix();
      trims.current.setMatrixAt(i, dummy.matrix);
      trims.current.setColorAt(i, color.set(b.trim));
    });
    blocks.current.instanceMatrix.needsUpdate = true;
    trims.current.instanceMatrix.needsUpdate = true;
    if (trims.current.instanceColor) trims.current.instanceColor.needsUpdate = true;
  }, [data]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.7, 0]}>
        <circleGeometry args={[700, 64]} />
        <meshStandardMaterial color="#05060d" roughness={0.9} />
      </mesh>
      <instancedMesh ref={blocks} args={[undefined, undefined, data.list.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1b1838" roughness={0.6} metalness={0.2} emissive="#1a1340" emissiveIntensity={0.3} />
      </instancedMesh>
      <instancedMesh ref={trims} args={[undefined, undefined, data.list.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <points geometry={data.windows}>
        <pointsMaterial size={0.8} vertexColors sizeAttenuation transparent opacity={0.9} toneMapped={false} />
      </points>
    </group>
  );
}

/* ---------- atmosphere ---------- */

function Mist() {
  const texture = useMemo(() => radialTexture([[0, 'rgba(160,170,255,0.5)'], [1, 'rgba(160,170,255,0)']]), []);
  const items = useMemo(() => {
    const rand = seeded(3);
    return Array.from({ length: 14 }, () => {
      const a = GLOW_ANGLE + (rand() - 0.5) * 3;
      const r = 80 + rand() * 120;
      return { pos: [Math.cos(a) * r, 3 + rand() * 6, Math.sin(a) * r], s: 60 + rand() * 60 };
    });
  }, []);
  return (
    <group>
      {items.map((m, i) => (
        <sprite key={i} position={m.pos} scale={[m.s, m.s * 0.18, 1]}>
          <spriteMaterial map={texture} transparent opacity={0.22} depthWrite={false} fog={false} color="#8b8cff" />
        </sprite>
      ))}
    </group>
  );
}

function ShootingStars() {
  const ref = useRef();
  const state = useRef({ t: 0, next: 3, start: new THREE.Vector3(), dir: new THREE.Vector3() });
  useFrame((_, delta) => {
    const s = state.current;
    const mesh = ref.current;
    s.t += delta;
    if (s.t > s.next) {
      s.t = 0;
      s.next = 5 + Math.random() * 7;
      const a = Math.random() * Math.PI * 2;
      s.start.set(Math.cos(a) * 200, 130 + Math.random() * 60, Math.sin(a) * 200);
      s.dir.set(-Math.cos(a) + (Math.random() - 0.5), -0.3, -Math.sin(a) + (Math.random() - 0.5)).normalize();
    }
    const k = s.t / 1.2;
    mesh.visible = k < 1;
    if (k < 1) {
      mesh.position.copy(s.start).addScaledVector(s.dir, k * 160);
      mesh.material.opacity = Math.sin(k * Math.PI);
      mesh.lookAt(mesh.position.clone().add(s.dir));
    }
  });
  return (
    <mesh ref={ref} visible={false}>
      <boxGeometry args={[0.4, 0.4, 26]} />
      <meshBasicMaterial color="#e0e7ff" transparent fog={false} toneMapped={false} />
    </mesh>
  );
}

function GridFloor() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color('#6d28d9') },
          uColorB: { value: new THREE.Color('#22d3ee') },
        },
        vertexShader: /* glsl */ `
          varying vec2 vPos;
          void main() {
            vPos = (modelMatrix * vec4(position, 1.0)).xz;
            gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uColorA, uColorB;
          varying vec2 vPos;
          float line(vec2 p, float size) {
            vec2 g = abs(fract(p / size - 0.5) - 0.5) / fwidth(p / size);
            return 1.0 - min(min(g.x, g.y), 1.0);
          }
          void main() {
            float d = length(vPos);
            float fade = 1.0 - smoothstep(14.0, 42.0, d);
            float pulse = 0.5 + 0.5 * sin(d * 0.35 - uTime * 1.6);
            float a = (line(vPos, 2.0) * 0.12 + line(vPos, 10.0) * 0.45) * fade * (0.4 + pulse * 0.4);
            vec3 col = mix(uColorA, uColorB, pulse * 0.6);
            gl_FragColor = vec4(col * a, a);
          }
        `,
      }),
    [],
  );
  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={material}>
      <circleGeometry args={[PLAZA_RADIUS, 96]} />
    </mesh>
  );
}

export default function CinematicEnvironment({ reflections = true }) {
  return (
    <group>
      <SkyDome />
      <Ocean />
      <ShoreTown />
      <Skyline />
      <Bridge />
      <Mist />
      <ShootingStars />
      <WetGround reflections={reflections} />
      <GridFloor />
      <Rocks />
      <StreetLamps />
      <Palms />
    </group>
  );
}
