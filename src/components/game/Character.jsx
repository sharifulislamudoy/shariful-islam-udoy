import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/*
 * Stylised hero modelled on the portfolio artwork: messy black hair with a purple sheen,
 * stubble beard, open navy bomber jacket over a grey tee, black cargo joggers,
 * chunky dark sneakers with blue accents and a wristwatch. Faces +Z, ~2.35 units tall.
 */

const SKIN = '#9a6243';
const SKIN_SHADE = '#7d4a31';
const HAIR = '#121019';
const HAIR_SHEEN = '#3a2b6a';
const JACKET = '#1d2350';
const JACKET_DARK = '#121634';
const TEE = '#3b3b4d';
const PANTS = '#1b1a25';
const PANTS_DARK = '#121119';
const SHOE = '#1c1f30';
const SOLE = '#8e97ad';
const ACCENT = '#3b5bff';
const METAL = '#c0c6d4';

function Cloth({ color, roughness = 0.75, ...rest }) {
  return <meshStandardMaterial color={color} roughness={roughness} metalness={0.05} {...rest} />;
}

function Skin({ color = SKIN }) {
  return <meshStandardMaterial color={color} roughness={0.55} metalness={0} emissive="#3a1d10" emissiveIntensity={0.35} />;
}

function Capsule({ radius, length, color, roughness, position = [0, -length / 2, 0], scale }) {
  return (
    <mesh position={position} scale={scale} castShadow>
      <capsuleGeometry args={[radius, Math.max(0.001, length - radius * 2), 6, 14]} />
      <Cloth color={color} roughness={roughness} />
    </mesh>
  );
}

function Sneaker() {
  return (
    <group position={[0, -0.47, 0.05]}>
      {/* chunky sole */}
      <mesh position={[0, -0.035, 0.01]} castShadow>
        <boxGeometry args={[0.15, 0.07, 0.34]} />
        <Cloth color={SOLE} roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.02, 0.17]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.5]}>
        <cylinderGeometry args={[0.075, 0.075, 0.07, 16, 1, false, -Math.PI / 2, Math.PI]} />
        <Cloth color={SOLE} roughness={0.6} />
      </mesh>
      {/* blue accent stripes on both sides */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.077, -0.03, -0.02]}>
          <boxGeometry args={[0.004, 0.022, 0.22]} />
          <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={0.9} />
        </mesh>
      ))}
      {/* upper */}
      <mesh position={[0, 0.045, -0.02]} castShadow>
        <boxGeometry args={[0.135, 0.1, 0.26]} />
        <Cloth color={SHOE} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.03, 0.1]} scale={[1, 0.7, 1.2]} castShadow>
        <sphereGeometry args={[0.068, 16, 12]} />
        <Cloth color={SHOE} roughness={0.55} />
      </mesh>
      {/* laces */}
      {[0.02, 0.06, 0.1].map((z) => (
        <mesh key={z} position={[0, 0.098, z - 0.04]}>
          <boxGeometry args={[0.08, 0.008, 0.012]} />
          <Cloth color="#4b5167" />
        </mesh>
      ))}
    </group>
  );
}

