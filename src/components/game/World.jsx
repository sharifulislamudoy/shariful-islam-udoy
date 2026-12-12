import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ZONES, ZONE_RADIUS, WORLD_RADIUS } from './gameData';
import CinematicEnvironment from './Environment';

/* ---------- helpers ---------- */

function useLabelTexture(lines, color) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 320;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = color;
    ctx.shadowBlur = 28;
    ctx.fillStyle = color;
    ctx.font = '700 64px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(lines[0], 512, 90);
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 112px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(lines[1], 512, 210);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, [lines, color]);
}

function Label({ lines, color, position, scale = 1 }) {
  const texture = useLabelTexture(lines, color);
  return (
    <sprite position={position} scale={[6.4 * scale, 2 * scale, 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  );
}

function Spin({ children, speed = 0.4, bob = 0.3, offset = 0, ...props }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + offset;
    ref.current.rotation.y = t * speed;
    ref.current.position.y = Math.sin(t * 1.3) * bob;
  });
  return (
    <group {...props}>
      <group ref={ref}>{children}</group>
    </group>
  );
}

function Glow({ color, intensity = 1.6, ...rest }) {
  return (
    <meshStandardMaterial
      color={color}
      emissive={color}
      emissiveIntensity={intensity}
      metalness={0.3}
      roughness={0.3}
      toneMapped={false}
      {...rest}
    />
  );
}

function Metal({ color = '#1e293b', ...rest }) {
  return <meshStandardMaterial color={color} metalness={0.75} roughness={0.28} {...rest} />;
}

/* ---------- centerpieces, one per level ---------- */

function Hologram({ color }) {
  return (
    <Spin speed={0.5} position={[0, 3.2, 0]}>
      <mesh>
        <icosahedronGeometry args={[1.2, 1]} />
        <Glow color={color} wireframe intensity={2} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.7, 0]} />
        <Glow color="#ffffff" intensity={0.8} transparent opacity={0.85} />
      </mesh>
    </Spin>
  );
}

function Crystal({ color }) {
  return (
    <group position={[0, 3, 0]}>
      <Spin speed={0.6}>
        <mesh castShadow>
          <octahedronGeometry args={[1.3, 0]} />
          <Glow color={color} intensity={1.2} transparent opacity={0.9} />
        </mesh>
      </Spin>
      {[0, 1, 2].map((i) => (
        <Spin key={i} speed={-0.8} offset={i * 2} bob={0.5}>
          <mesh position={[Math.cos((i * Math.PI * 2) / 3) * 2.1, 0, Math.sin((i * Math.PI * 2) / 3) * 2.1]}>
            <octahedronGeometry args={[0.3, 0]} />
            <Glow color="#ffffff" intensity={1} />
          </mesh>
        </Spin>
      ))}
    </group>
  );
}

function Orbit({ color }) {
  const palette = ['#38bdf8', '#34d399', '#a78bfa', '#fb923c', '#2dd4bf', '#f472b6'];
  return (
    <group position={[0, 3, 0]}>
      <mesh>
        <sphereGeometry args={[0.8, 32, 32]} />
        <Glow color={color} intensity={1.4} />
      </mesh>
      <Spin speed={0.9} bob={0}>
        {palette.map((c, i) => {
          const a = (i / palette.length) * Math.PI * 2;
          return (
            <mesh key={c} position={[Math.cos(a) * 2.2, Math.sin(a * 2) * 0.4, Math.sin(a) * 2.2]} castShadow>
              <boxGeometry args={[0.5, 0.5, 0.5]} />
              <Glow color={c} intensity={1.3} />
            </mesh>
          );
        })}
      </Spin>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.2, 0.025, 8, 80]} />
        <Glow color={color} intensity={1} transparent opacity={0.5} />
      </mesh>
    </group>
  );
}

function Screens({ color }) {
  return (
    <Spin speed={0.25} bob={0.2} position={[0, 2.8, 0]}>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <group key={i} position={[Math.sin(a) * 1.6, i * 0.25, Math.cos(a) * 1.6]} rotation={[0, a, 0]}>
            <mesh castShadow>
              <boxGeometry args={[2, 1.25, 0.08]} />
              <Metal />
            </mesh>
            <mesh position={[0, 0, 0.05]}>
              <planeGeometry args={[1.8, 1.05]} />
              <Glow color={i === 1 ? '#38bdf8' : color} intensity={0.9} />
            </mesh>
            {[0.3, 0.05, -0.2].map((y, j) => (
              <mesh key={y} position={[-0.3 + j * 0.1, y, 0.06]}>
                <planeGeometry args={[1 - j * 0.2, 0.08]} />
                <meshBasicMaterial color="#0f172a" />
              </mesh>
            ))}
          </group>
        );
      })}
    </Spin>
  );
}

