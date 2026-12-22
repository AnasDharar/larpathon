import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { getSharedMaterials } from './materials';

/**
 * Bright sunlit Outside Front Yard / Garden connected to the Living Hall Front Door!
 * X: [-4.5, +6.5], Z: [12.42, 17.6].
 * Features wooden porch deck, stepping stones, garden bench, patio table,
 * low-poly trees & bushes, and a surrounding white picket fence.
 */
export function OutsideYard() {
  const mats = useMemo(() => getSharedMaterials(), []);

  const minX = -4.5;
  const maxX = 6.5;
  const minZ = 12.42;
  const maxZ = 17.6;
  const midX = (minX + maxX) * 0.5;
  const midZ = (minZ + maxZ) * 0.5;
  const w = maxX - minX;
  const d = maxZ - minZ;

  return (
    <group name="outside_yard">
      {/* Bright outdoor sunlight bounce so the yard feels airy & distinct from indoors */}
      <pointLight position={[1.5, 6.5, 15.2]} color="#FFF5DC" intensity={11} distance={20} decay={1.2} />

      {/* Lush stylized low-poly grass lawn */}
      <mesh position={[midX, -0.025, midZ]} receiveShadow>
        <boxGeometry args={[w + 4, 0.05, d + 4]} />
        <meshStandardMaterial color="#7FA867" roughness={0.94} />
      </mesh>

      {/* Wooden front porch deck right outside the Front Door */}
      <mesh position={[1.65, 0.02, 12.95]} material={mats.oak} receiveShadow>
        <boxGeometry args={[2.8, 0.04, 1.1]} />
      </mesh>

      {/* Stone stepping path across the lawn */}
      {[13.9, 14.7, 15.5, 16.3].map((sz, i) => (
        <mesh
          key={i}
          position={[1.65 + (i % 2 === 0 ? -0.1 : 0.1), 0.015, sz]}
          material={mats.ceramicCream}
          receiveShadow
        >
          <cylinderGeometry args={[0.32, 0.34, 0.03, 7]} />
        </mesh>
      ))}

      {/* Wooden garden bench (West side of yard, seat top strictly Y = 0.46) */}
      <group position={[-1.4, 0, 14.6]}>
        <mesh position={[0, 0.23, 0]} material={mats.oakLight} castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.06, 0.56]} />
        </mesh>
        <mesh position={[0, 0.62, 0.24]} rotation={[0.15, 0, 0]} material={mats.oakLight} castShadow>
          <boxGeometry args={[1.6, 0.42, 0.06]} />
        </mesh>
        {[-0.65, 0.65].map((lx) => (
          <mesh key={lx} position={[lx, 0.22, 0]} material={mats.walnut}>
            <boxGeometry args={[0.08, 0.44, 0.52]} />
          </mesh>
        ))}
      </group>

      {/* Small outdoor patio table (East side of yard, top strictly Y = 0.72) */}
      <group position={[4.1, 0, 14.5]}>
        <mesh position={[0, 0.35, 0]} material={mats.walnut}>
          <cylinderGeometry args={[0.055, 0.075, 0.7, 8]} />
        </mesh>
        <mesh position={[0, 0.7, 0]} material={mats.paintedCream} castShadow receiveShadow>
          <cylinderGeometry args={[0.56, 0.56, 0.04, 12]} />
        </mesh>
        {/* Terracotta pot on patio table */}
        <mesh position={[0.25, 0.8, -0.18]} material={mats.terracottaPot} castShadow>
          <cylinderGeometry args={[0.075, 0.06, 0.16, 8]} />
        </mesh>
        <mesh position={[0.25, 0.91, -0.18]} material={mats.plantBright}>
          <dodecahedronGeometry args={[0.09, 0]} />
        </mesh>
      </group>

      {/* Stylized low-poly garden trees */}
      {[
        [-3.2, 16.2, 1.15],
        [5.2, 16.1, 0.95],
      ].map(([tx, tz, sc], idx) => (
        <group key={idx} position={[tx, 0, tz]} scale={sc}>
          <mesh position={[0, 0.85, 0]} material={mats.walnut} castShadow>
            <cylinderGeometry args={[0.14, 0.2, 1.7, 6]} />
          </mesh>
          <mesh position={[0, 2.15, 0]} material={mats.plantDeep} castShadow>
            <icosahedronGeometry args={[1.05, 0]} />
          </mesh>
          <mesh position={[0.55, 1.9, 0.35]} material={mats.plantMid}>
            <icosahedronGeometry args={[0.68, 0]} />
          </mesh>
          <mesh position={[-0.45, 2.35, -0.25]} material={mats.plantBright}>
            <icosahedronGeometry args={[0.58, 0]} />
          </mesh>
        </group>
      ))}

      {/* Rounded garden bushes along fence */}
      {[
        [-0.2, 16.9],
        [3.3, 16.9],
        [-3.5, 13.5],
        [5.6, 13.4],
      ].map(([bx, bz], i) => (
        <mesh key={i} position={[bx, 0.42, bz]} scale={[1.25, 0.82, 1.0]} material={mats.plantMid} castShadow>
          <dodecahedronGeometry args={[0.52, 0]} />
        </mesh>
      ))}

      {/* White wooden picket fence enclosing the entire yard */}
      <group>
        {/* South fence rail & pickets */}
        <mesh position={[midX, 0.55, maxZ]} material={mats.trimCream}>
          <boxGeometry args={[w, 0.08, 0.06]} />
        </mesh>
        {Array.from({ length: 24 }).map((_, i) => (
          <mesh key={`s-${i}`} position={[minX + 0.25 + i * 0.46, 0.5, maxZ]} material={mats.trimCream}>
            <boxGeometry args={[0.14, 1.0, 0.05]} />
          </mesh>
        ))}
        {/* West & East fence rails */}
        <mesh position={[minX, 0.5, midZ]} material={mats.trimCream}>
          <boxGeometry args={[0.08, 1.0, d]} />
        </mesh>
        <mesh position={[maxX, 0.5, midZ]} material={mats.trimCream}>
          <boxGeometry args={[0.08, 1.0, d]} />
        </mesh>
      </group>

      {/* Solid outdoor ground, fence perimeter & furniture colliders */}
      <RigidBody type="fixed" colliders={false} name="outside_yard_colliders">
        <CuboidCollider args={[w * 0.5 + 0.8, 0.25, d * 0.5 + 0.8]} position={[midX, -0.25, midZ]} />
        <CuboidCollider args={[w * 0.5 + 0.2, 1.2, 0.14]} position={[midX, 1.2, maxZ]} />
        <CuboidCollider args={[0.14, 1.2, d * 0.5 + 0.2]} position={[minX, 1.2, midZ]} />
        <CuboidCollider args={[0.14, 1.2, d * 0.5 + 0.2]} position={[maxX, 1.2, midZ]} />
        {/* Garden bench & patio table */}
        <CuboidCollider args={[0.8, 0.24, 0.28]} position={[-1.4, 0.24, 14.6]} />
        <CuboidCollider args={[0.56, 0.36, 0.56]} position={[4.1, 0.36, 14.5]} />
      </RigidBody>
    </group>
  );
}