function Leg({ legRef, shinRef, side }) {
  return (
    <group ref={legRef} position={[side * 0.11, 0, 0]}>
      <Capsule radius={0.108} length={0.54} color={PANTS} />
      {/* cargo pocket with flap and strap */}
      <group position={[side * 0.1, -0.3, 0.01]}>
        <mesh castShadow>
          <boxGeometry args={[0.045, 0.16, 0.15]} />
          <Cloth color={PANTS_DARK} />
        </mesh>
        <mesh position={[side * 0.006, 0.075, 0]}>
          <boxGeometry args={[0.05, 0.035, 0.16]} />
          <Cloth color={PANTS} />
        </mesh>
        <mesh position={[side * 0.026, 0.0, 0.03]}>
          <boxGeometry args={[0.006, 0.12, 0.018]} />
          <Cloth color="#0b0b10" />
        </mesh>
      </group>
      <group ref={shinRef} position={[0, -0.5, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <cylinderGeometry args={[0.092, 0.072, 0.4, 14]} />
          <Cloth color={PANTS} />
        </mesh>
        {/* small lower pocket on outer side */}
        <mesh position={[side * 0.08, -0.12, 0]} castShadow>
          <boxGeometry args={[0.03, 0.1, 0.09]} />
          <Cloth color={PANTS_DARK} />
        </mesh>
        {/* ribbed jogger cuff */}
        <mesh position={[0, -0.41, 0]} castShadow>
          <cylinderGeometry args={[0.072, 0.07, 0.07, 14]} />
          <Cloth color={PANTS_DARK} roughness={0.9} />
        </mesh>
        <Sneaker />
      </group>
    </group>
  );
}

function Arm({ armRef, foreRef, side, watch, pocket }) {
  return (
    <group ref={armRef} position={[side * 0.27, 0.71, 0]}>
      <mesh castShadow scale={[1, 0.9, 1]}>
        <sphereGeometry args={[0.083, 16, 12]} />
        <Cloth color={JACKET} roughness={0.5} />
      </mesh>
      <Capsule radius={0.074} length={0.34} color={JACKET} roughness={0.5} />
      {pocket && (
        <group position={[side * 0.075, -0.13, 0.01]}>
          <mesh>
            <boxGeometry args={[0.03, 0.11, 0.09]} />
            <Cloth color={JACKET_DARK} roughness={0.5} />
          </mesh>
          <mesh position={[side * 0.017, 0, 0.022]}>
            <boxGeometry args={[0.004, 0.08, 0.008]} />
            <meshStandardMaterial color={METAL} metalness={0.9} roughness={0.25} />
          </mesh>
        </group>
      )}
      <group ref={foreRef} position={[0, -0.32, 0]}>
        <Capsule radius={0.066} length={0.3} color={JACKET} roughness={0.5} />
        {/* ribbed cuff */}
        <mesh position={[0, -0.3, 0]} castShadow>
          <cylinderGeometry args={[0.058, 0.055, 0.06, 14]} />
          <Cloth color={JACKET_DARK} roughness={0.9} />
        </mesh>
        {watch && (
          <group position={[0, -0.345, 0]}>
            <mesh>
              <cylinderGeometry args={[0.044, 0.044, 0.03, 16]} />
              <Cloth color="#1f2333" roughness={0.4} />
            </mesh>
            <mesh position={[side * 0.041, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, 0.012, 18]} />
              <meshStandardMaterial color="#2a3150" metalness={0.8} roughness={0.2} emissive="#3b5bff" emissiveIntensity={0.25} />
            </mesh>
          </group>
        )}
        {/* hand */}
        <group position={[0, -0.4, 0.005]}>
          <mesh scale={[0.75, 1, 1.05]} castShadow>
            <sphereGeometry args={[0.052, 14, 12]} />
            <Skin />
          </mesh>
          <mesh position={[0, -0.05, 0]} scale={[0.7, 1, 1]}>
            <capsuleGeometry args={[0.03, 0.04, 4, 8]} />
            <Skin />
          </mesh>
          <mesh position={[-side * 0.005, -0.01, 0.045]} rotation={[0.5, 0, 0]}>
            <capsuleGeometry args={[0.014, 0.035, 4, 8]} />
            <Skin />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function Hair() {
  const tufts = useMemo(() => {
    let seed = 11;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const up = new THREE.Vector3(0, 1, 0);
    const list = [];
    const onScalp = (theta, phi, lift, scale, sheen, tilt = 0) => {
      // Point on the scalp, oriented along the surface normal and swept back.
      const n = new THREE.Vector3(Math.sin(theta) * Math.sin(phi), Math.cos(theta), Math.sin(theta) * Math.cos(phi));
      const q = new THREE.Quaternion().setFromUnitVectors(up, n);
      const sweep = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.5 + tilt);
      q.multiply(sweep);
      const e = new THREE.Euler().setFromQuaternion(q);
      const pos = n.clone().multiplyScalar(0.128 + lift).add(new THREE.Vector3(0, 0.03, -0.01));
      list.push({ pos: pos.toArray(), rot: [e.x, e.y, e.z], scale, sheen });
    };
    // Layered volume over the crown and back.
    for (let i = 0; i < 30; i += 1) {
      const theta = rand() * 1.15;
      const phi = Math.PI * 0.25 + rand() * Math.PI * 1.5 + Math.PI; // mostly top/back
      onScalp(theta, phi, 0.008 + rand() * 0.012, [0.05 + rand() * 0.02, 0.07 + rand() * 0.04, 0.028], rand() < 0.3);
    }
    // Messy quiff over the forehead, pushed up and to one side like the artwork.
    for (let i = 0; i < 9; i += 1) {
      const phi = -0.7 + (i / 8) * 1.4;
      onScalp(0.55 + rand() * 0.25, phi, 0.02 + rand() * 0.015, [0.04 + rand() * 0.015, 0.068 + rand() * 0.025, 0.026], i % 3 === 0, 1.25 + rand() * 0.35);
    }
    // A couple of loose strands falling to the brow.
    onScalp(0.95, 0.35, 0.0, [0.018, 0.06, 0.012], false, 2.4);
    onScalp(0.98, -0.2, 0.0, [0.016, 0.05, 0.012], true, 2.5);
    return list;
  }, []);

  return (
    <group>
      {/* base cap: covers the crown and back, hairline set back from the forehead */}
      <mesh position={[0, 0.025, -0.012]} rotation={[-0.32, 0, 0]} scale={[1.04, 1, 1.06]} castShadow>
        <sphereGeometry args={[0.137, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
        <meshStandardMaterial color={HAIR} roughness={0.55} />
      </mesh>
      {/* short sides */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.105, 0.0, -0.02]} scale={[0.35, 0.75, 0.85]}>
          <sphereGeometry args={[0.1, 14, 10]} />
          <meshStandardMaterial color={HAIR} roughness={0.6} />
        </mesh>
      ))}
      {tufts.map((t, i) => (
        <mesh key={i} position={t.pos} rotation={t.rot} scale={t.scale} castShadow>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color={t.sheen ? HAIR_SHEEN : HAIR} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function Face({ eyesRef }) {
  return (
    <group>
      {/* skull and jaw */}
      <mesh scale={[0.9, 1.06, 1]} castShadow>
        <sphereGeometry args={[0.13, 32, 24]} />
        <Skin />
      </mesh>
      <mesh position={[0, -0.07, 0.025]} scale={[0.9, 0.8, 0.95]} castShadow>
        <sphereGeometry args={[0.1, 24, 16]} />
        <Skin />
      </mesh>
      {/* stubble beard and moustache */}
      <mesh position={[0, -0.07, 0.025]} scale={[0.9, 0.8, 0.95]}>
        <sphereGeometry args={[0.103, 24, 16, Math.PI / 2 - 1.5, 3.0, Math.PI * 0.5, Math.PI * 0.5]} />
        <meshStandardMaterial color="#26160f" transparent opacity={0.55} roughness={0.9} depthWrite={false} />
      </mesh>
      <mesh position={[0, -0.052, 0.112]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[0.055, 0.009, 0.01]} />
        <meshStandardMaterial color="#26160f" transparent opacity={0.75} />
      </mesh>
      {/* ears */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.118, -0.005, -0.005]} scale={[0.45, 1, 0.75]}>
          <sphereGeometry args={[0.032, 12, 10]} />
          <Skin color={SKIN_SHADE} />
        </mesh>
      ))}
      {/* eyes: calm, slightly narrow anime style */}
      <group ref={eyesRef}>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.045, 0.012, 0.116]} rotation={[0, s * 0.3, s * -0.06]}>
            <mesh scale={[0.03, 0.017, 1]}>
              <circleGeometry args={[1, 20]} />
              <meshBasicMaterial color="#efe7e2" />
            </mesh>
            <mesh position={[s * -0.003, -0.001, 0.001]} scale={[0.0135, 0.0145, 1]}>
              <circleGeometry args={[1, 16]} />
              <meshBasicMaterial color="#3a2116" />
            </mesh>
            <mesh position={[s * -0.006, 0.004, 0.002]} scale={[0.003, 0.003, 1]}>
              <circleGeometry args={[1, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0, 0.011, 0.002]} rotation={[0, 0, s * -0.12]}>
              <boxGeometry args={[0.066, 0.007, 0.004]} />
              <meshBasicMaterial color="#120b08" />
            </mesh>
          </group>
        ))}
      </group>
      {/* thick brows */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.046, 0.046, 0.115]} rotation={[0, s * 0.3, s * -0.14]}>
          <boxGeometry args={[0.055, 0.013, 0.01]} />
          <meshStandardMaterial color="#0e0b10" />
        </mesh>
      ))}
      {/* nose */}
      <mesh position={[0, -0.018, 0.128]} rotation={[Math.PI / 2 - 0.35, 0, 0]}>
        <coneGeometry args={[0.014, 0.04, 8]} />
        <Skin color={SKIN_SHADE} />
      </mesh>
      {/* slight smile */}
      <mesh position={[0.004, -0.072, 0.108]} rotation={[0.1, 0, 0.06]}>
        <boxGeometry args={[0.036, 0.006, 0.006]} />
        <meshStandardMaterial color="#5a2a22" />
      </mesh>
    </group>
  );
}

