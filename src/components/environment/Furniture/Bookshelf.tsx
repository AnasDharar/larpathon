import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { getSharedMaterials } from '../materials';

interface BookshelfProps {
  position: [number, number, number];
  rotation?: [number, number, number];
}

interface BookSpec {
  x: number;
  w: number;
  h: number;
  d: number;
  colorIdx: number;
  tilt?: number;
}

const SHELF_BOOKS: BookSpec[][] = [
  // Bottom shelf
  [
    { x: -0.44, w: 0.055, h: 0.28, d: 0.22, colorIdx: 0 },
    { x: -0.37, w: 0.065, h: 0.31, d: 0.23, colorIdx: 1 },
    { x: -0.3, w: 0.05, h: 0.25, d: 0.21, colorIdx: 2 },
    { x: -0.23, w: 0.06, h: 0.29, d: 0.22, colorIdx: 5 },
    { x: -0.15, w: 0.052, h: 0.27, d: 0.22, colorIdx: 6, tilt: -0.26 },
    { x: 0.25, w: 0.065, h: 0.29, d: 0.22, colorIdx: 4 },
    { x: 0.32, w: 0.05, h: 0.26, d: 0.21, colorIdx: 3 },
    { x: 0.39, w: 0.062, h: 0.3, d: 0.23, colorIdx: 7 },
    { x: 0.46, w: 0.052, h: 0.27, d: 0.22, colorIdx: 2 },
  ],
  // Second shelf
  [
    { x: -0.42, w: 0.058, h: 0.26, d: 0.21, colorIdx: 6 },
    { x: -0.35, w: 0.052, h: 0.24, d: 0.2, colorIdx: 5 },
    { x: -0.28, w: 0.064, h: 0.29, d: 0.22, colorIdx: 0 },
    { x: -0.2, w: 0.055, h: 0.26, d: 0.21, colorIdx: 3 },
    { x: -0.13, w: 0.06, h: 0.27, d: 0.21, colorIdx: 7 },
    { x: -0.05, w: 0.048, h: 0.23, d: 0.2, colorIdx: 1, tilt: -0.22 },
  ],
  // Third shelf
  [
    { x: 0.14, w: 0.058, h: 0.27, d: 0.21, colorIdx: 2 },
    { x: 0.21, w: 0.05, h: 0.23, d: 0.2, colorIdx: 0 },
    { x: 0.28, w: 0.064, h: 0.28, d: 0.22, colorIdx: 1 },
    { x: 0.36, w: 0.054, h: 0.25, d: 0.21, colorIdx: 5 },
    { x: 0.43, w: 0.06, h: 0.29, d: 0.22, colorIdx: 4 },
  ],
  // Top inner shelf
  [
    { x: -0.44, w: 0.055, h: 0.26, d: 0.21, colorIdx: 3 },
    { x: -0.37, w: 0.062, h: 0.29, d: 0.22, colorIdx: 7 },
    { x: -0.3, w: 0.052, h: 0.24, d: 0.2, colorIdx: 6 },
    { x: -0.22, w: 0.056, h: 0.27, d: 0.21, colorIdx: 2 },
    { x: -0.15, w: 0.05, h: 0.25, d: 0.21, colorIdx: 0 },
    { x: 0.36, w: 0.06, h: 0.28, d: 0.22, colorIdx: 1 },
    { x: 0.43, w: 0.055, h: 0.26, d: 0.21, colorIdx: 5 },
  ],
];

/**
 * Tall stylized wooden bookcase filled with varied books, ceramic vase,
 * trailing succulent, and a quirky little wooden duck figurine.
 * Local front faces +Z.
 */
