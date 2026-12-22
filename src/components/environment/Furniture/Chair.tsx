import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { registerPushable, unregisterPushable } from '../../player/pushableRegistry';
import { getSharedMaterials } from '../materials';

interface ChairProps {
  position: [number, number, number];
  rotation?: [number, number, number];
}

/**
 * Dynamic physics-enabled stylized wooden desk chair.
 * Bumping into it slides, spins, and tips it realistically across the oak floor!
 */
export function Chair({ position, rotation = [0, 0, 0] }: ChairProps) {
  const mats = useMemo(() => getSharedMaterials(), []);
  const bodyRef = useRef<RapierRigidBody>(null);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    registerPushable({
      id: 'desk_chair',
      body,
      radius: 0.32,
      tipOffsetY: 0.42,
      strength: 0.72,
      soundKind: 'wood',
    });
    return () => {
      unregisterPushable('desk_chair');
    };
  }, []);

  return (
    <RigidBody
      ref={bodyRef}
      name="chair"
      type="dynamic"
      position={position}
      rotation={rotation}
      colliders={false}
      mass={6.5}
      linearDamping={2.8}
      angularDamping={2.4}
      restitution={0.05}
      friction={0.92}
    >
      {/* Splayed wooden legs */}
      {[
        [-0.2, 0.22, -0.2, 0.06, -0.06],
        [0.2, 0.22, -0.2, 0.06, 0.06],
        [-0.2, 0.22, 0.2, -0.07, -0.06],
        [0.2, 0.22, 0.2, -0.07, 0.06],
      ].map(([x, y, z, rx, rz], i) => (
        <mesh
          key={i}
          position={[x, y, z]}
          rotation={[rx, 0, rz]}
          material={mats.walnut}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.024, 0.017, 0.45, 6]} />
        </mesh>
      ))}

      {/* Wooden seat base */}
      <mesh position={[0, 0.45, 0]} material={mats.oak} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.045, 0.46]} />
      </mesh>

      {/* Soft sage seat cushion */}
      <mesh position={[0, 0.49, 0.01]} material={mats.sageCushion} castShadow receiveShadow>
        <boxGeometry args={[0.43, 0.045, 0.41]} />
      </mesh>

      {/* Backrest angled uprights (-Z side) */}
      {[-0.19, 0.19].map((bx, i) => (
        <mesh
          key={i}
          position={[bx, 0.69, -0.23]}
          rotation={[-0.12, 0, 0]}
          material={mats.walnut}
          castShadow
        >
          <boxGeometry args={[0.042, 0.48, 0.042]} />
        </mesh>
      ))}

      {/* Two backrest slats */}
      <mesh
        position={[0, 0.85, -0.25]}
        rotation={[-0.12, 0, 0]}
        material={mats.oakLight}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.44, 0.12, 0.036]} />
      </mesh>
      <mesh
        position={[0, 0.68, -0.225]}
        rotation={[-0.12, 0, 0]}
        material={mats.oakLight}
        castShadow
      >
        <boxGeometry args={[0.4, 0.065, 0.032]} />
      </mesh>

      {/* Balanced split collider (seat + backrest) so it tips realistically */}
      <CuboidCollider args={[0.24, 0.256, 0.23]} position={[0, 0.256, 0]} />
      <CuboidCollider args={[0.24, 0.21, 0.04]} position={[0, 0.72, -0.23]} />
    </RigidBody>
  );
}
