import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useGameStore } from '../../store/gameStore';
import { useFurnitureStore } from '../../store/furnitureStore';
import { registerFixture, unregisterFixture } from '../player/fixtureRegistry';
import { getSharedMaterials } from './materials';

/**
 * Connected hallway extending South from the bedroom door (X: [-0.2, 3.5], Z: [3.72, 6.8]).
 * Bridges Bedroom → Bathroom (West) and Bedroom → Living Hall & Kitchen (South).
 */
export function Hallway() {
  const mats = useMemo(() => getSharedMaterials(), []);
  const showCeiling = useGameStore((s) => s.showCeiling);
  const southDoorPivotRef = useRef<THREE.Group>(null);
  const isSouthDoorOpen = useFurnitureStore((s) => Boolean(s.openFixtures.hallway_south_door));

  useEffect(() => {
    if (southDoorPivotRef.current) {
      registerFixture({
        fixtureId: 'hallway_south_door',
        meshGroup: southDoorPivotRef.current,
        soundKind: 'door',
      });
    }
    return () => {
      unregisterFixture('hallway_south_door');
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!southDoorPivotRef.current) return;
    const targetRotY = isSouthDoorOpen ? -1.6 : 0;
    const blend = 1 - Math.exp(-8.5 * dt);
    southDoorPivotRef.current.rotation.y += (targetRotY - southDoorPivotRef.current.rotation.y) * blend;
  });

  const minX = -0.2;
  const maxX = 3.5;
  const minZ = 3.72;
  const maxZ = 6.8;
  const midX = (minX + maxX) * 0.5;
  const midZ = (minZ + maxZ) * 0.5;
  const w = maxX - minX;
  const d = maxZ - minZ;
  const h = 3.2;

  return (
    <group name="hallway">
      {/* Oak hallway floor slab & runner rug */}
      <mesh position={[midX, -0.02, midZ]} receiveShadow>
        <boxGeometry args={[w + 0.4, 0.04, d + 0.4]} />
        <meshStandardMaterial color="#BD8857" roughness={0.82} />
      </mesh>
      <mesh position={[1.65, 0.008, 5.25]} material={mats.rugBase} receiveShadow>
        <boxGeometry args={[1.15, 0.014, 2.35]} />
      </mesh>
      <mesh position={[1.65, 0.012, 5.25]} material={mats.rugStripe} receiveShadow>
        <boxGeometry args={[0.92, 0.012, 2.08]} />
      </mesh>
      <mesh position={[1.65, 0.015, 5.25]} material={mats.rugAccent} receiveShadow>
        <boxGeometry args={[0.56, 0.012, 1.62]} />
      </mesh>

      {/* Ceiling & soft globe lamp */}
      {showCeiling && (
        <group>
          <mesh position={[midX, h + 0.08, midZ]} material={mats.ceiling}>
            <boxGeometry args={[w + 0.4, 0.16, d + 0.4]} />
          </mesh>
          <mesh position={[1.65, h - 0.14, 5.25]} material={mats.lampShade}>
            <sphereGeometry args={[0.16, 10, 8]} />
          </mesh>
        </group>
      )}
      <pointLight
        position={[1.65, h - 0.42, 5.25]}
        color="#FFE2B8"
        intensity={3.4}
        distance={7}
        decay={2}
      />

      {/* East hallway wall */}
      <mesh position={[maxX + 0.11, h * 0.5, midZ]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[0.22, h, d + 0.44]} />
      </mesh>
      <mesh position={[maxX - 0.005, 0.5, midZ]} material={mats.wallLower} receiveShadow>
        <boxGeometry args={[0.01, 1.0, d]} />
      </mesh>

      {/* South hallway wall split around doorway leading to Living Hall & Kitchen (X: [1.125, 2.175]) */}
      <mesh position={[0.4625, h * 0.5, maxZ + 0.11]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[1.325, h, 0.22]} />
      </mesh>
      <mesh position={[2.8375, h * 0.5, maxZ + 0.11]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[1.325, h, 0.22]} />
      </mesh>
      <mesh position={[1.65, 2.725, maxZ + 0.11]} material={mats.wallUpper}>
        <boxGeometry args={[1.05, 0.95, 0.22]} />
      </mesh>

      {/* West hallway wall split around Bathroom doorway (Z: [4.65, 5.70]) */}
      <mesh position={[minX - 0.11, h * 0.5, 4.185]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[0.22, h, 0.93]} />
      </mesh>
      <mesh position={[minX - 0.11, h * 0.5, 6.25]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[0.22, h, 1.1]} />
      </mesh>
      <mesh position={[minX - 0.11, 2.725, 5.175]} material={mats.wallUpper}>
        <boxGeometry args={[0.22, 0.95, 1.05]} />
      </mesh>

      {/* Interactive swinging door to Living Hall & Kitchen */}
      <group position={[1.65, 0, maxZ + 0.11]}>
        <group
          ref={southDoorPivotRef}
          position={[0.52, 0, 0]}
          userData={{ fixtureId: 'hallway_south_door' }}
        >
          <mesh position={[-0.52, 1.12, 0]} material={mats.walnutLight} castShadow receiveShadow>
            <boxGeometry args={[1.02, 2.24, 0.055]} />
          </mesh>
          <mesh position={[-0.9, 1.0, -0.045]} material={mats.brass}>
            <sphereGeometry args={[0.034, 8, 8]} />
          </mesh>
          <mesh position={[-0.9, 1.0, 0.045]} material={mats.brass}>
            <sphereGeometry args={[0.034, 8, 8]} />
          </mesh>
        </group>
        {!isSouthDoorOpen && (
          <RigidBody type="fixed" colliders={false} name="hallway_south_door_collider">
            <CuboidCollider args={[0.52, 1.12, 0.08]} position={[0, 1.12, 0]} />
          </RigidBody>
        )}
      </group>

      {/* Hallway wooden console table against East wall (searchable hiding slot) */}
      <group position={[3.14, 0, 5.25]}>
        {[
          [-0.2, 0.39, -0.52],
          [0.2, 0.39, -0.52],
          [-0.2, 0.39, 0.52],
          [0.2, 0.39, 0.52],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]} material={mats.walnut} castShadow>
            <cylinderGeometry args={[0.026, 0.018, 0.78, 6]} />
          </mesh>
        ))}
        <mesh position={[0, 0.795, 0]} material={mats.oakLight} castShadow receiveShadow>
          <boxGeometry args={[0.52, 0.05, 1.24]} />
        </mesh>
        <mesh position={[0, 0.25, 0]} material={mats.oak} receiveShadow>
          <boxGeometry args={[0.42, 0.032, 1.08]} />
        </mesh>
        <mesh position={[0.04, 0.94, 0.36]} material={mats.ceramicBlue} castShadow>
          <cylinderGeometry args={[0.065, 0.09, 0.24, 8]} />
        </mesh>
      </group>

      {/* Framed warm family portrait above console table */}
      <group position={[3.48, 1.65, 5.25]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh material={mats.walnut}>
          <boxGeometry args={[0.85, 0.62, 0.04]} />
        </mesh>
        <mesh position={[0, 0, 0.024]} material={mats.paintedCream}>
          <planeGeometry args={[0.74, 0.52]} />
        </mesh>
        <mesh position={[-0.16, 0.02, 0.028]} material={mats.duvetTeal}>
          <circleGeometry args={[0.09, 10]} />
        </mesh>
        <mesh position={[0.08, 0.08, 0.028]} material={mats.throwTerracotta}>
          <circleGeometry args={[0.1, 10]} />
        </mesh>
        <mesh position={[0.24, -0.05, 0.028]} material={mats.pillowMustard}>
          <circleGeometry args={[0.068, 10]} />
        </mesh>
      </group>

      {/* Hallway solid physics colliders */}
      <RigidBody type="fixed" colliders={false} name="hallway_colliders">
        <CuboidCollider args={[w * 0.5 + 0.5, 0.25, d * 0.5 + 0.5]} position={[midX, -0.25, midZ]} />
        <CuboidCollider args={[0.11, h * 0.5, d * 0.5 + 0.2]} position={[maxX + 0.11, h * 0.5, midZ]} />
        {/* South wall split around doorway to Living Hall & Kitchen */}
        <CuboidCollider args={[0.6625, h * 0.5, 0.11]} position={[0.4625, h * 0.5, maxZ + 0.11]} />
        <CuboidCollider args={[0.6625, h * 0.5, 0.11]} position={[2.8375, h * 0.5, maxZ + 0.11]} />
        {/* West wall split around Bathroom doorway */}
        <CuboidCollider args={[0.11, h * 0.5, 0.465]} position={[minX - 0.11, h * 0.5, 4.185]} />
        <CuboidCollider args={[0.11, h * 0.5, 0.55]} position={[minX - 0.11, h * 0.5, 6.25]} />
        {/* Console table */}
        <CuboidCollider args={[0.26, 0.41, 0.62]} position={[3.14, 0.41, 5.25]} />
      </RigidBody>
    </group>
  );
}
