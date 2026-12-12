import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, ChromaticAberration, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import Character from './Character';
import World from './World';
import { FOG_COLOR, MOON_DIR, ZONES, ZONE_RADIUS, WORLD_RADIUS } from './gameData';

const WALK_SPEED = 7;
const RUN_SPEED = 12.5;
const GRAVITY = 30;
const JUMP_VELOCITY = 11;

const tmpForward = new THREE.Vector3();
const tmpRight = new THREE.Vector3();
const tmpMove = new THREE.Vector3();
const tmpCam = new THREE.Vector3();
const tmpLook = new THREE.Vector3();

function angleLerp(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function Player({ store, onZoneChange }) {
  const group = useRef();
  const marker = useRef();
  const shadow = useRef();
  const motion = useRef({ speed: 0, airborne: false });
  const vy = useRef(0);
  const y = useRef(0);
  const focus = useRef(0);
  const swoop = useRef(0);
  const { camera } = useThree();

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const s = store.current;
    const { keys, joystick, camera: cam } = s;

    // ---- input direction (camera relative) ----
    tmpForward.set(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
    tmpRight.set(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
    tmpMove.set(0, 0, 0);

    if (!s.paused) {
      const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const r = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      tmpMove.addScaledVector(tmpForward, f).addScaledVector(tmpRight, r);
      if (joystick.active) {
        tmpMove.addScaledVector(tmpForward, -joystick.y).addScaledVector(tmpRight, joystick.x);
      }
    }

    let inputStrength = Math.min(tmpMove.length(), 1);
    if (inputStrength > 0.01) {
      s.target = null; // manual control cancels click-to-move
      tmpMove.normalize();
    } else if (s.target) {
      tmpMove.set(s.target.x - s.position.x, 0, s.target.z - s.position.z);
      const dist = tmpMove.length();
      if (dist < 0.4) {
        s.target = null;
        inputStrength = 0;
      } else {
        tmpMove.normalize();
        inputStrength = Math.min(1, dist / 1.5);
      }
    }

    const running = keys.has('ShiftLeft') || keys.has('ShiftRight') || (s.target && s.target.run);
    const maxSpeed = running ? RUN_SPEED : WALK_SPEED;
    const desiredX = tmpMove.x * maxSpeed * inputStrength;
    const desiredZ = tmpMove.z * maxSpeed * inputStrength;
    const accel = 1 - Math.exp(-delta * (inputStrength > 0 ? 8 : 10));
    s.velocity.x += (desiredX - s.velocity.x) * accel;
    s.velocity.z += (desiredZ - s.velocity.z) * accel;

    s.position.x += s.velocity.x * delta;
    s.position.z += s.velocity.z * delta;

    // Keep inside the world.
    const r = Math.hypot(s.position.x, s.position.z);
    if (r > WORLD_RADIUS) {
      s.position.x *= WORLD_RADIUS / r;
      s.position.z *= WORLD_RADIUS / r;
    }

    // ---- jump / gravity ----
    const grounded = y.current <= 0.0001;
    if (s.jumpRequested && grounded && !s.paused) {
      vy.current = JUMP_VELOCITY;
    }
    s.jumpRequested = false;
    vy.current -= GRAVITY * delta;
    y.current = Math.max(0, y.current + vy.current * delta);
    if (y.current === 0) vy.current = 0;
    s.position.y = y.current;

    const horizontalSpeed = Math.hypot(s.velocity.x, s.velocity.z);
    if (horizontalSpeed > 0.3) {
      const targetHeading = Math.atan2(s.velocity.x, s.velocity.z);
      s.heading = angleLerp(s.heading, targetHeading, 1 - Math.exp(-delta * 12));
    }

    motion.current.speed = horizontalSpeed / WALK_SPEED;
    motion.current.airborne = y.current > 0.05;

    group.current.position.copy(s.position);
    group.current.rotation.y = s.heading;

    shadow.current.position.set(s.position.x, 0.03, s.position.z);
    const shadowScale = 1 - Math.min(y.current / 6, 0.6);
    shadow.current.scale.setScalar(shadowScale);

    // Click target marker.
    if (s.target) {
      marker.current.visible = true;
      marker.current.position.set(s.target.x, 0.05, s.target.z);
      marker.current.rotation.z += delta * 3;
    } else {
      marker.current.visible = false;
    }

    // ---- zone detection with hysteresis ----
    let next = s.activeZone;
    const current = ZONES.find((z) => z.id === s.activeZone);
    if (current) {
      const d = Math.hypot(s.position.x - current.position[0], s.position.z - current.position[2]);
      if (d > ZONE_RADIUS + 1.2) next = null;
    }
    if (!next) {
      for (const z of ZONES) {
        const d = Math.hypot(s.position.x - z.position[0], s.position.z - z.position[2]);
        if (d < ZONE_RADIUS) {
          next = z.id;
          break;
        }
      }
    }
    if (next !== s.activeZone) {
      s.activeZone = next;
      onZoneChange(next);
    }

    // ---- camera follow ----
    if (cam.targetYaw !== null) {
      cam.yaw = angleLerp(cam.yaw, cam.targetYaw, 1 - Math.exp(-delta * 2.5));
      const diff = Math.abs(((cam.targetYaw - cam.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (diff < 0.01 && !s.target) cam.targetYaw = null;
    }
    // While a level panel is open, aim higher so the robot sits in the lower half of the screen.
    focus.current = THREE.MathUtils.lerp(focus.current, s.activeZone ? 1 : 0, 1 - Math.exp(-delta * 3));
    if (s.paused) {
      // Attract mode: slow cinematic orbit around the whole world behind the start screen.
      const t = performance.now() / 1000;
      const a = t * 0.06 + 0.4;
      tmpCam.set(Math.sin(a) * 48, 16 + Math.sin(t * 0.2) * 3, Math.cos(a) * 48);
      camera.position.lerp(tmpCam, 1 - Math.exp(-delta * 1.5));
      tmpLook.set(0, 2, 0);
      camera.lookAt(tmpLook);
      swoop.current = 0;
      return;
    }
    swoop.current = Math.min(1, swoop.current + delta * 0.6);
    const cosP = Math.cos(cam.pitch);
    tmpCam.set(
      s.position.x + Math.sin(cam.yaw) * cosP * cam.distance,
      s.position.y * 0.5 + 1.6 + focus.current * 1.5 + Math.sin(cam.pitch) * cam.distance,
      s.position.z + Math.cos(cam.yaw) * cosP * cam.distance,
    );
    // Ease in slowly right after Start for a swooping shot, then follow tightly.
    const follow = 1.2 + swoop.current * swoop.current * 4.8;
    camera.position.lerp(tmpCam, 1 - Math.exp(-delta * follow));
    tmpLook.set(s.position.x, s.position.y * 0.5 + 1.7 + focus.current * 4.2, s.position.z);
    camera.lookAt(tmpLook);
  });

  return (
    <>
      <group ref={group}>
        <Character motion={motion} />
        {/* Neon rim lights like the artwork: pink from the left, blue from the right */}
        <pointLight position={[-1.6, 2.2, -1.2]} color="#ff3d9a" intensity={9} distance={6} decay={2} />
        <pointLight position={[1.6, 2.4, -1.0]} color="#3b6bff" intensity={10} distance={6} decay={2} />
        <pointLight position={[0, 2.6, 2.4]} color="#e0e7ff" intensity={6} distance={6} decay={2} />
      </group>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.8, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <mesh ref={marker} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.35, 0.55, 4]} />
        <meshBasicMaterial color="#22d3ee" toneMapped={false} />
      </mesh>
    </>
  );
}

/** Mouse/touch: drag to orbit the camera, click or tap the ground to walk there, wheel to zoom. */
function PointerControls({ store }) {
  const { gl, camera, scene } = useThree();

  useEffect(() => {
    const el = gl.domElement;
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const pointers = new Map();
    let dragDistance = 0;
    let pinchStart = null;

    const onDown = (e) => {
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      dragDistance = 0;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinchStart = { d: Math.hypot(a.x - b.x, a.y - b.y), distance: store.current.camera.distance };
      }
    };

    const onMove = (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      dragDistance += Math.abs(dx) + Math.abs(dy);
      const cam = store.current.camera;
      if (pointers.size === 2 && pinchStart) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        cam.distance = THREE.MathUtils.clamp(pinchStart.distance * (pinchStart.d / d), 3.5, 22);
        return;
      }
      cam.targetYaw = null;
      cam.yaw -= dx * 0.006;
      cam.pitch = THREE.MathUtils.clamp(cam.pitch + dy * 0.004, 0.08, 1.25);
    };

    const onUp = (e) => {
      const wasSingle = pointers.size === 1;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchStart = null;
      if (!wasSingle || dragDistance > 8 || store.current.paused) return;
      const rect = el.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const ground = scene.getObjectByName('ground');
      const hit = ground && raycaster.intersectObject(ground, false)[0];
      if (hit) {
        const point = hit.point.clone();
        point.run = point.distanceTo(store.current.position) > 14;
        store.current.target = point;
      }
    };

    const onWheel = (e) => {
      e.preventDefault();
      const cam = store.current.camera;
      cam.distance = THREE.MathUtils.clamp(cam.distance + e.deltaY * 0.01, 3.5, 22);
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
    };
  }, [gl, camera, scene, store]);

  return null;
}