function Pillars({ color }) {
  return (
    <group position={[0, 0, 0]}>
      {[1.4, 2.4, 3.4].map((h, i) => (
        <group key={h} position={[(i - 1) * 1.4, 0, 0]}>
          <mesh position={[0, h / 2 + 0.3, 0]} castShadow>
            <boxGeometry args={[0.8, h, 0.8]} />
            <Metal color="#312e81" />
          </mesh>
          <Spin speed={1} bob={0.15} offset={i} position={[0, h + 0.9, 0]}>
            <mesh>
              <octahedronGeometry args={[0.32, 0]} />
              <Glow color={color} intensity={2} />
            </mesh>
          </Spin>
        </group>
      ))}
    </group>
  );
}

function Book({ color }) {
  return (
    <Spin speed={0.4} position={[0, 2.6, 0]}>
      <group rotation={[0.2, 0, 0]}>
        <mesh position={[-0.75, 0, 0]} rotation={[0, 0, 0.25]} castShadow>
          <boxGeometry args={[1.5, 0.12, 2]} />
          <Glow color={color} intensity={0.8} />
        </mesh>
        <mesh position={[0.75, 0, 0]} rotation={[0, 0, -0.25]} castShadow>
          <boxGeometry args={[1.5, 0.12, 2]} />
          <Glow color={color} intensity={0.8} />
        </mesh>
      </group>
      {/* Graduation cap */}
      <group position={[0, 1.3, 0]}>
        <mesh>
          <boxGeometry args={[1.4, 0.08, 1.4]} />
          <Metal color="#0f172a" />
        </mesh>
        <mesh position={[0, -0.25, 0]}>
          <cylinderGeometry args={[0.45, 0.5, 0.4, 20]} />
          <Metal color="#0f172a" />
        </mesh>
        <mesh position={[0.55, -0.25, 0.55]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <Glow color="#facc15" />
        </mesh>
      </group>
    </Spin>
  );
}

function Trophy({ color }) {
  return (
    <Spin speed={0.6} position={[0, 1.2, 0]}>
      <mesh position={[0, 0.1, 0]} castShadow>
        <boxGeometry args={[1.2, 0.3, 1.2]} />
        <Metal />
      </mesh>
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.2, 0.8, 16]} />
        <Glow color={color} intensity={0.9} metalness={0.9} />
      </mesh>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.85, 0.25, 1.3, 32, 1, true]} />
        <Glow color={color} intensity={0.9} metalness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.85, 1.7, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.3, 0.06, 8, 24, Math.PI]} />
          <Glow color={color} intensity={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 2.7, 0]}>
        <octahedronGeometry args={[0.25, 0]} />
        <Glow color="#ffffff" intensity={2} />
      </mesh>
    </Spin>
  );
}

function Tower({ color }) {
  const rings = useRef();
  useFrame(({ clock }) => {
    rings.current.children.forEach((ring, i) => {
      const k = (clock.elapsedTime * 0.6 + i / 3) % 1;
      ring.scale.setScalar(0.5 + k * 3);
      ring.material.opacity = 1 - k;
    });
  });
  return (
    <group>
      <mesh position={[0, 2, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.5, 4, 8]} />
        <Metal />
      </mesh>
      <mesh position={[0, 4.2, 0]}>
        <sphereGeometry args={[0.3, 20, 20]} />
        <Glow color={color} intensity={2.5} />
      </mesh>
      <group ref={rings} position={[0, 4.2, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.6, 0.03, 8, 48]} />
            <meshBasicMaterial color={color} transparent toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const CENTERPIECES = {
  hologram: Hologram,
  crystal: Crystal,
  orbit: Orbit,
  screens: Screens,
  pillars: Pillars,
  book: Book,
  trophy: Trophy,
  tower: Tower,
};

/* ---------- zone platform ---------- */

function Zone({ zone, active, visited }) {
  const ring = useRef();
  const beam = useRef();
  const light = useRef();
  const Centerpiece = CENTERPIECES[zone.shape];
  const lines = useMemo(() => [`LEVEL ${String(zone.level).padStart(2, '0')}`, zone.title.toUpperCase()], [zone]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    ring.current.rotation.z = t * (active ? 1.2 : 0.3);
    const targetOpacity = active ? 0.14 : 0.06;
    beam.current.material.opacity = THREE.MathUtils.lerp(beam.current.material.opacity, targetOpacity, 1 - Math.exp(-delta * 4));
    light.current.intensity = THREE.MathUtils.lerp(light.current.intensity, active ? 60 : 18, 1 - Math.exp(-delta * 4));
  });

  // Face the hub so labels and portals read well from the centre.
  const facing = Math.atan2(-zone.position[0], -zone.position[2]);

  return (
    <group position={zone.position}>
      {/* Platform */}
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <cylinderGeometry args={[ZONE_RADIUS, ZONE_RADIUS + 0.3, 0.2, 64]} />
        <meshStandardMaterial color="#120c24" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[ZONE_RADIUS - 0.25, ZONE_RADIUS, 96]} />
        <meshBasicMaterial color={zone.color} toneMapped={false} />
      </mesh>
      <mesh ref={ring} position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[ZONE_RADIUS - 1.2, ZONE_RADIUS - 0.9, 6, 1]} />
        <meshBasicMaterial color={zone.color} transparent opacity={0.6} toneMapped={false} />
      </mesh>
      {/* Visited check marker */}
      {visited && (
        <mesh position={[0, 0.23, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.6, 32]} />
          <meshBasicMaterial color={zone.color} transparent opacity={0.5} toneMapped={false} />
        </mesh>
      )}

      {/* Light beam */}
      <mesh ref={beam} position={[0, 7, 0]}>
        <cylinderGeometry args={[ZONE_RADIUS - 0.3, ZONE_RADIUS - 0.3, 14, 48, 1, true]} />
        <meshBasicMaterial
          color={zone.color}
          transparent
          opacity={0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <pointLight ref={light} position={[0, 4, 0]} color={zone.color} intensity={18} distance={16} decay={2} />

      <group rotation={[0, facing, 0]}>
        <Centerpiece color={zone.color} />
        {/* Portal arch behind the centerpiece */}
        <mesh position={[0, 0.2, -ZONE_RADIUS + 0.6]}>
          <torusGeometry args={[2.6, 0.12, 12, 64, Math.PI]} />
          <Glow color={zone.color} intensity={1.8} />
        </mesh>
        <Label lines={lines} color={zone.color} position={[0, 6.6, -1]} />
      </group>
    </group>
  );
}