/**
 * `motion` is a ref with { speed (0..1+), airborne (bool) } updated by the player controller.
 */
export default function Character({ motion }) {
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
  const jacketTail = useRef();
  const eyes = useRef();
  const phase = useRef(0);
  const blink = useRef({ next: 2, t: 0 });

  useFrame((state, delta) => {
    const { speed, airborne } = motion.current;
    const t = state.clock.elapsedTime;
    const walk = Math.min(speed, 1.8);
    if (walk > 0.05) phase.current += delta * (4.2 + walk * 6.5);

    const run = THREE.MathUtils.clamp(walk - 0.9, 0, 1);
    const swing = Math.sin(phase.current) * (0.6 + run * 0.35) * Math.min(walk, 1.2);
    const lerp = 1 - Math.exp(-delta * 12);
    const L = THREE.MathUtils.lerp;

    leftLeg.current.rotation.x = L(leftLeg.current.rotation.x, airborne ? -0.9 : swing, lerp);
    rightLeg.current.rotation.x = L(rightLeg.current.rotation.x, airborne ? 0.25 : -swing, lerp);
    leftShin.current.rotation.x = L(leftShin.current.rotation.x, airborne ? 1.3 : Math.max(0, -swing) * (1 + run * 0.6), lerp);
    rightShin.current.rotation.x = L(rightShin.current.rotation.x, airborne ? 0.5 : Math.max(0, swing) * (1 + run * 0.6), lerp);

    // Relaxed idle: arms hang close; running bends the elbows more.
    const idle = Math.sin(t * 1.4) * 0.03;
    leftArm.current.rotation.x = L(leftArm.current.rotation.x, airborne ? -0.6 : -swing * 0.85 + idle, lerp);
    rightArm.current.rotation.x = L(rightArm.current.rotation.x, airborne ? -1.0 : swing * 0.85 - idle, lerp);
    leftArm.current.rotation.z = L(leftArm.current.rotation.z, airborne ? -0.7 : -0.08, lerp);
    rightArm.current.rotation.z = L(rightArm.current.rotation.z, airborne ? 0.7 : 0.08, lerp);
    leftForearm.current.rotation.x = L(leftForearm.current.rotation.x, -0.15 - run * 1.1 - Math.max(0, swing) * 0.35, lerp);
    rightForearm.current.rotation.x = L(rightForearm.current.rotation.x, -0.15 - run * 1.1 - Math.max(0, -swing) * 0.35, lerp);

    const bob = walk > 0.05 ? Math.abs(Math.sin(phase.current)) * 0.06 * Math.min(walk, 1) : Math.sin(t * 1.8) * 0.008;
    root.current.position.y = bob;
    torso.current.rotation.x = L(torso.current.rotation.x, walk * 0.08 + run * 0.12, lerp);
    torso.current.rotation.y = Math.sin(phase.current) * 0.08 * Math.min(walk, 1);
    head.current.rotation.y = Math.sin(t * 0.6) * (walk > 0.1 ? 0.04 : 0.22);
    head.current.rotation.x = Math.sin(t * 0.9) * 0.03 - run * 0.08;

    // Open jacket flaps back a little with speed.
    jacketTail.current.rotation.x = L(jacketTail.current.rotation.x, walk * 0.12 + (airborne ? 0.2 : 0), 1 - Math.exp(-delta * 6));

    const b = blink.current;
    b.t += delta;
    let eyeScale = 1;
    if (b.t > b.next) {
      const k = (b.t - b.next) / 0.14;
      eyeScale = k < 1 ? Math.abs(1 - 2 * k) : 1;
      if (k >= 1) {
        b.t = 0;
        b.next = 2.5 + Math.random() * 3;
      }
    }
    eyes.current.scale.y = Math.max(0.1, eyeScale);
  });

  return (
    <group ref={root}>
      <group position={[0, 1.12, 0]}>
        <Leg legRef={leftLeg} shinRef={leftShin} side={-1} />
        <Leg legRef={rightLeg} shinRef={rightShin} side={1} />

        {/* hips / waistband */}
        <mesh position={[0, 0.02, 0]} scale={[1, 0.8, 0.75]} castShadow>
          <sphereGeometry args={[0.2, 20, 14]} />
          <Cloth color={PANTS} />
        </mesh>

        <group ref={torso}>
          {/* grey tee */}
          <mesh position={[0, 0.4, 0]} scale={[1.1, 1, 0.72]} castShadow>
            <capsuleGeometry args={[0.165, 0.38, 8, 18]} />
            <Cloth color={TEE} roughness={0.85} />
          </mesh>

          {/* open bomber jacket: a shell with a gap at the front */}
          <group ref={jacketTail}>
            <mesh position={[0, 0.42, 0]} scale={[1.22, 1, 0.82]} castShadow>
              <cylinderGeometry args={[0.2, 0.185, 0.56, 28, 1, true, 0.42, Math.PI * 2 - 0.84]} />
              <Cloth color={JACKET} roughness={0.5} side={THREE.DoubleSide} />
            </mesh>
            {/* ribbed hem */}
            <mesh position={[0, 0.15, 0]} scale={[1.2, 1, 0.8]}>
              <cylinderGeometry args={[0.188, 0.18, 0.06, 28, 1, true, 0.42, Math.PI * 2 - 0.84]} />
              <Cloth color={JACKET_DARK} roughness={0.9} side={THREE.DoubleSide} />
            </mesh>
            {/* zipper edges and chest pocket zip */}
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.1, 0.42, 0.155]} rotation={[0, s * 0.3, 0]}>
                <boxGeometry args={[0.007, 0.56, 0.008]} />
                <meshStandardMaterial color={METAL} metalness={0.9} roughness={0.25} />
              </mesh>
            ))}
            <mesh position={[0.17, 0.3, 0.115]} rotation={[0, 0.7, 0.25]}>
              <boxGeometry args={[0.005, 0.08, 0.006]} />
              <meshStandardMaterial color={METAL} metalness={0.9} roughness={0.25} />
            </mesh>
            {/* subtle yoke seam */}
            <mesh position={[0, 0.58, 0.14]} rotation={[0, 0, 0]} scale={[1.2, 1, 0.8]}>
              <torusGeometry args={[0.17, 0.004, 4, 24, Math.PI * 0.5]} />
              <Cloth color={JACKET_DARK} />
            </mesh>
          </group>

          {/* shoulders */}
          <mesh position={[0, 0.68, 0]} scale={[1.3, 0.42, 0.78]} castShadow>
            <sphereGeometry args={[0.17, 24, 14]} />
            <Cloth color={JACKET} roughness={0.5} />
          </mesh>

          {/* stand-up collar, open at the front */}
          <mesh position={[0, 0.8, 0]} scale={[1, 1, 0.92]} castShadow>
            <cylinderGeometry args={[0.085, 0.1, 0.1, 20, 1, true, 0.55, Math.PI * 2 - 1.1]} />
            <Cloth color={JACKET} roughness={0.5} side={THREE.DoubleSide} />
          </mesh>

          <Arm armRef={leftArm} foreRef={leftForearm} side={-1} pocket watch />
          <Arm armRef={rightArm} foreRef={rightForearm} side={1} />

          {/* neck */}
          <mesh position={[0, 0.84, 0.005]}>
            <cylinderGeometry args={[0.052, 0.058, 0.12, 14]} />
            <Skin />
          </mesh>

          <group ref={head} position={[0, 1.03, 0.01]} scale={1.28}>
            <Face eyesRef={eyes} />
            <Hair />
          </group>
        </group>
      </group>
    </group>
  );
}
