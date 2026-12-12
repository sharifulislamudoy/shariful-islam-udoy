import * as THREE from 'three';

// Mutable state shared between the 3D scene (read every frame) and the
// HTML HUD (joystick, minimap, level buttons). Kept outside React so the
// per-frame loop never triggers re-renders.
export function createGameStore() {
  return {
    position: new THREE.Vector3(0, 0, 4),
    velocity: new THREE.Vector3(),
    heading: Math.PI, // robot faces -Z (towards level 1)
    keys: new Set(),
    joystick: { x: 0, y: 0, active: false },
    jumpRequested: false,
    target: null, // THREE.Vector3 for click-to-move / auto-walk
    camera: { yaw: 0, pitch: 0.28, distance: 9.5, targetYaw: null },
    activeZone: null,
    paused: true,
  };
}

/** Auto-walk (run) to the front edge of a level and turn the camera to face it. */
export function travelTo(store, zone) {
  const [x, , z] = zone.position;
  const len = Math.hypot(x, z);
  const k = 1 - 2.5 / len;
  const target = new THREE.Vector3(x * k, 0, z * k);
  target.run = true;
  store.target = target;
  store.camera.targetYaw = Math.atan2(-x, -z);
}
