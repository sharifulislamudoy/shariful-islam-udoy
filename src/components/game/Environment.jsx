import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { MOON_DIR } from './gameData';

/* ---------- sky dome ---------- */

function SkyDome() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTime: { value: 0 },
          uMoonDir: { value: MOON_DIR },
          uZenith: { value: new THREE.Color('#03020b') },
          uMid: { value: new THREE.Color('#2a1554') },
          uHorizon: { value: new THREE.Color('#8a3a78') },
          uGlow: { value: new THREE.Color('#ff7a59') },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            vec4 p = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * p;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uMoonDir, uZenith, uMid, uHorizon, uGlow;
          varying vec3 vDir;

          float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }

          void main() {
            vec3 d = normalize(vDir);
            float h = clamp(d.y, -0.2, 1.0);
            vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.25, h));
            col = mix(col, uZenith, smoothstep(0.2, 0.85, h));

            // Warm glow around the moon, strongest near the horizon.
            float m = max(dot(d, uMoonDir), 0.0);
            float horizonBand = 1.0 - smoothstep(0.0, 0.45, abs(h - 0.1));
            col += uGlow * pow(m, 5.0) * 0.75 * (0.4 + horizonBand);
            col += uGlow * 0.35 * (1.0 - smoothstep(0.0, 0.18, h)) * (0.35 + 0.65 * pow(m, 1.5));
            col += vec3(1.0, 0.85, 0.9) * pow(m, 60.0) * 0.6;

            // Subtle aurora ribbons.
            float aur = sin(d.x * 6.0 + uTime * 0.15) * 0.5 + 0.5;
            aur *= smoothstep(0.25, 0.5, h) * (1.0 - smoothstep(0.5, 0.8, h));
            aur *= 0.5 + 0.5 * sin(d.z * 9.0 - uTime * 0.2 + d.x * 3.0);
            col += vec3(0.1, 0.8, 0.75) * aur * 0.12;

            // Twinkling stars in the upper sky.
            vec3 cell = floor(d * 260.0);
            float s = hash(cell);
            float star = step(0.9965, s) * smoothstep(0.05, 0.35, h);
            star *= 0.6 + 0.4 * sin(uTime * (1.5 + s * 4.0) + s * 50.0);
            col += vec3(star);

            // Darken below the horizon line.
            col *= mix(0.35, 1.0, smoothstep(-0.12, 0.02, d.y));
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
      <sphereGeometry args={[320, 48, 24]} />
    </mesh>
  );
}

/* ---------- moon ---------- */

function makeGlowTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, inner);
  g.addColorStop(0.25, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeMoonTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(200, 190, 20, 256, 256, 256);
  g.addColorStop(0, '#fff7ef');
  g.addColorStop(0.6, '#ffd6c4');
  g.addColorStop(1, '#f19b9b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(256, 256, 250, 0, Math.PI * 2);
  ctx.fill();
  // Craters.
  for (let i = 0; i < 26; i += 1) {
    const r = 8 + Math.random() * 40;
    const a = Math.random() * Math.PI * 2;
    const dist = Math.random() * (230 - r);
    ctx.fillStyle = `rgba(190, 110, 120, ${0.12 + Math.random() * 0.15})`;
    ctx.beginPath();
    ctx.arc(256 + Math.cos(a) * dist, 256 + Math.sin(a) * dist, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Moon() {
  const { glow, disc } = useMemo(
    () => ({
      glow: makeGlowTexture('rgba(255,190,170,0.9)', 'rgba(255,90,120,0.25)'),
      disc: makeMoonTexture(),
    }),
    [],
  );
  const group = useRef();
  useFrame(({ camera }) => {
    group.current.position.copy(camera.position).addScaledVector(MOON_DIR, 260);
  });
  return (
    <group ref={group}>
      <sprite scale={[230, 230, 1]} renderOrder={0}>
        <spriteMaterial map={glow} transparent depthWrite={false} fog={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      <sprite scale={[58, 58, 1]} renderOrder={1}>
        <spriteMaterial map={disc} transparent depthWrite={false} fog={false} color="#ffffff" toneMapped={false} />
      </sprite>
    </group>
  );
}

/* ---------- mountains and city ---------- */

function mountainGeometry(radius, baseHeight, variance, seed) {
  const segments = 220;
  const positions = [];
  const indices = [];
  let s = seed;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const offsets = Array.from({ length: 6 }, () => rand() * Math.PI * 2);
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    const ridge =
      Math.sin(a * 3 + offsets[0]) * 0.5 +
      Math.sin(a * 7 + offsets[1]) * 0.3 +
      Math.abs(Math.sin(a * 13 + offsets[2])) * 0.35 +
      Math.sin(a * 29 + offsets[3]) * 0.12 +
      (rand() - 0.5) * 0.12;
    const h = Math.max(4, baseHeight + ridge * variance);
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    positions.push(x, -2, z, x, h, z);
    if (i < segments) {
      const k = i * 2;
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  return g;
}

function Mountains() {
  const layers = useMemo(
    () => [
      { g: mountainGeometry(240, 30, 26, 7), color: '#3a1f5c' },
      { g: mountainGeometry(200, 16, 14, 21), color: '#24143f' },
      { g: mountainGeometry(170, 8, 7, 42), color: '#140b26' },
    ],
    [],
  );
  return (
    <group>
      {layers.map((l, i) => (
        <mesh key={i} geometry={l.g}>
          <meshBasicMaterial color={l.color} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function City() {
  const count = 260;
  const { matrices, windows } = useMemo(() => {
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const dummy = new THREE.Object3D();
    const list = [];
    const windowPositions = [];
    const windowColors = [];
    const palette = [new THREE.Color('#ffb86b'), new THREE.Color('#67e8f9'), new THREE.Color('#f0abfc')];
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + rand() * 0.02;
      const r = 120 + rand() * 35;
      const w = 2.5 + rand() * 4.5;
      // Keep a clear gap under the moon so it frames the opening shot.
      const towardsMoon = Math.cos(a) * MOON_DIR.x + Math.sin(a) * MOON_DIR.z;
      const gap = towardsMoon > 0.9 ? 0.15 : 1;
      const h = (4 + Math.pow(rand(), 2.4) * 24) * gap;
      dummy.position.set(Math.cos(a) * r, h / 2 - 1, Math.sin(a) * r);
      dummy.rotation.set(0, -a, 0);
      dummy.scale.set(w, h, w);
      dummy.updateMatrix();
      list.push(dummy.matrix.clone());
      const nx = Math.cos(a);
      const nz = Math.sin(a);
      for (let j = 0; j < Math.floor(h / 3); j += 1) {
        if (rand() < 0.45) continue;
        const wy = 2 + j * 3 + rand();
        const off = (rand() - 0.5) * w * 0.8;
        windowPositions.push(nx * (r - w / 2 - 0.1) - nz * off, wy, nz * (r - w / 2 - 0.1) + nx * off);
        const pick = rand();
        const c = palette[pick < 0.7 ? 0 : pick < 0.85 ? 1 : 2];
        windowColors.push(c.r, c.g, c.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(windowPositions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(windowColors, 3));
    return { matrices: list, windows: g };
  }, []);

  const buildings = useRef();
  useEffect(() => {
    matrices.forEach((m, i) => buildings.current.setMatrixAt(i, m));
    buildings.current.instanceMatrix.needsUpdate = true;
  }, [matrices]);

  return (
    <group>
      <instancedMesh ref={buildings} args={[undefined, undefined, count]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#0c0818" roughness={0.9} metalness={0.2} />
      </instancedMesh>
      <points geometry={windows}>
        <pointsMaterial size={0.9} vertexColors transparent opacity={0.9} sizeAttenuation toneMapped={false} />
      </points>
    </group>
  );
}

/* ---------- clouds and shooting stars ---------- */

function makeCloudTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 40; i += 1) {
    const x = 60 + Math.random() * 392;
    const y = 90 + Math.random() * 80;
    const r = 30 + Math.random() * 70;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Clouds() {
  const texture = useMemo(() => makeCloudTexture(), []);
  const clouds = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2 + Math.random() * 0.4;
        const r = 120 + Math.random() * 60;
        return {
          pos: [Math.cos(a) * r, 30 + Math.random() * 35, Math.sin(a) * r],
          scale: 70 + Math.random() * 60,
          color: i % 3 === 0 ? '#ff9eb0' : i % 3 === 1 ? '#a78bfa' : '#f0abfc',
        };
      }),
    [],
  );
  const group = useRef();
  useFrame((_, delta) => {
    group.current.rotation.y += delta * 0.006;
  });
  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <sprite key={i} position={c.pos} scale={[c.scale, c.scale * 0.45, 1]}>
          <spriteMaterial map={texture} color={c.color} transparent opacity={0.55} depthWrite={false} fog={false} />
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
    s.t += delta;
    const mesh = ref.current;
    if (s.t > s.next) {
      s.t = 0;
      s.next = 4 + Math.random() * 6;
      const a = Math.random() * Math.PI * 2;
      s.start.set(Math.cos(a) * 150, 90 + Math.random() * 50, Math.sin(a) * 150);
      s.dir.set(-Math.cos(a) + (Math.random() - 0.5), -0.35, -Math.sin(a) + (Math.random() - 0.5)).normalize();
      mesh.lookAt(mesh.position.clone().add(s.dir));
    }
    const k = s.t / 1.1;
    mesh.visible = k < 1;
    if (k < 1) {
      mesh.position.copy(s.start).addScaledVector(s.dir, k * 140);
      mesh.material.opacity = Math.sin(k * Math.PI);
      mesh.lookAt(mesh.position.clone().add(s.dir));
    }
  });
  return (
    <mesh ref={ref} visible={false}>
      <boxGeometry args={[0.35, 0.35, 22]} />
      <meshBasicMaterial color="#fff1f2" transparent fog={false} toneMapped={false} />
    </mesh>
  );
}

/* ---------- neon floor grid ---------- */

function GridFloor({ radius }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color('#7c3aed') },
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
            float fade = 1.0 - smoothstep(20.0, 75.0, d);
            float minor = line(vPos, 2.0) * 0.25;
            float major = line(vPos, 10.0) * 0.8;
            float pulse = 0.5 + 0.5 * sin(d * 0.35 - uTime * 1.6);
            vec3 col = mix(uColorA, uColorB, pulse * 0.6);
            float a = (minor + major) * fade * (0.45 + pulse * 0.35);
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
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} material={material}>
      <circleGeometry args={[radius, 96]} />
    </mesh>
  );
}

export default function CinematicEnvironment({ worldRadius }) {
  return (
    <group>
      <SkyDome />
      <Moon />
      <Clouds />
      <Mountains />
      <City />
      <ShootingStars />
      <GridFloor radius={worldRadius + 30} />
    </group>
  );
}
