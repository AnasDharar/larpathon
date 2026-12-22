import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { useSurvivalStore } from '../../store/survivalStore';
import { useInteractionStore } from '../../store/interactionStore';
import { playerRuntimeState } from '../player/playerState';

const MOM_WAYPOINTS: THREE.Vector3[] = [
  new THREE.Vector3(-1.85, 0, 9.6), // In front of stove & kitchen counter
  new THREE.Vector3(0.45, 0, 9.2), // Between kitchen & dining table
  new THREE.Vector3(1.65, 0, 8.25), // Looking straight up the hallway doorway!
  new THREE.Vector3(3.1, 0, 8.35), // Living hall edge
  new THREE.Vector3(-1.65, 0, 10.9), // Near dining table
];

/** Mutable runtime telemetry so InteractionSystem checks if Mom caught you red-handed! */
export const motherRuntimeState = {
  x: -1.85,
  z: 9.6,
  yaw: Math.PI / 2,
  scoldTimer: 0,
};

/**
 * Returns true if Mother is physically close enough to witness the player's chaos
 * (throwing mugs or bonking the brother right in front of her!).
 */
export function isPlayerNearMother(maxDist = 5.4): boolean {
  if (useGameStore.getState().currentLevel < 2) return false;
  const dist = Math.hypot(
    playerRuntimeState.x - motherRuntimeState.x,
    playerRuntimeState.z - motherRuntimeState.z,
  );
  if (dist > maxDist) return false;
  motherRuntimeState.scoldTimer = 2.6;
  return true;
}

/**
 * Stylized low-poly Mother NPC ("The Assistant") bustling through the Kitchen & Living Hall!
 * Wears a cozy mustard-striped apron over a warm sage kurta, hair bun, and glasses.
 * - Turns to look directly at the player whenever you come close or cause chaos near her!
 * - Wags her wooden spoon when scolding!
 */
