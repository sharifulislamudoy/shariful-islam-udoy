import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/* Anime-style hero: cel-shaded tech suit, big expressive eyes, spiky hair, glowing headphones and a scarf. Faces +Z. */

const SKIN = '#f2c7ae';
const SUIT = '#cfd6ea';
const SUIT_DARK = '#1e1b4b';
const HAIR = '#1b1f4a';
const HAIR_TIP = '#3b4cca';
const ACCENT = '#22d3ee';
const SCARF = '#f43f5e';
const IRIS = '#0ea5e9';

function useToonGradient() {
  return useMemo(() => {
    // Three hard light bands give the flat anime "cel" look.
    const data = new Uint8Array([90, 90, 90, 255, 180, 180, 180, 255, 255, 255, 255, 255]);
    const texture = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
    texture.minFilter = THREE.NearestFilter;
    texture.magFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    return texture;
  }, []);
}

function Toon({ color, gradient, ...rest }) {
  return <meshToonMaterial color={color} gradientMap={gradient} {...rest} />;
}

function Limb({ length, radius, color, gradient }) {
  return (
    <mesh position={[0, -length / 2, 0]} castShadow>
      <capsuleGeometry args={[radius, length - radius * 2, 6, 12]} />
      <Toon color={color} gradient={gradient} />
    </mesh>
  );
}

