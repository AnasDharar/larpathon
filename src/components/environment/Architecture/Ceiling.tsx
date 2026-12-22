import { useMemo } from 'react';
import { ROOM_CONFIG } from '../../game/GameConfig';
import { useGameStore } from '../../../store/gameStore';
import { getSharedMaterials } from '../materials';

/**
 * Toggleable ceiling with decorative wooden cross-beams and a cozy pendant lamp.
 * Toggleable during development via `useGameStore.getState().toggleCeiling()`.
 */
export function Ceiling() {
  const showCeiling = useGameStore((s) => s.showCeiling);
  const mats = useMemo(() => getSharedMaterials(), []);
  const { width, depth, height, wallThickness } = ROOM_CONFIG;

  if (!showCeiling) return null;

  const beamZs = [-2.1, 0, 2.1];

  return (
    <group name="ceiling">
      {/* Main ceiling slab */}
      <mesh position={[0, height + 0.08, 0]} material={mats.ceiling} receiveShadow>
        <boxGeometry args={[width + wallThickness * 2, 0.16, depth + wallThickness * 2]} />
      </mesh>

      {/* Decorative timber cross-beams */}
      {beamZs.map((z) => (
        <mesh
          key={z}
          position={[0, height - 0.06, z]}
          material={mats.ceilingBeam}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[width, 0.12, 0.16]} />
        </mesh>
      ))}

      {/* Cozy hanging pendant dome lamp */}
      <group position={[0.25, height, -0.05]}>
        {/* Ceiling canopy */}
        <mesh position={[0, -0.03, 0]} material={mats.brassDark}>
          <cylinderGeometry args={[0.08, 0.1, 0.06, 12]} />
        </mesh>
        {/* Cord */}
        <mesh position={[0, -0.34, 0]} material={mats.ironDark}>
          <cylinderGeometry args={[0.012, 0.012, 0.6, 8]} />
        </mesh>
        {/* Brass socket collar */}
        <mesh position={[0, -0.62, 0]} material={mats.brass}>
          <cylinderGeometry args={[0.045, 0.065, 0.08, 10]} />
        </mesh>
        {/* Faceted terracotta dome shade */}
        <mesh position={[0, -0.74, 0]} material={mats.pendantShade} castShadow>
          <cylinderGeometry args={[0.08, 0.34, 0.24, 10, 1, true]} />
        </mesh>
        {/* Rim trim */}
        <mesh
          position={[0, -0.86, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={mats.brass}
        >
          <torusGeometry args={[0.34, 0.012, 6, 10]} />
        </mesh>
        {/* Glowing bulb inside */}
        <mesh position={[0, -0.78, 0]} material={mats.bulbGlow}>
          <sphereGeometry args={[0.075, 10, 8]} />
        </mesh>
      </group>
    </group>
  );
}
