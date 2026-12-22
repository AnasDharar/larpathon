import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useFurnitureStore } from '../../../store/furnitureStore';
import { registerFixture, unregisterFixture } from '../../player/fixtureRegistry';
import { getSharedMaterials } from '../materials';

interface WardrobeProps {
  position: [number, number, number];
  rotation?: [number, number, number];
}

/**
 * Interactive hollow wooden wardrobe with swinging twin doors, interior hanging shirts,
 * brass rod, shoes, and a searchable interior shelf hiding real items.
 * Local front faces +Z.
 */
export function Wardrobe({ position, rotation = [0, 0, 0] }: WardrobeProps) {
  const mats = useMemo(() => getSharedMaterials(), []);
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);

  const w = 1.9;
  const h = 2.28;
  const d = 0.72;
  const doorW = w * 0.47;
  const doorH = h - 0.34;
  const doorY = 0.19 + doorH * 0.5;

  useEffect(() => {
    if (leftDoorRef.current) {
      registerFixture({
        fixtureId: 'wardrobe_door_left',
        meshGroup: leftDoorRef.current,
        soundKind: 'door',
      });
    }
    if (rightDoorRef.current) {
      registerFixture({
        fixtureId: 'wardrobe_door_right',
        meshGroup: rightDoorRef.current,
        soundKind: 'door',
      });
    }
    return () => {
      unregisterFixture('wardrobe_door_left');
      unregisterFixture('wardrobe_door_right');
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const blend = 1 - Math.exp(-8.5 * dt);
    const open = useFurnitureStore.getState().openFixtures;

    if (leftDoorRef.current) {
      const target = open.wardrobe_door_left ? -1.82 : 0;
      leftDoorRef.current.rotation.y += (target - leftDoorRef.current.rotation.y) * blend;
    }
    if (rightDoorRef.current) {
      const target = open.wardrobe_door_right ? 1.82 : 0;
      rightDoorRef.current.rotation.y += (target - rightDoorRef.current.rotation.y) * blend;
    }
  });

  const renderDoorPanel = (side: -1 | 1) => (
    <group position={[-side * (doorW * 0.5), 0, 0]}>
      {/* Door slab */}
      <mesh material={mats.oakLight} castShadow receiveShadow>
        <boxGeometry args={[doorW, doorH, 0.032]} />
      </mesh>
      {/* Upper recessed panel frame */}
      <mesh position={[0, 0.36, 0.018]} material={mats.oak}>
        <boxGeometry args={[doorW - 0.22, 0.92, 0.014]} />
      </mesh>
      <mesh position={[0, 0.36, 0.024]} material={mats.oakLight}>
        <boxGeometry args={[doorW - 0.3, 0.82, 0.01]} />
      </mesh>
      {/* Lower recessed panel frame */}
      <mesh position={[0, -0.52, 0.018]} material={mats.oak}>
        <boxGeometry args={[doorW - 0.22, 0.56, 0.014]} />
      </mesh>
      <mesh position={[0, -0.52, 0.024]} material={mats.oakLight}>
        <boxGeometry args={[doorW - 0.3, 0.46, 0.01]} />
      </mesh>
      {/* Brass vertical bar handle */}
      <group position={[-side * (doorW * 0.38), -0.05, 0.05]}>
        <mesh material={mats.brass}>
          <cylinderGeometry args={[0.014, 0.014, 0.24, 6]} />
        </mesh>
        <mesh position={[0, 0.09, -0.02]} rotation={[Math.PI / 2, 0, 0]} material={mats.brassDark}>
          <cylinderGeometry args={[0.01, 0.01, 0.04, 6]} />
        </mesh>
        <mesh position={[0, -0.09, -0.02]} rotation={[Math.PI / 2, 0, 0]} material={mats.brassDark}>
          <cylinderGeometry args={[0.01, 0.01, 0.04, 6]} />
        </mesh>
      </group>
    </group>
  );

  return (
    <group name="wardrobe" position={position} rotation={rotation}>
      {/* Plinth base */}
      <mesh position={[0, 0.075, 0.01]} material={mats.walnut} castShadow receiveShadow>
        <boxGeometry args={[w - 0.08, 0.15, d - 0.04]} />
      </mesh>

      {/* Hollow cabinet shell (back, left, right, bottom, top) */}
      <mesh position={[0, 1.16, -d * 0.5 + 0.03]} material={mats.walnut} receiveShadow>
        <boxGeometry args={[w, h - 0.25, 0.06]} />
      </mesh>
      <mesh position={[-w * 0.5 + 0.03, 1.16, 0]} material={mats.oak} castShadow receiveShadow>
        <boxGeometry args={[0.06, h - 0.25, d]} />
      </mesh>
      <mesh position={[w * 0.5 - 0.03, 1.16, 0]} material={mats.oak} castShadow receiveShadow>
        <boxGeometry args={[0.06, h - 0.25, d]} />
      </mesh>
      <mesh position={[0, 0.17, 0]} material={mats.walnutLight} receiveShadow>
        <boxGeometry args={[w - 0.04, 0.04, d - 0.02]} />
      </mesh>
      <mesh position={[0, h - 0.11, 0]} material={mats.oak} receiveShadow>
        <boxGeometry args={[w, 0.06, d]} />
      </mesh>

      {/* Interior searchable shelf (top surface strictly at Y = 0.742) */}
      <mesh position={[0, 0.72, -0.02]} material={mats.oakLight} receiveShadow>
        <boxGeometry args={[w - 0.12, 0.044, d - 0.1]} />
      </mesh>

      {/* Brass hanging rod & stylized shirts inside */}
      <mesh position={[0, 1.88, -0.04]} rotation={[0, 0, Math.PI / 2]} material={mats.brass}>
        <cylinderGeometry args={[0.018, 0.018, w - 0.14, 8]} />
      </mesh>
      {[
        { x: -0.58, mat: mats.duvetTeal, h: 0.72 },
        { x: -0.32, mat: mats.throwTerracotta, h: 0.68 },
        { x: 0.02, mat: mats.pillowMustard, h: 0.76 },
        { x: 0.32, mat: mats.sageCushion, h: 0.66 },
        { x: 0.58, mat: mats.ceramicBlue, h: 0.7 },
      ].map((shirt, idx) => (
        <group key={idx} position={[shirt.x, 1.84, -0.04]}>
          <mesh position={[0, -0.02, 0]} material={mats.brassDark}>
            <boxGeometry args={[0.02, 0.08, 0.02]} />
          </mesh>
          <mesh position={[0, -shirt.h * 0.5 - 0.04, 0]} material={shirt.mat} castShadow>
            <boxGeometry args={[0.14, shirt.h, 0.42]} />
          </mesh>
        </group>
      ))}

      {/* Cozy sneakers on the wardrobe floor */}
      {[-0.45, -0.22].map((sx, i) => (
        <mesh key={i} position={[sx, 0.25, 0.06]} scale={[0.8, 0.6, 1.4]} material={mats.slipperNavy}>
          <dodecahedronGeometry args={[0.1, 0]} />
        </mesh>
      ))}

      {/* Stepped crown molding on top */}
      <mesh position={[0, h - 0.055, 0.02]} material={mats.walnutLight} castShadow receiveShadow>
        <boxGeometry args={[w + 0.12, 0.11, d + 0.08]} />
      </mesh>

      {/* Left hinged interactive door */}
      <group
        ref={leftDoorRef}
        position={[-w * 0.5 + 0.03, doorY, d * 0.5 + 0.014]}
        userData={{ fixtureId: 'wardrobe_door_left' }}
      >
        {renderDoorPanel(-1)}
      </group>

      {/* Right hinged interactive door */}
      <group
        ref={rightDoorRef}
        position={[w * 0.5 - 0.03, doorY, d * 0.5 + 0.014]}
        userData={{ fixtureId: 'wardrobe_door_right' }}
      >
        {renderDoorPanel(1)}
      </group>

      {/* Cute storage boxes resting on top */}
      <group position={[-0.45, h, 0.04]}>
        <mesh position={[0, 0.12, 0]} material={mats.ceramicCream} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.24, 10]} />
        </mesh>
        <mesh position={[0, 0.24, 0]} material={mats.throwTerracotta}>
          <cylinderGeometry args={[0.255, 0.255, 0.055, 10]} />
        </mesh>
      </group>
      <group position={[0.42, h, -0.02]} rotation={[0, -0.18, 0]}>
        <mesh position={[0, 0.13, 0]} material={mats.sageCushion} castShadow>
          <boxGeometry args={[0.46, 0.26, 0.36]} />
        </mesh>
        <mesh position={[0, 0.27, 0]} material={mats.paintedCream}>
          <boxGeometry args={[0.48, 0.05, 0.38]} />
        </mesh>
      </group>

      {/* Solid perimeter collider blocking player while leaving interior shelf open */}
      <RigidBody type="fixed" colliders={false} name="wardrobe_collider">
        <CuboidCollider args={[w * 0.5, h * 0.5, 0.04]} position={[0, h * 0.5, -d * 0.5 + 0.03]} />
        <CuboidCollider args={[0.04, h * 0.5, d * 0.5]} position={[-w * 0.5 + 0.03, h * 0.5, 0]} />
        <CuboidCollider args={[0.04, h * 0.5, d * 0.5]} position={[w * 0.5 - 0.03, h * 0.5, 0]} />
        <CuboidCollider args={[w * 0.5 - 0.05, 0.022, d * 0.5 - 0.04]} position={[0, 0.72, -0.02]} />
        <CuboidCollider args={[w * 0.5, 0.09, d * 0.5]} position={[0, 0.09, 0]} />
      </RigidBody>
    </group>
  );
}
