import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useFurnitureStore } from '../../../store/furnitureStore';
import { registerFixture, unregisterFixture } from '../../player/fixtureRegistry';
import { getSharedMaterials } from '../materials';

interface BedProps {
  position: [number, number, number];
  rotation?: [number, number, number];
}

/**
 * Stylized low-poly cozy bed with walnut frame, slatted headboard, puffed duvet,
 * terracotta throw, slippers, and INTERACTIVE movable pillows you can shift aside
 * to search underneath!
 */
export function Bed({ position, rotation = [0, 0, 0] }: BedProps) {
  const mats = useMemo(() => getSharedMaterials(), []);
  const pillowNorthRef = useRef<THREE.Mesh>(null);
  const pillowSouthRef = useRef<THREE.Mesh>(null);
  const pillowAccentRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    if (pillowNorthRef.current) {
      registerFixture({
        fixtureId: 'pillow_north',
        meshGroup: pillowNorthRef.current,
        soundKind: 'pillow',
      });
    }
    if (pillowSouthRef.current) {
      registerFixture({
        fixtureId: 'pillow_south',
        meshGroup: pillowSouthRef.current,
        soundKind: 'pillow',
      });
    }
    if (pillowAccentRef.current) {
      registerFixture({
        fixtureId: 'pillow_accent',
        meshGroup: pillowAccentRef.current,
        soundKind: 'pillow',
      });
    }
    return () => {
      unregisterFixture('pillow_north');
      unregisterFixture('pillow_south');
      unregisterFixture('pillow_accent');
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const blend = 1 - Math.exp(-9 * dt);
    const open = useFurnitureStore.getState().openFixtures;

    if (pillowNorthRef.current) {
      const shifted = Boolean(open.pillow_north);
      pillowNorthRef.current.position.x += ((shifted ? -0.18 : -0.79) - pillowNorthRef.current.position.x) * blend;
      pillowNorthRef.current.position.y += ((shifted ? 0.72 : 0.68) - pillowNorthRef.current.position.y) * blend;
      pillowNorthRef.current.rotation.y += ((shifted ? 0.48 : 0.06) - pillowNorthRef.current.rotation.y) * blend;
      pillowNorthRef.current.rotation.z += ((shifted ? -0.05 : 0.24) - pillowNorthRef.current.rotation.z) * blend;
    }
    if (pillowSouthRef.current) {
      const shifted = Boolean(open.pillow_south);
      pillowSouthRef.current.position.x += ((shifted ? -0.16 : -0.79) - pillowSouthRef.current.position.x) * blend;
      pillowSouthRef.current.position.y += ((shifted ? 0.72 : 0.68) - pillowSouthRef.current.position.y) * blend;
      pillowSouthRef.current.rotation.y += ((shifted ? -0.52 : -0.07) - pillowSouthRef.current.rotation.y) * blend;
      pillowSouthRef.current.rotation.z += ((shifted ? -0.04 : 0.24) - pillowSouthRef.current.rotation.z) * blend;
    }
    if (pillowAccentRef.current) {
      const shifted = Boolean(open.pillow_accent);
      pillowAccentRef.current.position.x += ((shifted ? 0.08 : -0.58) - pillowAccentRef.current.position.x) * blend;
      pillowAccentRef.current.position.z += ((shifted ? -0.42 : 0.02) - pillowAccentRef.current.position.z) * blend;
      pillowAccentRef.current.rotation.z += ((shifted ? 1.15 : 0.38) - pillowAccentRef.current.rotation.z) * blend;
    }
  });

  return (
    <group name="bed" position={position} rotation={rotation}>
      {/* Four chunky corner legs */}
      {[
        [-1.06, 0.16, -0.76],
        [-1.06, 0.16, 0.76],
        [1.06, 0.16, -0.76],
        [1.06, 0.16, 0.76],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} material={mats.walnut} castShadow receiveShadow>
          <cylinderGeometry args={[0.055, 0.042, 0.32, 6]} />
        </mesh>
      ))}

      {/* Main walnut frame rails */}
      <mesh position={[0, 0.31, 0]} material={mats.walnut} castShadow receiveShadow>
        <boxGeometry args={[2.22, 0.16, 1.66]} />
      </mesh>

      {/* Headboard (-X side) */}
      <group position={[-1.06, 0, 0]}>
        <mesh position={[0, 0.68, -0.77]} material={mats.walnut} castShadow receiveShadow>
          <boxGeometry args={[0.1, 1.12, 0.12]} />
        </mesh>
        <mesh position={[0, 0.68, 0.77]} material={mats.walnut} castShadow receiveShadow>
          <boxGeometry args={[0.1, 1.12, 0.12]} />
        </mesh>
        <mesh position={[0, 1.24, 0]} material={mats.walnutLight} castShadow receiveShadow>
          <boxGeometry args={[0.12, 0.09, 1.68]} />
        </mesh>
        <mesh position={[0, 0.52, 0]} material={mats.walnut} castShadow receiveShadow>
          <boxGeometry args={[0.06, 0.24, 1.48]} />
        </mesh>
        {[-0.58, -0.35, -0.12, 0.12, 0.35, 0.58].map((sz, i) => (
          <mesh key={i} position={[0, 0.9, sz]} material={mats.walnutLight} castShadow>
            <boxGeometry args={[0.045, 0.6, 0.09]} />
          </mesh>
        ))}
      </group>

      {/* Footboard */}
      <mesh position={[1.07, 0.42, 0]} material={mats.walnutLight} castShadow receiveShadow>
        <boxGeometry args={[0.09, 0.28, 1.66]} />
      </mesh>

      {/* Cream mattress */}
      <mesh position={[-0.01, 0.48, 0]} material={mats.pillowCream} castShadow receiveShadow>
        <boxGeometry args={[2.06, 0.24, 1.54]} />
      </mesh>

      {/* Cozy teal duvet */}
      <group position={[0.2, 0.56, 0]}>
        <mesh material={mats.duvetTeal} castShadow receiveShadow>
          <boxGeometry args={[1.64, 0.2, 1.6]} />
        </mesh>
        <mesh position={[0.06, 0.1, -0.34]} scale={[1.0, 0.18, 0.5]} material={mats.duvetTeal} receiveShadow>
          <boxGeometry args={[1.45, 0.4, 0.85]} />
        </mesh>
        <mesh position={[-0.02, 0.11, 0.32]} scale={[1.0, 0.18, 0.52]} material={mats.duvetTeal} receiveShadow>
          <boxGeometry args={[1.42, 0.4, 0.82]} />
        </mesh>
        <mesh position={[0.02, -0.06, -0.8]} material={mats.duvetTeal} castShadow>
          <boxGeometry args={[1.62, 0.24, 0.06]} />
        </mesh>
        <mesh position={[0.02, -0.06, 0.8]} material={mats.duvetTeal} castShadow>
          <boxGeometry args={[1.62, 0.24, 0.06]} />
        </mesh>
      </group>

      {/* Folded cream top sheet */}
      <mesh
        position={[-0.56, 0.625, 0]}
        rotation={[0, 0, 0.05]}
        material={mats.duvetTrim}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.28, 0.12, 1.63]} />
      </mesh>

      {/* Knitted terracotta throw blanket */}
      <group position={[0.74, 0.64, 0.06]} rotation={[0, 0.04, 0]}>
        <mesh material={mats.throwTerracotta} castShadow receiveShadow>
          <boxGeometry args={[0.52, 0.085, 1.64]} />
        </mesh>
        <mesh position={[0, -0.18, 0.82]} material={mats.throwTerracotta} castShadow>
          <boxGeometry args={[0.5, 0.38, 0.05]} />
        </mesh>
        <mesh position={[0, -0.18, -0.82]} material={mats.throwTerracotta} castShadow>
          <boxGeometry args={[0.5, 0.38, 0.05]} />
        </mesh>
      </group>

      {/* Interactive movable sleeping pillows (shift aside to reveal spots underneath!) */}
      <mesh
        ref={pillowNorthRef}
        position={[-0.79, 0.68, -0.4]}
        rotation={[0, 0.06, 0.24]}
        scale={[0.62, 0.34, 1.0]}
        material={mats.pillowCream}
        castShadow
        receiveShadow
        userData={{ fixtureId: 'pillow_north' }}
      >
        <dodecahedronGeometry args={[0.35, 1]} />
      </mesh>
      <mesh
        ref={pillowSouthRef}
        position={[-0.79, 0.68, 0.4]}
        rotation={[0, -0.07, 0.24]}
        scale={[0.62, 0.34, 1.0]}
        material={mats.pillowCream}
        castShadow
        receiveShadow
        userData={{ fixtureId: 'pillow_south' }}
      >
        <dodecahedronGeometry args={[0.35, 1]} />
      </mesh>

      {/* Interactive movable mustard accent cushion */}
      <mesh
        ref={pillowAccentRef}
        position={[-0.58, 0.72, 0.02]}
        rotation={[0.04, 0.12, 0.38]}
        scale={[0.42, 0.56, 0.72]}
        material={mats.pillowMustard}
        castShadow
        receiveShadow
        userData={{ fixtureId: 'pillow_accent' }}
      >
        <dodecahedronGeometry args={[0.28, 0]} />
      </mesh>

      {/* Cozy pair of house slippers beside the bed */}
      <group position={[0.18, 0, 1.04]} rotation={[0, -0.22, 0]}>
        {[0, 0.18].map((ox, i) => (
          <group key={i} position={[ox, 0.03, i * 0.06]}>
            <mesh scale={[0.75, 0.42, 1.35]} material={mats.slipperNavy} castShadow>
              <dodecahedronGeometry args={[0.095, 0]} />
            </mesh>
            <mesh position={[0, 0.015, -0.02]} material={mats.pillowCream}>
              <boxGeometry args={[0.1, 0.04, 0.1]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Solid physics collider matching mattress/duvet top (Y = 0.66) */}
      <RigidBody type="fixed" colliders={false} name="bed_collider">
        <CuboidCollider args={[1.12, 0.33, 0.84]} position={[0, 0.33, 0]} />
        <CuboidCollider args={[0.09, 0.64, 0.84]} position={[-1.06, 0.64, 0]} />
      </RigidBody>
    </group>
  );
}