function Eye({ side, gradient }) {
  // side: -1 left, 1 right. Built from flat layers sitting just in front of the face.
  return (
    <group position={[side * 0.15, -0.02, 0.385]} rotation={[0, side * 0.28, 0]}>
      {/* white */}
      <mesh scale={[0.115, 0.15, 1]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      {/* iris */}
      <mesh position={[side * -0.008, -0.012, 0.002]} scale={[0.088, 0.122, 1]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color={IRIS} />
      </mesh>
      <mesh position={[side * -0.008, -0.04, 0.003]} scale={[0.076, 0.062, 1]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} />
      </mesh>
      {/* pupil */}
      <mesh position={[side * -0.008, -0.005, 0.004]} scale={[0.035, 0.055, 1]}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial color="#0b1026" />
      </mesh>
      {/* sparkles */}
      <mesh position={[side * 0.02 + 0.02, 0.035, 0.005]} scale={[0.026, 0.03, 1]}>
        <circleGeometry args={[1, 16]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <mesh position={[side * -0.03, -0.05, 0.005]} scale={[0.012, 0.012, 1]}>
        <circleGeometry args={[1, 12]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      {/* upper lash line */}
      <mesh position={[0, 0.02, 0.006]} rotation={[0, 0, side * -0.12]}>
        <torusGeometry args={[0.127, 0.018, 6, 24, Math.PI * 0.95]} />
        <Toon color="#0b1026" gradient={gradient} />
      </mesh>
      {/* brow */}
      <mesh position={[side * 0.01, 0.19, 0.0]} rotation={[0, 0, side * -0.15]}>
        <boxGeometry args={[0.12, 0.022, 0.01]} />
        <meshBasicMaterial color={HAIR} />
      </mesh>
    </group>
  );
}

function Hair({ gradient }) {
  const spikes = useMemo(() => {
    const list = [];
    // Bangs falling over the forehead.
    [-0.26, -0.13, 0, 0.13, 0.26].forEach((x, i) => {
      list.push({
        pos: [x, 0.3 - Math.abs(x) * 0.2, 0.3],
        rot: [-2.6 + Math.abs(x) * 0.6, 0, x * -1.6 + (i % 2 ? 0.15 : -0.1)],
        size: [0.1, 0.28 - Math.abs(x) * 0.2],
      });
    });
    // Spiky crown and back.
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2 + 0.3;
      list.push({
        pos: [Math.sin(a) * 0.26, 0.3, Math.cos(a) * 0.26 - 0.05],
        rot: [Math.cos(a) * -1.0 - 0.35, 0, Math.sin(a) * 1.0],
        size: [0.13, 0.5],
      });
    }
    for (let i = 0; i < 6; i += 1) {
      const a = Math.PI * 0.6 + (i / 5) * Math.PI * 0.8;
      list.push({
        pos: [Math.sin(a) * 0.36, -0.02, Math.cos(a) * 0.32],
        rot: [Math.cos(a) * -1.9, 0, Math.sin(a) * 1.9],
        size: [0.12, 0.45],
      });
    }
    // Side locks framing the face.
    [-1, 1].forEach((s) => {
      list.push({ pos: [s * 0.38, -0.05, 0.16], rot: [-0.2, 0, s * -2.95], size: [0.08, 0.42] });
    });
    // Signature ahoge strand on top.
    list.push({ pos: [0.04, 0.5, 0.05], rot: [0.6, 0, -0.5], size: [0.05, 0.32], tip: true });
    return list;
  }, []);

  return (
    <group>
      <mesh position={[0, 0.06, -0.03]} scale={[1.08, 1.02, 1.08]} castShadow>
        <sphereGeometry args={[0.44, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
        <Toon color={HAIR} gradient={gradient} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.02, -0.08]} scale={[1.05, 1.05, 1.02]}>
        <sphereGeometry args={[0.44, 24, 16, Math.PI * 0.62, Math.PI * 0.76]} />
        <Toon color={HAIR} gradient={gradient} side={THREE.DoubleSide} />
      </mesh>
      {spikes.map((s, i) => (
        <mesh key={i} position={s.pos} rotation={s.rot} castShadow>
          <coneGeometry args={[s.size[0], s.size[1], 5]} />
          <Toon color={s.tip ? HAIR_TIP : HAIR} gradient={gradient} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * `motion` is a ref with { speed (0..1+), airborne (bool) } updated by the player controller.
 */
export default function Robot({ motion }) {
  const gradient = useToonGradient();
  const root = useRef();
  const torso = useRef();
  const head = useRef();
  const leftArm = useRef();
  const rightArm = useRef();
  const leftForearm = useRef();
  const rightForearm = useRef();
  const leftLeg = useRef();
  const rightLeg = useRef();
  const leftShin = useRef();
  const rightShin = useRef();
  const scarfTail = useRef();
  const thrusters = useRef();
  const eyes = useRef();
  const phones = useRef();
  const phase = useRef(0);
  const blink = useRef({ next: 2, t: 0 });

  useFrame((state, delta) => {
    const { speed, airborne } = motion.current;
    const t = state.clock.elapsedTime;
    const walk = Math.min(speed, 1.6);
    if (walk > 0.05) phase.current += delta * (4 + walk * 7);

    const swing = Math.sin(phase.current) * 0.75 * Math.min(walk, 1.2);
    const lerp = 1 - Math.exp(-delta * 12);
    const L = THREE.MathUtils.lerp;

    leftLeg.current.rotation.x = L(leftLeg.current.rotation.x, airborne ? -0.6 : swing, lerp);
    rightLeg.current.rotation.x = L(rightLeg.current.rotation.x, airborne ? 0.3 : -swing, lerp);
    leftShin.current.rotation.x = L(leftShin.current.rotation.x, airborne ? 0.9 : Math.max(0, -swing) * 0.9, lerp);
    rightShin.current.rotation.x = L(rightShin.current.rotation.x, airborne ? 0.5 : Math.max(0, swing) * 0.9, lerp);

    const armIdle = Math.sin(t * 1.6) * 0.05;
    leftArm.current.rotation.x = L(leftArm.current.rotation.x, airborne ? -2.4 : -swing * 0.9 + armIdle, lerp);
    rightArm.current.rotation.x = L(rightArm.current.rotation.x, airborne ? -2.4 : swing * 0.9 - armIdle, lerp);
    leftArm.current.rotation.z = L(leftArm.current.rotation.z, airborne ? -0.5 : -0.1, lerp);
    rightArm.current.rotation.z = L(rightArm.current.rotation.z, airborne ? 0.5 : 0.1, lerp);
    leftForearm.current.rotation.x = -0.35 - Math.max(0, swing) * 0.4;
    rightForearm.current.rotation.x = -0.35 - Math.max(0, -swing) * 0.4;

    const bob = walk > 0.05 ? Math.abs(Math.sin(phase.current)) * 0.09 * Math.min(walk, 1) : Math.sin(t * 2) * 0.02;
    root.current.position.y = bob;
    torso.current.rotation.x = L(torso.current.rotation.x, walk * 0.12, lerp);
    head.current.rotation.y = Math.sin(t * 0.7) * (walk > 0.1 ? 0.05 : 0.3);
    head.current.rotation.x = Math.sin(t * 1.1) * 0.04 - walk * 0.06;

    // Scarf streams back when moving.
    const flow = Math.min(walk, 1.4);
    scarfTail.current.rotation.x = L(scarfTail.current.rotation.x, 0.15 + flow * 0.9 + (airborne ? 0.8 : 0), 1 - Math.exp(-delta * 5));
    scarfTail.current.rotation.z = Math.sin(t * 6) * 0.08 * (0.3 + flow);

    phones.current.material.emissiveIntensity = 1.6 + Math.sin(t * 3) * 0.6;

    // Blink.
    const b = blink.current;
    b.t += delta;
    let eyeScale = 1;
    if (b.t > b.next) {
      const k = (b.t - b.next) / 0.16;
      eyeScale = k < 1 ? Math.abs(1 - 2 * k) : 1;
      if (k >= 1) {
        b.t = 0;
        b.next = 2 + Math.random() * 3;
      }
    }
    eyes.current.scale.y = Math.max(0.08, eyeScale);

    const glow = airborne ? 1 : Math.max(0, walk - 1) * 0.8;
    thrusters.current.children.forEach((flame) => {
      const s = L(flame.scale.y, glow * (0.8 + Math.random() * 0.4), lerp);
      flame.scale.set(1, Math.max(0.001, s), 1);
      flame.visible = s > 0.02;
    });
  });

  return (
    <group ref={root}>
      <group position={[0, 1.1, 0]}>
        {/* Legs */}
        {[
          [-0.22, leftLeg, leftShin],
          [0.22, rightLeg, rightShin],
        ].map(([x, legRef, shinRef]) => (
          <group key={x} ref={legRef} position={[x, 0, 0]}>
            <Limb length={0.55} radius={0.13} color={SUIT_DARK} gradient={gradient} />
            <group ref={shinRef} position={[0, -0.52, 0]}>
              <Limb length={0.5} radius={0.12} color={SUIT} gradient={gradient} />
              <mesh position={[0, -0.52, 0.07]} castShadow>
                <boxGeometry args={[0.26, 0.15, 0.42]} />
                <Toon color={SUIT_DARK} gradient={gradient} />
              </mesh>
              <mesh position={[0, -0.44, 0.29]}>
                <boxGeometry args={[0.2, 0.03, 0.02]} />
                <meshBasicMaterial color={ACCENT} toneMapped={false} />
              </mesh>
            </group>
          </group>
        ))}

        <group ref={thrusters}>
          {[-0.22, 0.22].map((x) => (
            <mesh key={x} position={[x, -1.12, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.1, 0.6, 12, 1, true]} />
              <meshBasicMaterial color={ACCENT} transparent opacity={0.8} toneMapped={false} />
            </mesh>
          ))}
        </group>

        {/* Torso */}
        <group ref={torso}>
          <mesh position={[0, 0.12, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.34, 0.26, 20]} />
            <Toon color={SUIT_DARK} gradient={gradient} />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow>
            <capsuleGeometry args={[0.36, 0.42, 8, 20]} />
            <Toon color={SUIT} gradient={gradient} />
          </mesh>
          {/* Jacket front panel and glowing stripe */}
          <mesh position={[0, 0.62, 0.3]} castShadow>
            <boxGeometry args={[0.46, 0.62, 0.12]} />
            <Toon color={SUIT_DARK} gradient={gradient} />
          </mesh>
          <mesh position={[0, 0.66, 0.365]}>
            <planeGeometry args={[0.05, 0.5]} />
            <meshBasicMaterial color={ACCENT} toneMapped={false} />
          </mesh>
          <mesh position={[0.13, 0.78, 0.365]}>
            <circleGeometry args={[0.05, 6]} />
            <meshBasicMaterial color={ACCENT} toneMapped={false} />
          </mesh>
          {/* Backpack */}
          <mesh position={[0, 0.66, -0.36]} castShadow>
            <boxGeometry args={[0.5, 0.56, 0.2]} />
            <Toon color={SUIT_DARK} gradient={gradient} />
          </mesh>

          {/* Scarf */}
          <mesh position={[0, 1.08, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.2, 0.09, 10, 24]} />
            <Toon color={SCARF} gradient={gradient} />
          </mesh>
          <group ref={scarfTail} position={[0.1, 1.06, -0.22]}>
            <mesh position={[0, -0.35, 0]} castShadow>
              <boxGeometry args={[0.16, 0.7, 0.04]} />
              <Toon color={SCARF} gradient={gradient} side={THREE.DoubleSide} />
            </mesh>
          </group>

          {/* Arms */}
          {[
            [-0.5, leftArm, leftForearm],
            [0.5, rightArm, rightForearm],
          ].map(([x, armRef, foreRef]) => (
            <group key={x} ref={armRef} position={[x, 0.92, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.15, 16, 16]} />
                <Toon color={SUIT_DARK} gradient={gradient} />
              </mesh>
              <Limb length={0.44} radius={0.1} color={SUIT} gradient={gradient} />
              <group ref={foreRef} position={[0, -0.43, 0]}>
                <Limb length={0.4} radius={0.095} color={SUIT_DARK} gradient={gradient} />
                <mesh position={[0, -0.45, 0]} castShadow>
                  <sphereGeometry args={[0.1, 16, 16]} />
                  <Toon color={SKIN} gradient={gradient} />
                </mesh>
              </group>
            </group>
          ))}

          {/* Neck */}
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.09, 0.1, 0.2, 12]} />
            <Toon color={SKIN} gradient={gradient} />
          </mesh>

          {/* Anime head */}
          <group ref={head} position={[0, 1.6, 0.02]}>
            <mesh scale={[1, 1.04, 0.96]} castShadow>
              <sphereGeometry args={[0.4, 40, 32]} />
              <Toon color={SKIN} gradient={gradient} />
            </mesh>
            {/* Soft pointed chin */}
            <mesh position={[0, -0.25, 0.14]} rotation={[0.5, 0, 0]} scale={[1, 1, 0.7]}>
              <sphereGeometry args={[0.2, 24, 16]} />
              <Toon color={SKIN} gradient={gradient} />
            </mesh>
            <group ref={eyes}>
              <Eye side={-1} gradient={gradient} />
              <Eye side={1} gradient={gradient} />
            </group>
            {/* Blush */}
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.22, -0.16, 0.33]} rotation={[0, s * 0.55, 0]} scale={[0.07, 0.035, 1]}>
                <circleGeometry args={[1, 20]} />
                <meshBasicMaterial color="#fb7185" transparent opacity={0.45} depthWrite={false} />
              </mesh>
            ))}
            {/* Nose hint and smile */}
            <mesh position={[0, -0.1, 0.4]}>
              <circleGeometry args={[0.012, 8]} />
              <meshBasicMaterial color="#e3a48d" />
            </mesh>
            <mesh position={[0, -0.2, 0.375]} rotation={[0.25, 0, Math.PI]}>
              <torusGeometry args={[0.045, 0.011, 6, 16, Math.PI]} />
              <meshBasicMaterial color="#9f1239" />
            </mesh>
            {/* Ears */}
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.39, -0.04, 0]} scale={[0.5, 1, 0.8]}>
                <sphereGeometry args={[0.08, 12, 12]} />
                <Toon color={SKIN} gradient={gradient} />
              </mesh>
            ))}
            <Hair gradient={gradient} />
            {/* Glowing headphones */}
            <mesh position={[0, 0.04, -0.02]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.47, 0.035, 8, 40, Math.PI]} />
              <Toon color={SUIT_DARK} gradient={gradient} />
            </mesh>
            {[-1, 1].map((s) => (
              <group key={s} position={[s * 0.45, -0.02, -0.02]} rotation={[0, 0, Math.PI / 2]}>
                <mesh>
                  <cylinderGeometry args={[0.13, 0.13, 0.1, 24]} />
                  <Toon color={SUIT_DARK} gradient={gradient} />
                </mesh>
                <mesh position={[0, s * 0.055, 0]} ref={s === 1 ? phones : undefined}>
                  <cylinderGeometry args={[0.08, 0.08, 0.02, 24]} />
                  <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={2} toneMapped={false} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}
