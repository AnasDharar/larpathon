import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { ROOM_CONFIG } from '../../game/GameConfig';
import { useGameStore } from '../../../store/gameStore';
import { useFurnitureStore } from '../../../store/furnitureStore';
import { registerFixture, unregisterFixture } from '../../player/fixtureRegistry';
import { getSharedMaterials } from '../materials';

/**
 * Interactive hinged main entrance door between the Bedroom and Hallway.
 * In Level 1, stays latched so players focus on the bedroom; in Level 2,
 * swings smoothly open so you can walk into the hallway & bathroom!
 */
export function Door({
  forceOpen = false,
  openAngle,
}: {
  forceOpen?: boolean;
  openAngle?: number;
} = {}) {
  const mats = useMemo(() => getSharedMaterials(), []);
  const doorPivotRef = useRef<THREE.Group>(null);
  const isOpen = useFurnitureStore((s) => Boolean(s.openFixtures.bedroom_door));
  const currentLevel = useGameStore((s) => s.currentLevel);

  const { halfDepth, door } = ROOM_CONFIG;
  const { centerX, width, height } = door;
  const zFace = halfDepth;
  const allowOpen = forceOpen || (currentLevel >= 2 && isOpen);

  useEffect(() => {
    if (doorPivotRef.current) {
      registerFixture({
        fixtureId: 'bedroom_door',
        meshGroup: doorPivotRef.current,
        soundKind: 'door',
      });
    }
    return () => {
      unregisterFixture('bedroom_door');
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!doorPivotRef.current) return;
    const targetRotY = allowOpen ? (openAngle ?? -1.62) : 0;
    const blend = 1 - Math.exp(-8.5 * dt);
    doorPivotRef.current.rotation.y += (targetRotY - doorPivotRef.current.rotation.y) * blend;
  });

  return (
    <group name="entrance_door" position={[centerX, 0, zFace]}>
      {/* Wooden casing / frame */}
      <mesh position={[-width * 0.5 - 0.045, height * 0.5 + 0.04, 0.02]} material={mats.trimCream}>
        <boxGeometry args={[0.09, height + 0.08, 0.07]} />
      </mesh>
      <mesh position={[width * 0.5 + 0.045, height * 0.5 + 0.04, 0.02]} material={mats.trimCream}>
        <boxGeometry args={[0.09, height + 0.08, 0.07]} />
      </mesh>
      <mesh position={[0, height + 0.045, 0.02]} material={mats.trimCream}>
        <boxGeometry args={[width + 0.18, 0.09, 0.07]} />
      </mesh>

      {/* Subtle brass threshold strip */}
      <mesh position={[0, 0.008, 0.1]} material={mats.brassDark} receiveShadow>
        <boxGeometry args={[width + 0.04, 0.016, 0.24]} />
      </mesh>

      {/* Hinged door leaf (pivots around the right edge inside the frame) */}
      <group
        ref={doorPivotRef}
        position={[width * 0.5 - 0.015, 0, 0.04]}
        userData={{ fixtureId: 'bedroom_door' }}
      >
        <group position={[-width * 0.5 + 0.015, 0, 0]}>
          {/* Solid door leaf */}
          <mesh position={[0, height * 0.5, 0]} material={mats.doorWood} castShadow receiveShadow>
            <boxGeometry args={[width - 0.02, height - 0.01, 0.055]} />
          </mesh>

          {/* Upper recessed decorative panels (both bedroom & hallway faces) */}
          <mesh position={[0, 1.56, -0.028]} material={mats.doorPanel} receiveShadow>
            <boxGeometry args={[width - 0.24, 0.88, 0.016]} />
          </mesh>
          <mesh position={[0, 1.56, 0.028]} material={mats.doorPanel} receiveShadow>
            <boxGeometry args={[width - 0.24, 0.88, 0.016]} />
          </mesh>

          {/* Lower recessed decorative panels */}
          <mesh position={[0, 0.58, -0.028]} material={mats.doorPanel} receiveShadow>
            <boxGeometry args={[width - 0.24, 0.68, 0.016]} />
          </mesh>
          <mesh position={[0, 0.58, 0.028]} material={mats.doorPanel} receiveShadow>
            <boxGeometry args={[width - 0.24, 0.68, 0.016]} />
          </mesh>

          {/* Brass doorknobs on both sides */}
          {[-1, 1].map((side) => (
            <group key={side} position={[-width * 0.5 + 0.14, 0.98, side * 0.032]}>
              <mesh material={mats.brassDark}>
                <boxGeometry args={[0.065, 0.19, 0.014]} />
              </mesh>
              <mesh
                position={[0, 0.025, side * 0.03]}
                rotation={[Math.PI / 2, 0, 0]}
                material={mats.brass}
              >
                <cylinderGeometry args={[0.014, 0.018, 0.052, 8]} />
              </mesh>
              <mesh position={[0, 0.025, side * 0.06]} material={mats.brass}>
                <sphereGeometry args={[0.035, 10, 8]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* Brass hinges */}
      {[0.38, 1.12, 1.86].map((hy) => (
        <mesh key={hy} position={[width * 0.5 - 0.015, hy, 0.0]} material={mats.brassDark}>
          <cylinderGeometry args={[0.014, 0.014, 0.09, 8]} />
        </mesh>
      ))}

      {/* Wall light switch plate to the left of the door */}
      <group position={[-width * 0.5 - 0.24, 1.24, -0.022]}>
        <mesh material={mats.trimCream}>
          <boxGeometry args={[0.09, 0.13, 0.016]} />
        </mesh>
        <mesh position={[0, 0, -0.012]} rotation={[0.16, 0, 0]} material={mats.ceramicCream}>
          <boxGeometry args={[0.032, 0.055, 0.016]} />
        </mesh>
      </group>

      {/* Solid blocker only when the door is closed (or latched in Level 1) */}
      {!allowOpen && (
        <RigidBody type="fixed" colliders={false} name="door_collider">
          <CuboidCollider
            args={[width * 0.5, height * 0.5, 0.08]}
            position={[0, height * 0.5, 0.08]}
          />
        </RigidBody>
      )}
    </group>
  );
}