export function MotherNPC() {
  const currentLevel = useGameStore((s) => s.currentLevel);
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const spoonArmRef = useRef<THREE.Group>(null);
  const leftBrowRef = useRef<THREE.Mesh>(null);
  const rightBrowRef = useRef<THREE.Mesh>(null);

  const wpIdxRef = useRef(0);
  const waitTimerRef = useRef(2.4);
  const posRef = useRef(new THREE.Vector3(-1.85, 0, 9.6));

  const mats = useMemo(
    () => ({
      kurta: new THREE.MeshStandardMaterial({ color: '#A64D4D', roughness: 0.88, flatShading: true }),
      apron: new THREE.MeshStandardMaterial({ color: '#F4ECDC', roughness: 0.9, flatShading: true }),
      apronTrim: new THREE.MeshStandardMaterial({ color: '#D8A24A', roughness: 0.86, flatShading: true }),
      pants: new THREE.MeshStandardMaterial({ color: '#3F342D', roughness: 0.9, flatShading: true }),
      skin: new THREE.MeshStandardMaterial({ color: '#E2AC86', roughness: 0.72, flatShading: true }),
      hair: new THREE.MeshStandardMaterial({ color: '#2B1D17', roughness: 0.9, flatShading: true }),
      gold: new THREE.MeshStandardMaterial({ color: '#C9A255', roughness: 0.34, metalness: 0.78 }),
      spoon: new THREE.MeshStandardMaterial({ color: '#8F603E', roughness: 0.75, flatShading: true }),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  useEffect(() => {
    const unsub = useInteractionStore.subscribe((state, prev) => {
      if (state.shuffleVersion !== prev.shuffleVersion) {
        posRef.current.set(-1.85, 0, 9.6);
        wpIdxRef.current = 0;
        waitTimerRef.current = 2.2;
        motherRuntimeState.scoldTimer = 0;
      }
    });
    return unsub;
  }, []);

  useFrame(({ clock }, rawDelta) => {
    if (currentLevel < 2) return;
    const grp = groupRef.current;
    if (!grp) return;

    const dt = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    const isPlaying =
      useGameStore.getState().gamePhase === 'playing' &&
      useSurvivalStore.getState().outcome === 'active';

    if (!isPlaying) {
      grp.position.copy(posRef.current);
      return;
    }

    motherRuntimeState.scoldTimer = Math.max(0, motherRuntimeState.scoldTimer - dt);
    const scolding = motherRuntimeState.scoldTimer > 0;
    const pdx = playerRuntimeState.x - posRef.current.x;
    const pdz = playerRuntimeState.z - posRef.current.z;
    const pDist = Math.hypot(pdx, pdz);

    let moving = false;
    let desiredYaw = grp.rotation.y;

    if (scolding || pDist < 2.5) {
      // Stop and stare right at the player!
      desiredYaw = Math.atan2(pdx, pdz);
    } else {
      const wp = MOM_WAYPOINTS[wpIdxRef.current];
      const dx = wp.x - posRef.current.x;
      const dz = wp.z - posRef.current.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.2) {
        waitTimerRef.current -= dt;
        if (waitTimerRef.current <= 0) {
          wpIdxRef.current = (wpIdxRef.current + 1) % MOM_WAYPOINTS.length;
          waitTimerRef.current = 2.8 + Math.random() * 1.8;
        }
      } else {
        moving = true;
        const speed = 0.85;
        posRef.current.x += (dx / dist) * speed * dt;
        posRef.current.z += (dz / dist) * speed * dt;
        desiredYaw = Math.atan2(dx, dz);
      }
    }

    let diff = desiredYaw - grp.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    grp.rotation.y += diff * Math.min(1, dt * 6);

    motherRuntimeState.x = posRef.current.x;
    motherRuntimeState.z = posRef.current.z;
    motherRuntimeState.yaw = grp.rotation.y;

    grp.position.set(posRef.current.x, moving ? Math.abs(Math.sin(t * 5.8)) * 0.025 : 0, posRef.current.z);

    if (leftLegRef.current && rightLegRef.current) {
      const sw = moving ? Math.sin(t * 5.8) * 0.28 : 0;
      leftLegRef.current.rotation.x = sw;
      rightLegRef.current.rotation.x = -sw;
    }

    if (spoonArmRef.current) {
      spoonArmRef.current.rotation.x = scolding
        ? -1.25 + Math.sin(t * 16) * 0.35
        : -0.35 + Math.sin(t * 2.2) * 0.08;
    }

    const lowPatience = useSurvivalStore.getState().patience < 45;
    const tilt = scolding || lowPatience ? 0.28 : 0;
    if (leftBrowRef.current && rightBrowRef.current) {
      leftBrowRef.current.rotation.z = -tilt;
      rightBrowRef.current.rotation.z = tilt;
    }
  });

  if (currentLevel < 2) return null;

  return (
    <group ref={groupRef} name="mother_npc" position={[-1.85, 0, 9.6]}>
      {/* Feet & legs */}
      <mesh ref={leftLegRef} position={[-0.09, 0.34, 0]} material={mats.pants} castShadow>
        <boxGeometry args={[0.13, 0.64, 0.14]} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.09, 0.34, 0]} material={mats.pants} castShadow>
        <boxGeometry args={[0.13, 0.64, 0.14]} />
      </mesh>

      {/* Warm maroon kurta torso & apron */}
      <mesh position={[0, 0.96, 0]} material={mats.kurta} castShadow>
        <boxGeometry args={[0.42, 0.66, 0.28]} />
      </mesh>
      <mesh position={[0, 0.88, 0.148]} material={mats.apron}>
        <boxGeometry args={[0.3, 0.52, 0.025]} />
      </mesh>
      <mesh position={[0, 0.98, 0.162]} material={mats.apronTrim}>
        <boxGeometry args={[0.31, 0.04, 0.015]} />
      </mesh>

      {/* Left arm */}
      <mesh position={[-0.27, 0.98, 0]} rotation={[0, 0, 0.1]} material={mats.kurta} castShadow>
        <boxGeometry args={[0.11, 0.46, 0.12]} />
      </mesh>

      {/* Right arm waving wooden cooking spoon! */}
      <group ref={spoonArmRef} position={[0.27, 1.15, 0]}>
        <mesh position={[0, -0.2, 0]} material={mats.kurta} castShadow>
          <boxGeometry args={[0.11, 0.44, 0.12]} />
        </mesh>
        <mesh position={[0, -0.44, 0.04]} material={mats.skin}>
          <boxGeometry args={[0.085, 0.09, 0.085]} />
        </mesh>
        <mesh position={[0, -0.45, 0.24]} rotation={[Math.PI / 2, 0, 0]} material={mats.spoon}>
          <cylinderGeometry args={[0.016, 0.018, 0.44, 6]} />
        </mesh>
        <mesh position={[0, -0.45, 0.46]} scale={[1.1, 0.4, 1.4]} material={mats.spoon}>
          <sphereGeometry args={[0.055, 8, 6]} />
        </mesh>
      </group>

      {/* Head, neat hair bun & gold-rimmed glasses */}
      <mesh position={[0, 1.46, 0]} material={mats.skin} castShadow>
        <boxGeometry args={[0.29, 0.31, 0.27]} />
      </mesh>
      <mesh position={[0, 1.63, -0.01]} material={mats.hair} castShadow>
        <boxGeometry args={[0.33, 0.12, 0.31]} />
      </mesh>
      {/* Classic low hair bun */}
      <mesh position={[0, 1.5, -0.18]} material={mats.hair} castShadow>
        <dodecahedronGeometry args={[0.12, 0]} />
      </mesh>
      <mesh position={[0, 1.54, 0.14]} material={mats.gold}>
        <boxGeometry args={[0.032, 0.032, 0.01]} />
      </mesh>
      {/* Glasses */}
      {[-0.068, 0.068].map((gx, i) => (
        <mesh key={i} position={[gx, 1.48, 0.146]} material={mats.gold}>
          <boxGeometry args={[0.095, 0.065, 0.014]} />
        </mesh>
      ))}
      <mesh position={[0, 1.485, 0.148]} material={mats.gold}>
        <boxGeometry args={[0.04, 0.014, 0.014]} />
      </mesh>
      {/* Expressive eyebrows */}
      <mesh ref={leftBrowRef} position={[-0.07, 1.535, 0.145]} material={mats.hair}>
        <boxGeometry args={[0.068, 0.018, 0.014]} />
      </mesh>
      <mesh ref={rightBrowRef} position={[0.07, 1.535, 0.145]} material={mats.hair}>
        <boxGeometry args={[0.068, 0.018, 0.014]} />
      </mesh>
      {/* Eyes & mouth */}
      {[-0.068, 0.068].map((ex, i) => (
        <mesh key={i} position={[ex, 1.48, 0.155]} material={mats.hair}>
          <boxGeometry args={[0.032, 0.036, 0.01]} />
        </mesh>
      ))}
      <mesh position={[0, 1.385, 0.142]} material={mats.hair}>
        <boxGeometry args={[0.08, 0.018, 0.01]} />
      </mesh>
    </group>
  );
}