export function Bookshelf({ position, rotation = [0, 0, 0] }: BookshelfProps) {
  const mats = useMemo(() => getSharedMaterials(), []);

  const w = 1.24;
  const h = 2.02;
  const d = 0.42;
  const shelfYs = [0.16, 0.62, 1.08, 1.54, 1.98];

  return (
    <group name="bookshelf" position={position} rotation={rotation}>
      {/* Side panels */}
      {[-w * 0.5 + 0.03, w * 0.5 - 0.03].map((sx, i) => (
        <mesh key={i} position={[sx, h * 0.5, 0]} material={mats.oak} castShadow receiveShadow>
          <boxGeometry args={[0.06, h, d]} />
        </mesh>
      ))}

      {/* Back panel */}
      <mesh position={[0, h * 0.5, -d * 0.5 + 0.015]} material={mats.walnut} receiveShadow>
        <boxGeometry args={[w - 0.04, h - 0.04, 0.03]} />
      </mesh>

      {/* Bottom kickplate */}
      <mesh position={[0, 0.075, 0.01]} material={mats.walnut} receiveShadow>
        <boxGeometry args={[w - 0.04, 0.15, d - 0.04]} />
      </mesh>

      {/* Shelves */}
      {shelfYs.map((sy, i) => (
        <mesh key={i} position={[0, sy, 0]} material={mats.oakLight} castShadow receiveShadow>
          <boxGeometry args={[w + (i === shelfYs.length - 1 ? 0.06 : -0.04), 0.045, d + (i === shelfYs.length - 1 ? 0.04 : 0)]} />
        </mesh>
      ))}

      {/* Books placed on each shelf */}
      {SHELF_BOOKS.map((books, shelfIdx) => {
        const baseY = shelfYs[shelfIdx] + 0.022;
        return (
          <group key={shelfIdx}>
            {books.map((b, bi) => (
              <mesh
                key={bi}
                position={[b.x, baseY + b.h * 0.5, 0.03]}
                rotation={[0, 0, b.tilt ?? 0]}
                material={mats.books[b.colorIdx]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[b.w, b.h, b.d]} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Ceramic vase on shelf 2 */}
      <group position={[0.32, shelfYs[1] + 0.022, 0.03]}>
        <mesh position={[0, 0.11, 0]} material={mats.ceramicBlue} castShadow>
          <cylinderGeometry args={[0.055, 0.085, 0.22, 8]} />
        </mesh>
        <mesh position={[0, 0.24, 0]} material={mats.ceramicBlue}>
          <cylinderGeometry args={[0.042, 0.055, 0.06, 8]} />
        </mesh>
      </group>

      {/* Small potted plant on shelf 3 */}
      <group position={[-0.28, shelfYs[2] + 0.022, 0.04]}>
        <mesh position={[0, 0.065, 0]} material={mats.terracottaPot} castShadow>
          <cylinderGeometry args={[0.068, 0.052, 0.13, 8]} />
        </mesh>
        <mesh position={[0, 0.17, 0]} material={mats.plantMid} castShadow>
          <dodecahedronGeometry args={[0.082, 0]} />
        </mesh>
        <mesh position={[0.05, 0.19, 0.04]} material={mats.plantBright}>
          <dodecahedronGeometry args={[0.05, 0]} />
        </mesh>
      </group>

      {/* Decorative globe / stacked boxes on very top of bookshelf */}
      <group position={[-0.28, shelfYs[4] + 0.022, 0.02]}>
        <mesh position={[0, 0.08, 0]} material={mats.books[2]} castShadow>
          <boxGeometry args={[0.32, 0.16, 0.26]} />
        </mesh>
      </group>

      {/* Open-shelf colliders so items can rest cleanly inside shelves while blocking player */}
      <RigidBody type="fixed" colliders={false} name="bookshelf_collider">
        {/* Back panel & side walls */}
        <CuboidCollider args={[w * 0.5, h * 0.5, 0.025]} position={[0, h * 0.5, -d * 0.5 + 0.02]} />
        <CuboidCollider args={[0.035, h * 0.5, d * 0.5]} position={[-w * 0.5 + 0.03, h * 0.5, 0]} />
        <CuboidCollider args={[0.035, h * 0.5, d * 0.5]} position={[w * 0.5 - 0.03, h * 0.5, 0]} />
        {/* Individual shelf slabs matching visual tops (shelfY + 0.0225) */}
        {shelfYs.map((sy, i) => (
          <CuboidCollider
            key={`shelf-col-${i}`}
            args={[w * 0.5 - 0.02, 0.0225, d * 0.5]}
            position={[0, sy, 0]}
          />
        ))}
        {/* Solid kickplate blocker */}
        <CuboidCollider args={[w * 0.5 - 0.02, 0.075, d * 0.5 - 0.02]} position={[0, 0.075, 0]} />
      </RigidBody>
    </group>
  );
}
