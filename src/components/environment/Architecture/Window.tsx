import { useEffect, useMemo } from 'react';
import { PALETTE, ROOM_CONFIG } from '../../game/GameConfig';
import { createSkyGradientTexture, getSharedMaterials } from '../materials';

/**
 * Stylized low-poly pleated curtain panel made from folded angled strips.
 */
function CurtainPanel({
  side,
  width,
  height,
}: {
  side: -1 | 1;
  width: number;
  height: number;
}) {
  const mats = useMemo(() => getSharedMaterials(), []);
  const folds = 5;
  const foldW = width / folds;

  return (
    <group position={[side * (ROOM_CONFIG.window.width * 0.5 + width * 0.18), 0, 0.14]}>
      {Array.from({ length: folds }).map((_, i) => {
        const x = -width * 0.5 + (i + 0.5) * foldW;
        const angle = (i % 2 === 0 ? 1 : -1) * 0.28;
        const z = (i % 2 === 0 ? 1 : -1) * 0.018;
        return (
          <mesh
            key={i}
            position={[x, 0, z]}
            rotation={[0, angle, 0]}
            material={mats.curtainMustard}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[foldW * 1.18, height, 0.025]} />
          </mesh>
        );
      })}
      {/* Subtle sage tie-back band slightly below mid height */}
      <mesh position={[side * 0.04, -height * 0.14, 0.018]} material={mats.curtainSage}>
        <boxGeometry args={[width * 0.96, 0.06, 0.08]} />
      </mesh>
    </group>
  );
}

/**
 * Recessed North window with wooden sill, mullions, pleated curtains, brass rod,
 * and a stylized low-poly sunlit backyard diorama outside so the view feels alive.
 */
