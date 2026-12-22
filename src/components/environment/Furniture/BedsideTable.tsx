import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useFurnitureStore } from '../../../store/furnitureStore';
import { registerFixture, unregisterFixture } from '../../player/fixtureRegistry';
import { getSharedMaterials } from '../materials';

interface BedsideTableProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  variant: 'lamp' | 'clock';
}

/**
 * Mid-century stylized bedside table with splayed legs, tabletop props,
 * and a real sliding wooden drawer that reveals hidden items inside.
 */
export function BedsideTable({ position, rotation = [0, 0, 0], variant }: BedsideTableProps) {
  const mats = useMemo(() => getSharedMaterials(), []);
  const drawerRef = useRef<THREE.Group>(null);
  const fixtureId = `nightstand_${variant}_drawer`;

  useEffect(() => {
    if (drawerRef.current) {
      registerFixture({
        fixtureId,
        meshGroup: drawerRef.current,
        soundKind: 'drawer',
      });
    }
    return () => {
      unregisterFixture(fixtureId);
    };
  }, [fixtureId]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!drawerRef.current) return;
    const isOpen = Boolean(useFurnitureStore.getState().openFixtures[fixtureId]);
    const targetX = isOpen ? 0.28 : 0;
    const blend = 1 - Math.exp(-10 * dt);
    drawerRef.current.position.x += (targetX - drawerRef.current.position.x) * blend;
  });

  return (
    <group name={`bedside_table_${variant}`} position={position} rotation={rotation}>
      {/* Four slightly splayed walnut legs */}
      {[
        [-0.19, 0.14, -0.18, 0.08, -0.08],
        [0.19, 0.14, -0.18, 0.08, 0.08],
        [-0.19, 0.14, 0.18, -0.08, -0.08],
        [0.19, 0.14, 0.18, -0.08, 0.08],
      ].map(([x, y, z, rx, rz], i) => (
        <mesh
          key={i}
          position={[x, y, z]}
          rotation={[rx, 0, rz]}
          material={mats.walnut}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.028, 0.018, 0.3, 6]} />
        </mesh>
      ))}

      {/* Hollow cabinet shell (back, sides, bottom, leaving +X open for drawer) */}
      <mesh position={[-0.23, 0.42, 0]} material={mats.walnutLight} castShadow receiveShadow>
        <boxGeometry args={[0.04, 0.3, 0.48]} />
      </mesh>
      <mesh position={[0, 0.42, -0.22]} material={mats.walnutLight} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.3, 0.04]} />
      </mesh>
      <mesh position={[0, 0.42, 0.22]} material={mats.walnutLight} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.3, 0.04]} />
      </mesh>
      <mesh position={[0, 0.29, 0]} material={mats.walnut} receiveShadow>
        <boxGeometry args={[0.5, 0.04, 0.48]} />
      </mesh>

      {/* Interactive sliding drawer box */}
      <group ref={drawerRef} userData={{ fixtureId }}>
        {/* Drawer inner bottom */}
        <mesh position={[0.02, 0.33, 0]} material={mats.oak} receiveShadow>
          <boxGeometry args={[0.44, 0.025, 0.39]} />
        </mesh>
        {/* Drawer side walls */}
        <mesh position={[0.02, 0.4, -0.185]} material={mats.oakLight}>
          <boxGeometry args={[0.44, 0.14, 0.022]} />
        </mesh>
        <mesh position={[0.02, 0.4, 0.185]} material={mats.oakLight}>
          <boxGeometry args={[0.44, 0.14, 0.022]} />
        </mesh>
        <mesh position={[-0.19, 0.4, 0]} material={mats.oakLight}>
          <boxGeometry args={[0.022, 0.14, 0.39]} />
        </mesh>
        {/* Cream drawer front facing +X */}
        <mesh position={[0.252, 0.42, 0]} material={mats.paintedCream} castShadow receiveShadow>
          <boxGeometry args={[0.026, 0.22, 0.42]} />
        </mesh>
        {/* Brass drawer knob */}
        <mesh position={[0.28, 0.42, 0]} material={mats.brass}>
          <sphereGeometry args={[0.024, 8, 8]} />
        </mesh>
      </group>

      {/* Overhanging wooden tabletop */}
      <mesh position={[0, 0.59, 0]} material={mats.oak} castShadow receiveShadow>
        <boxGeometry args={[0.55, 0.045, 0.53]} />
      </mesh>

      {/* Tabletop props by variant */}
      {variant === 'lamp' ? (
        <group position={[-0.04, 0.612, -0.04]}>
          <mesh position={[0, 0.09, 0]} material={mats.ceramicBlue} castShadow>
            <cylinderGeometry args={[0.055, 0.095, 0.18, 8]} />
          </mesh>
          <mesh position={[0, 0.21, 0]} material={mats.brass}>
            <cylinderGeometry args={[0.015, 0.018, 0.08, 6]} />
          </mesh>
          <mesh position={[0, 0.32, 0]} material={mats.lampShade} castShadow>
            <cylinderGeometry args={[0.095, 0.16, 0.19, 8, 1, false]} />
          </mesh>
          <group position={[0.16, 0.045, 0.16]}>
            <mesh material={mats.ceramicCream} castShadow>
              <cylinderGeometry args={[0.042, 0.038, 0.09, 8]} />
            </mesh>
            <mesh position={[0.046, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.ceramicCream}>
              <torusGeometry args={[0.022, 0.008, 5, 8]} />
            </mesh>
          </group>
        </group>
      ) : (
        <group position={[0, 0.612, 0]}>
          <group position={[0.02, 0.1, -0.06]} rotation={[0, -0.35, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={mats.throwTerracotta} castShadow>
              <cylinderGeometry args={[0.075, 0.075, 0.055, 10]} />
            </mesh>
            <mesh position={[0.029, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.clockDial}>
              <circleGeometry args={[0.062, 10]} />
            </mesh>
            <mesh position={[0.032, 0.018, 0]} material={mats.clockHand}>
              <boxGeometry args={[0.004, 0.038, 0.008]} />
            </mesh>
            <mesh position={[0.032, 0.002, -0.016]} material={mats.clockHand}>
              <boxGeometry args={[0.004, 0.008, 0.03]} />
            </mesh>
            {[-0.058, 0.058].map((bz, i) => (
              <mesh key={i} position={[0, 0.082, bz]} rotation={[i === 0 ? -0.45 : 0.45, 0, 0]} material={mats.brass}>
                <sphereGeometry args={[0.032, 8, 6]} />
              </mesh>
            ))}
            {[-0.048, 0.048].map((bz, i) => (
              <mesh key={i} position={[0, -0.082, bz]} material={mats.brassDark}>
                <cylinderGeometry args={[0.012, 0.009, 0.035, 6]} />
              </mesh>
            ))}
          </group>

          <group position={[-0.06, 0.02, 0.12]} rotation={[0, 0.25, 0]}>
            <mesh material={mats.books[1]} castShadow>
              <boxGeometry args={[0.2, 0.038, 0.15]} />
            </mesh>
            <mesh position={[0.01, 0.035, -0.005]} rotation={[0, -0.22, 0]} material={mats.books[2]} castShadow>
              <boxGeometry args={[0.175, 0.032, 0.13]} />
            </mesh>
          </group>
        </group>
      )}

      {/* Simple box collider matching visual tabletop top (Y = 0.6125) */}
      <RigidBody type="fixed" colliders={false} name={`bedside_table_${variant}_collider`}>
        <CuboidCollider args={[0.275, 0.306, 0.265]} position={[0, 0.306, 0]} />
      </RigidBody>
    </group>
  );
}
