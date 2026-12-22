import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useFurnitureStore } from '../../../store/furnitureStore';
import { registerFixture, unregisterFixture } from '../../player/fixtureRegistry';
import { getSharedMaterials } from '../materials';

interface DeskProps {
  position: [number, number, number];
  rotation?: [number, number, number];
}

/**
 * Stylized low-poly study desk with interactive sliding top & bottom drawers,
 * articulated brass lamp, open notebook, pencil cup, books, and mug.
 * Local front (where chair sits) faces +Z.
 */
export function Desk({ position, rotation = [0, 0, 0] }: DeskProps) {
  const mats = useMemo(() => getSharedMaterials(), []);
  const topDrawerRef = useRef<THREE.Group>(null);
  const bottomDrawerRef = useRef<THREE.Group>(null);

  const w = 1.62;
  const h = 0.76;
  const d = 0.78;
  const cabX = w * 0.5 - 0.27;
  const cabD = d - 0.08;

  useEffect(() => {
    if (topDrawerRef.current) {
      registerFixture({
        fixtureId: 'desk_drawer_top',
        meshGroup: topDrawerRef.current,
        soundKind: 'drawer',
      });
    }
    if (bottomDrawerRef.current) {
      registerFixture({
        fixtureId: 'desk_drawer_bottom',
        meshGroup: bottomDrawerRef.current,
        soundKind: 'drawer',
      });
    }
    return () => {
      unregisterFixture('desk_drawer_top');
      unregisterFixture('desk_drawer_bottom');
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const blend = 1 - Math.exp(-10 * dt);
    const open = useFurnitureStore.getState().openFixtures;

    if (topDrawerRef.current) {
      const targetZ = open.desk_drawer_top ? 0.28 : 0;
      topDrawerRef.current.position.z += (targetZ - topDrawerRef.current.position.z) * blend;
    }
    if (bottomDrawerRef.current) {
      const targetZ = open.desk_drawer_bottom ? 0.28 : 0;
      bottomDrawerRef.current.position.z += (targetZ - bottomDrawerRef.current.position.z) * blend;
    }
  });

  const renderDrawer = (ref: React.RefObject<THREE.Group | null>, y: number, fixtureId: string) => (
    <group ref={ref} position={[0, y, 0]} userData={{ fixtureId }}>
      {/* Drawer floor */}
      <mesh position={[0, -0.09, 0.02]} material={mats.oak} receiveShadow>
        <boxGeometry args={[0.37, 0.024, cabD - 0.14]} />
      </mesh>
      {/* Side & back walls */}
      <mesh position={[-0.175, -0.015, 0.02]} material={mats.oakLight}>
        <boxGeometry args={[0.022, 0.15, cabD - 0.14]} />
      </mesh>
      <mesh position={[0.175, -0.015, 0.02]} material={mats.oakLight}>
        <boxGeometry args={[0.022, 0.15, cabD - 0.14]} />
      </mesh>
      <mesh position={[0, -0.015, -(cabD - 0.14) * 0.5 + 0.02]} material={mats.oakLight}>
        <boxGeometry args={[0.37, 0.15, 0.022]} />
      </mesh>
      {/* Cream front face & brass handle */}
      <mesh position={[0, 0, cabD * 0.5 + 0.012]} material={mats.paintedCream} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.23, 0.024]} />
      </mesh>
      <mesh position={[0, 0, cabD * 0.5 + 0.04]} rotation={[0, 0, Math.PI / 2]} material={mats.brass}>
        <cylinderGeometry args={[0.01, 0.01, 0.11, 6]} />
      </mesh>
    </group>
  );

  return (
    <group name="study_desk" position={position} rotation={rotation}>
      {/* Tabletop */}
      <mesh position={[0, h, 0]} material={mats.oakLight} castShadow receiveShadow>
        <boxGeometry args={[w, 0.06, d]} />
      </mesh>
      {/* Underside apron rail */}
      <mesh position={[0, h - 0.065, -0.02]} material={mats.oak} castShadow>
        <boxGeometry args={[w - 0.14, 0.08, d - 0.14]} />
      </mesh>

      {/* Left splayed legs */}
      {[-0.27, 0.27].map((lz, i) => (
        <mesh
          key={i}
          position={[-w * 0.5 + 0.14, (h - 0.03) * 0.5, lz]}
          rotation={[i === 0 ? 0.05 : -0.05, 0, 0.06]}
          material={mats.walnut}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.032, 0.02, h - 0.02, 6]} />
        </mesh>
      ))}

      {/* Hollow right side drawer cabinet */}
      <group position={[cabX, 0.4, 0]}>
        <mesh position={[-0.21, 0, 0]} material={mats.walnutLight} castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.66, cabD]} />
        </mesh>
        <mesh position={[0.21, 0, 0]} material={mats.walnutLight} castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.66, cabD]} />
        </mesh>
        <mesh position={[0, 0, -cabD * 0.5 + 0.02]} material={mats.walnut} receiveShadow>
          <boxGeometry args={[0.46, 0.66, 0.04]} />
        </mesh>
        <mesh position={[0, -0.31, 0]} material={mats.walnut} receiveShadow>
          <boxGeometry args={[0.46, 0.04, cabD]} />
        </mesh>
        <mesh position={[0, 0.31, 0]} material={mats.walnutLight} receiveShadow>
          <boxGeometry args={[0.46, 0.04, cabD]} />
        </mesh>

        {/* Interactive sliding top & bottom drawers */}
        {renderDrawer(topDrawerRef, 0.14, 'desk_drawer_top')}
        {renderDrawer(bottomDrawerRef, -0.15, 'desk_drawer_bottom')}

        {/* Cabinet feet */}
        {[-0.17, 0.17].map((fx) =>
          [-0.26, 0.26].map((fz) => (
            <mesh key={`${fx}-${fz}`} position={[fx, -0.365, fz]} material={mats.walnut}>
              <cylinderGeometry args={[0.022, 0.018, 0.07, 6]} />
            </mesh>
          )),
        )}
      </group>

      {/* --- Desk storytelling props --- */}
      <group position={[-0.56, h + 0.03, -0.18]} rotation={[0, 0.6, 0]}>
        <mesh position={[0, 0.02, 0]} material={mats.brassDark} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 0.04, 10]} />
        </mesh>
        <mesh position={[0, 0.19, -0.04]} rotation={[-0.22, 0, 0]} material={mats.brass}>
          <cylinderGeometry args={[0.012, 0.014, 0.34, 6]} />
        </mesh>
        <mesh position={[0, 0.37, 0.05]} rotation={[0.58, 0, 0]} material={mats.brass}>
          <cylinderGeometry args={[0.01, 0.012, 0.28, 6]} />
        </mesh>
        <mesh position={[0, 0.39, 0.16]} rotation={[0.45, 0, 0]} material={mats.pendantShade} castShadow>
          <coneGeometry args={[0.11, 0.16, 8, 1, true]} />
        </mesh>
        <mesh position={[0, 0.35, 0.18]} material={mats.bulbGlow}>
          <sphereGeometry args={[0.032, 6, 6]} />
        </mesh>
      </group>

      <group position={[-0.08, h + 0.035, 0.06]} rotation={[0, 0.08, 0]}>
        <mesh material={mats.books[0]} castShadow>
          <boxGeometry args={[0.38, 0.018, 0.26]} />
        </mesh>
        <mesh position={[-0.09, 0.013, 0]} rotation={[0, 0, 0.04]} material={mats.paper}>
          <boxGeometry args={[0.175, 0.012, 0.24]} />
        </mesh>
        <mesh position={[0.09, 0.013, 0]} rotation={[0, 0, -0.04]} material={mats.paper}>
          <boxGeometry args={[0.175, 0.012, 0.24]} />
        </mesh>
        <mesh position={[0.1, 0.025, 0.05]} rotation={[Math.PI / 2, 0, 0.42]} material={mats.pillowMustard}>
          <cylinderGeometry args={[0.007, 0.007, 0.18, 6]} />
        </mesh>
      </group>

      <group position={[0.24, h + 0.03, -0.18]}>
        <mesh position={[0, 0.065, 0]} material={mats.ceramicBlue} castShadow>
          <cylinderGeometry args={[0.052, 0.046, 0.13, 8]} />
        </mesh>
        <mesh position={[-0.016, 0.145, 0.01]} rotation={[0.12, 0, 0.18]} material={mats.pillowMustard}>
          <cylinderGeometry args={[0.008, 0.008, 0.14, 5]} />
        </mesh>
        <mesh position={[0.018, 0.15, -0.012]} rotation={[-0.1, 0, -0.16]} material={mats.throwTerracotta}>
          <cylinderGeometry args={[0.008, 0.008, 0.15, 5]} />
        </mesh>
        <mesh position={[0.0, 0.14, 0.018]} rotation={[0.2, 0, -0.05]} material={mats.plantMid}>
          <cylinderGeometry args={[0.007, 0.007, 0.13, 5]} />
        </mesh>
      </group>

      <group position={[0.38, h + 0.03, 0.14]}>
        <mesh position={[0, 0.008, 0]} material={mats.walnut}>
          <cylinderGeometry args={[0.064, 0.064, 0.016, 8]} />
        </mesh>
        <mesh position={[0, 0.06, 0]} material={mats.ceramicOchre} castShadow>
          <cylinderGeometry args={[0.046, 0.04, 0.095, 8]} />
        </mesh>
      </group>

      <group position={[0.56, h + 0.03, -0.14]} rotation={[0, -0.22, 0]}>
        <mesh position={[0, 0.025, 0]} material={mats.books[3]} castShadow>
          <boxGeometry args={[0.26, 0.05, 0.19]} />
        </mesh>
        <mesh position={[0.01, 0.072, 0.01]} rotation={[0, 0.18, 0]} material={mats.books[4]} castShadow>
          <boxGeometry args={[0.23, 0.044, 0.17]} />
        </mesh>
      </group>

      {/* Solid desk collider matching visual tabletop top (Y = 0.79) */}
      <RigidBody type="fixed" colliders={false} name="desk_collider">
        <CuboidCollider args={[w * 0.5, (h + 0.03) * 0.5, d * 0.5]} position={[0, (h + 0.03) * 0.5, 0]} />
      </RigidBody>
    </group>
  );
}