/* ---------- environment ---------- */

function FloatingDust() {
  const ref = useRef();
  const geometry = useMemo(() => {
    const count = 400;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const r = Math.sqrt(Math.random()) * WORLD_RADIUS;
      const a = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = Math.random() * 10 + 0.5;
      positions[i * 3 + 2] = Math.sin(a) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);
  useFrame(({ clock }) => {
    ref.current.position.y = Math.sin(clock.elapsedTime * 0.3) * 0.6;
    ref.current.rotation.y = clock.elapsedTime * 0.01;
  });
  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial color="#fda4af" size={0.1} transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

function Path() {
  // A glowing loop that connects the levels in order, plus faint spokes from the hub.
  const { loop, spokes } = useMemo(() => {
    const points = ZONES.map((z) => new THREE.Vector3(z.position[0], 0.05, z.position[2]));
    const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');
    const loopGeometry = new THREE.TubeGeometry(curve, 400, 0.12, 6, true);
    const spokeGeometries = ZONES.map((z) => {
      const dir = new THREE.Vector3(z.position[0], 0, z.position[2]);
      const length = dir.length() - ZONE_RADIUS - 3;
      const g = new THREE.PlaneGeometry(1.6, length);
      g.rotateX(-Math.PI / 2);
      g.translate(0, 0.02, -(length / 2 + 3));
      g.rotateY(Math.atan2(-dir.x, -dir.z));
      return g;
    });
    return { loop: loopGeometry, spokes: spokeGeometries };
  }, []);
  return (
    <group>
      <mesh geometry={loop}>
        <meshBasicMaterial color="#22d3ee" toneMapped={false} transparent opacity={0.7} />
      </mesh>
      {spokes.map((g, i) => (
        <mesh key={i} geometry={g} receiveShadow>
          <meshStandardMaterial color="#140d28" emissive={ZONES[i].color} emissiveIntensity={0.06} metalness={0.4} roughness={0.6} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function Hub() {
  const ring = useRef();
  useFrame(({ clock }) => {
    ring.current.rotation.z = -clock.elapsedTime * 0.4;
  });
  return (
    <group>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[3, 3.2, 0.12, 64]} />
        <meshStandardMaterial color="#120c24" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh ref={ring} position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.6, 2.9, 64, 1, 0, Math.PI * 1.6]} />
        <meshBasicMaterial color="#22d3ee" toneMapped={false} />
      </mesh>
    </group>
  );
}

function Boundary() {
  return (
    <mesh position={[0, 1.5, 0]}>
      <cylinderGeometry args={[WORLD_RADIUS + 1, WORLD_RADIUS + 1, 3, 96, 1, true]} />
      <meshBasicMaterial
        color="#a855f7"
        transparent
        opacity={0.05}
        side={THREE.DoubleSide}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

export default function World({ activeZoneId, visited }) {
  return (
    <group>
      {/* Ground */}
      <CinematicEnvironment worldRadius={WORLD_RADIUS} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow name="ground">
        <circleGeometry args={[160, 96]} />
        <meshStandardMaterial color="#0a0618" metalness={0.55} roughness={0.55} />
      </mesh>

      <Hub />
      <Path />
      <Boundary />
      {ZONES.map((zone) => (
        <Zone key={zone.id} zone={zone} active={activeZoneId === zone.id} visited={visited.has(zone.id)} />
      ))}
      <FloatingDust />
    </group>
  );
}