export default function GameScene({ store, activeZoneId, visited, onZoneChange }) {
  const quality = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const low = params.has('nofx') || params.has('low');
    const touch = window.matchMedia('(pointer: coarse)').matches;
    // Phones get bloom but skip the extra reflection render pass.
    return { effects: !low, reflections: !low && !touch };
  }, []);
  const effects = quality.effects;
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      camera={{ fov: 50, near: 0.1, far: 700, position: [30, 20, 45] }}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.25;
      }}
      style={{ touchAction: 'none' }}
    >
      <color attach="background" args={[FOG_COLOR]} />
      <fog attach="fog" args={[FOG_COLOR, 30, 300]} />
      <hemisphereLight args={['#4c5bd4', '#0a0a18', 0.5]} />
      <ambientLight intensity={0.15} color="#8ea2ff" />
      {/* Cool moonlight for shadows */}
      <directionalLight
        position={[-25, 40, 20]}
        color="#9fb4ff"
        intensity={1.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-62}
        shadow-camera-right={62}
        shadow-camera-top={62}
        shadow-camera-bottom={-62}
        shadow-camera-far={140}
        shadow-bias={-0.0005}
      />
      {/* Pink glow from the horizon behind the skyline */}
      <directionalLight position={[MOON_DIR.x * 50, 8, MOON_DIR.z * 50]} color="#ff4f9a" intensity={0.9} />
      <World activeZoneId={activeZoneId} visited={visited} reflections={quality.reflections} />
      <Player store={store} onZoneChange={onZoneChange} />
      <PointerControls store={store} />
      {effects && (
      <EffectComposer multisampling={0} disableNormalPass>
        <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.85} luminanceSmoothing={0.2} radius={0.75} />
        <ChromaticAberration offset={[0.0006, 0.0006]} radialModulation modulationOffset={0.4} />
        <Vignette eskil={false} offset={0.25} darkness={0.6} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
      )}
    </Canvas>
  );
}