export function Window() {
  const mats = useMemo(() => getSharedMaterials(), []);
  const skyTexture = useMemo(() => createSkyGradientTexture(), []);

  useEffect(() => {
    return () => {
      skyTexture.dispose();
    };
  }, [skyTexture]);

  const { halfDepth, wallThickness, window: win } = ROOM_CONFIG;
  const { centerX, width, bottomY, topY } = win;
  const h = topY - bottomY;
  const midY = bottomY + h * 0.5;
  const zWall = -halfDepth;

  return (
    <group name="window" position={[centerX, midY, zWall]}>
      {/* Deep recessed cream frame */}
      <mesh position={[-width * 0.5 + 0.03, 0, -wallThickness * 0.5]} material={mats.trimCream}>
        <boxGeometry args={[0.06, h, wallThickness + 0.04]} />
      </mesh>
      <mesh position={[width * 0.5 - 0.03, 0, -wallThickness * 0.5]} material={mats.trimCream}>
        <boxGeometry args={[0.06, h, wallThickness + 0.04]} />
      </mesh>
      <mesh position={[0, h * 0.5 - 0.03, -wallThickness * 0.5]} material={mats.trimCream}>
        <boxGeometry args={[width, 0.06, wallThickness + 0.04]} />
      </mesh>

      {/* Thick inviting wooden window sill projecting slightly inward */}
      <mesh
        position={[0, -h * 0.5 - 0.02, -wallThickness * 0.35 + 0.07]}
        material={mats.oakLight}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[width + 0.22, 0.065, wallThickness + 0.16]} />
      </mesh>

      {/* Exterior window casing trim */}
      <mesh position={[-width * 0.5 - 0.035, 0, 0.02]} material={mats.trimCream}>
        <boxGeometry args={[0.07, h + 0.08, 0.04]} />
      </mesh>
      <mesh position={[width * 0.5 + 0.035, 0, 0.02]} material={mats.trimCream}>
        <boxGeometry args={[0.07, h + 0.08, 0.04]} />
      </mesh>
      <mesh position={[0, h * 0.5 + 0.035, 0.02]} material={mats.trimCream}>
        <boxGeometry args={[width + 0.14, 0.07, 0.04]} />
      </mesh>

      {/* Window cross mullions (subtle, lets warm light pour through) */}
      <mesh position={[0, 0, -wallThickness * 0.65]} material={mats.trimCream} castShadow>
        <boxGeometry args={[0.045, h - 0.06, 0.045]} />
      </mesh>
      <mesh position={[0, 0.12, -wallThickness * 0.65]} material={mats.trimCream} castShadow>
        <boxGeometry args={[width - 0.06, 0.04, 0.04]} />
      </mesh>

      {/* Very subtle reflective pane */}
      <mesh position={[0, 0, -wallThickness * 0.72]} material={mats.glass}>
        <planeGeometry args={[width - 0.08, h - 0.08]} />
      </mesh>

      {/* Brass curtain rod & finials */}
      <group position={[0, h * 0.5 + 0.16, 0.14]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.brass}>
          <cylinderGeometry args={[0.018, 0.018, width + 0.92, 10]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * (width * 0.5 + 0.48), 0, 0]} material={mats.brass}>
              <sphereGeometry args={[0.038, 10, 8]} />
            </mesh>
            {/* Wall mounting brackets */}
            <mesh
              position={[s * (width * 0.5 + 0.25), 0, -0.07]}
              rotation={[Math.PI / 2, 0, 0]}
              material={mats.brassDark}
            >
              <cylinderGeometry args={[0.014, 0.014, 0.14, 6]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Pleated curtains on left and right */}
      <CurtainPanel side={-1} width={0.48} height={h + 0.45} />
      <CurtainPanel side={1} width={0.48} height={h + 0.45} />

      {/* Cute potted succulent resting on the sunny window sill */}
      <group position={[-0.78, -h * 0.5 + 0.015, 0.01]}>
        <mesh position={[0, 0.075, 0]} material={mats.terracottaPot} castShadow>
          <cylinderGeometry args={[0.072, 0.055, 0.15, 8]} />
        </mesh>
        <mesh position={[0, 0.15, 0]} material={mats.terracottaPot}>
          <cylinderGeometry args={[0.08, 0.074, 0.03, 8]} />
        </mesh>
        <mesh position={[0, 0.19, 0]} material={mats.plantMid} castShadow>
          <dodecahedronGeometry args={[0.075, 0]} />
        </mesh>
        <mesh position={[0.035, 0.22, 0.02]} material={mats.plantBright}>
          <dodecahedronGeometry args={[0.045, 0]} />
        </mesh>
      </group>

      {/* Outside sunlit low-poly garden & sky backdrop */}
      <group position={[0, 0, -3.8]}>
        {/* Sky gradient backdrop */}
        <mesh position={[0, 0.6, -2.5]}>
          <planeGeometry args={[14, 8]} />
          <meshBasicMaterial map={skyTexture} />
        </mesh>

        {/* Warm glowing afternoon sun disc */}
        <mesh position={[2.2, 2.2, -2.3]}>
          <circleGeometry args={[0.72, 18]} />
          <meshBasicMaterial color={PALETTE.sunGlow} />
        </mesh>

        {/* Soft low-poly clouds */}
        {[
          [-2.0, 1.9, -1.9, 1.0],
          [0.9, 2.15, -2.0, 0.78],
        ].map(([cx, cy, cz, sc], idx) => (
          <group key={idx} position={[cx, cy, cz]} scale={sc}>
            <mesh>
              <dodecahedronGeometry args={[0.38, 0]} />
              <meshBasicMaterial color={PALETTE.cloud} />
            </mesh>
            <mesh position={[0.36, -0.06, 0]}>
              <dodecahedronGeometry args={[0.28, 0]} />
              <meshBasicMaterial color={PALETTE.cloud} />
            </mesh>
            <mesh position={[-0.32, -0.08, 0]}>
              <dodecahedronGeometry args={[0.26, 0]} />
              <meshBasicMaterial color={PALETTE.cloud} />
            </mesh>
          </group>
        ))}

        {/* Far & near low-poly rolling hills */}
        <mesh position={[-1.4, -1.7, -1.6]}>
          <sphereGeometry args={[3.2, 10, 7]} />
          <meshBasicMaterial color={PALETTE.hillFar} />
        </mesh>
        <mesh position={[2.4, -1.85, -1.2]}>
          <sphereGeometry args={[2.8, 10, 7]} />
          <meshBasicMaterial color={PALETTE.hillNear} />
        </mesh>

        {/* Stylized garden tree visible out the right pane */}
        <group position={[1.55, -0.85, -0.35]}>
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.09, 0.14, 1.1, 6]} />
            <meshBasicMaterial color="#7B563B" />
          </mesh>
          <mesh position={[0, 1.45, 0]}>
            <icosahedronGeometry args={[0.72, 0]} />
            <meshBasicMaterial color={PALETTE.treeFoliage} />
          </mesh>
          <mesh position={[0.42, 1.2, 0.2]}>
            <icosahedronGeometry args={[0.46, 0]} />
            <meshBasicMaterial color="#76A45F" />
          </mesh>
        </group>

        {/* Cozy wooden picket fence silhouette */}
        <group position={[-0.2, -1.15, 0.4]}>
          {Array.from({ length: 14 }).map((_, i) => (
            <mesh key={i} position={[-2.6 + i * 0.42, 0, 0]}>
              <boxGeometry args={[0.16, 0.95, 0.05]} />
              <meshBasicMaterial color="#EDE0CA" />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
