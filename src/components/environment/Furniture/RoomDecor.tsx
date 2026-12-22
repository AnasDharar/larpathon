import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CuboidCollider, CylinderCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { createClockDialTexture, getSharedMaterials } from '../materials';
import { ROOM_CONFIG } from '../../game/GameConfig';
import { useFurnitureStore } from '../../../store/furnitureStore';
import { registerFixture, unregisterFixture } from '../../player/fixtureRegistry';
import { registerPushable, unregisterPushable } from '../../player/pushableRegistry';

/**
 * Layered woven low-poly area rug (flush with the floor, non-collidable).
 */
export function AreaRug() {
  const mats = useMemo(() => getSharedMaterials(), []);

  return (
    <group name="area_rug" position={[0.45, 0.006, -0.12]}>
      {/* Base cream rug */}
      <mesh material={mats.rugBase} receiveShadow>
        <boxGeometry args={[3.5, 0.014, 2.7]} />
      </mesh>
      {/* Inner terracotta border frame */}
      {[-1.18, 1.18].map((z, i) => (
        <mesh key={`h-${i}`} position={[0, 0.003, z]} material={mats.rugStripe} receiveShadow>
          <boxGeometry args={[3.26, 0.012, 0.14]} />
        </mesh>
      ))}
      {[-1.56, 1.56].map((x, i) => (
        <mesh key={`v-${i}`} position={[x, 0.003, 0]} material={mats.rugStripe} receiveShadow>
          <boxGeometry args={[0.14, 0.012, 2.22]} />
        </mesh>
      ))}
      {/* Center geometric diamond accents */}
      {[-0.85, 0, 0.85].map((dx, i) => (
        <mesh
          key={`d-${i}`}
          position={[dx, 0.004, 0]}
          rotation={[0, Math.PI / 4, 0]}
          material={i === 1 ? mats.rugGold : mats.rugAccent}
          receiveShadow
        >
          <boxGeometry args={[0.52, 0.012, 0.52]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Live-ticking round wooden wall clock using a procedural canvas dial texture.
 */
export function WallClock({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const mats = useMemo(() => getSharedMaterials(), []);
  const dialTexture = useMemo(() => createClockDialTexture(), []);

  useEffect(() => {
    return () => {
      dialTexture.dispose();
    };
  }, [dialTexture]);

  const secondHandRef = useRef<THREE.Group>(null);
  const minuteHandRef = useRef<THREE.Group>(null);
  const hourHandRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // Base stylized afternoon time: 3:10
    const sec = Math.floor(t) % 60;
    const min = 10 + t / 60;
    const hr = 3 + min / 60;
    if (secondHandRef.current) secondHandRef.current.rotation.z = -(sec / 60) * Math.PI * 2;
    if (minuteHandRef.current) minuteHandRef.current.rotation.z = -(min / 60) * Math.PI * 2;
    if (hourHandRef.current) hourHandRef.current.rotation.z = -(hr / 12) * Math.PI * 2;
  });

  return (
    <group name="wall_clock" position={position} rotation={rotation}>
      {/* Wooden outer rim */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.walnut} castShadow>
        <cylinderGeometry args={[0.3, 0.31, 0.065, 18]} />
      </mesh>
      {/* Subtle brass inner bezel */}
      <mesh position={[0, 0, 0.025]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
        <torusGeometry args={[0.265, 0.014, 6, 18]} />
      </mesh>
      {/* Clock face */}
      <mesh position={[0, 0, 0.034]}>
        <circleGeometry args={[0.262, 18]} />
        <meshStandardMaterial map={dialTexture} roughness={0.68} />
      </mesh>
      {/* Hour hand */}
      <group ref={hourHandRef} position={[0, 0, 0.042]}>
        <mesh position={[0, 0.065, 0]} material={mats.clockHand}>
          <boxGeometry args={[0.018, 0.14, 0.008]} />
        </mesh>
      </group>
      {/* Minute hand */}
      <group ref={minuteHandRef} position={[0, 0, 0.048]}>
        <mesh position={[0, 0.092, 0]} material={mats.clockHand}>
          <boxGeometry args={[0.012, 0.195, 0.008]} />
        </mesh>
      </group>
      {/* Second hand */}
      <group ref={secondHandRef} position={[0, 0, 0.053]}>
        <mesh position={[0, 0.09, 0]} material={mats.clockSecond}>
          <boxGeometry args={[0.006, 0.22, 0.006]} />
        </mesh>
      </group>
      {/* Brass center pin */}
      <mesh position={[0, 0, 0.056]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
        <cylinderGeometry args={[0.018, 0.018, 0.016, 8]} />
      </mesh>
    </group>
  );
}

/**
 * Stylized low-poly potted monstera / leafy houseplant.
 */
export function PottedPlant({
  position,
  scale = 1,
  withCollider = true,
}: {
  position: [number, number, number];
  scale?: number;
  withCollider?: boolean;
}) {
  const mats = useMemo(() => getSharedMaterials(), []);
  const bodyRef = useRef<RapierRigidBody>(null);
  const pushId = `potted_plant_${position[0].toFixed(1)}_${position[2].toFixed(1)}`;

  useEffect(() => {
    if (!withCollider || !bodyRef.current) return;
    registerPushable({
      id: pushId,
      body: bodyRef.current,
      radius: 0.25 * scale,
      tipOffsetY: 0.38 * scale,
      strength: 0.52,
      soundKind: 'ceramic',
    });
    return () => {
      unregisterPushable(pushId);
    };
  }, [withCollider, pushId, scale]);

  const leaves = useMemo(
    () => [
      { angle: 0.2, tilt: 0.48, h: 0.68, size: 0.22, mat: 'plantDeep' as const },
      { angle: 1.1, tilt: 0.62, h: 0.56, size: 0.2, mat: 'plantMid' as const },
      { angle: 2.05, tilt: 0.42, h: 0.74, size: 0.23, mat: 'plantBright' as const },
      { angle: 2.95, tilt: 0.58, h: 0.52, size: 0.19, mat: 'plantDeep' as const },
      { angle: 3.9, tilt: 0.45, h: 0.66, size: 0.21, mat: 'plantMid' as const },
      { angle: 4.95, tilt: 0.56, h: 0.6, size: 0.2, mat: 'plantBright' as const },
      { angle: 5.7, tilt: 0.3, h: 0.82, size: 0.18, mat: 'plantBright' as const },
    ],
    [],
  );

  const visual = (
    <>
      <mesh position={[0, 0.09, 0]} material={mats.walnut} castShadow>
        <boxGeometry args={[0.04, 0.18, 0.34]} />
      </mesh>
      <mesh position={[0, 0.09, 0]} material={mats.walnut} castShadow>
        <boxGeometry args={[0.34, 0.18, 0.04]} />
      </mesh>
      <mesh position={[0, 0.28, 0]} material={mats.terracottaPot} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.135, 0.34, 9]} />
      </mesh>
      <mesh position={[0, 0.44, 0]} material={mats.terracottaPot} castShadow>
        <cylinderGeometry args={[0.205, 0.195, 0.055, 9]} />
      </mesh>
      <mesh position={[0, 0.425, 0]} material={mats.soil}>
        <cylinderGeometry args={[0.175, 0.17, 0.04, 8]} />
      </mesh>
      {leaves.map((leaf, idx) => (
        <group key={idx} position={[0, 0.43, 0]} rotation={[0, leaf.angle, 0]}>
          <mesh position={[0, leaf.h * 0.45, 0.08]} rotation={[leaf.tilt * 0.55, 0, 0]} material={mats.plantDeep}>
            <cylinderGeometry args={[0.01, 0.016, leaf.h, 5]} />
          </mesh>
          <mesh
            position={[0, leaf.h * 0.78, 0.22]}
            rotation={[leaf.tilt + 0.35, 0, 0]}
            scale={[0.85, 0.14, 1.25]}
            material={mats[leaf.mat]}
            castShadow
          >
            <dodecahedronGeometry args={[leaf.size, 0]} />
          </mesh>
        </group>
      ))}
    </>
  );

  if (!withCollider) {
    return (
      <group name="potted_plant" position={position} scale={scale}>
        {visual}
      </group>
    );
  }

  return (
    <RigidBody
      ref={bodyRef}
      name="potted_plant"
      type="dynamic"
      position={position}
      colliders={false}
      mass={5.5}
      linearDamping={2.8}
      angularDamping={2.4}
      restitution={0.05}
      friction={0.92}
    >
      <CylinderCollider args={[0.38 * scale, 0.22 * scale]} position={[0, 0.38 * scale, 0]} />
      <group scale={scale}>{visual}</group>
    </RigidBody>
  );
}

/**
 * Cozy wooden storage chest / upholstered bench with an interactive hinged cushion lid
 * that lifts open to reveal a hollow storage compartment inside!
 */
export function StorageBench({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const mats = useMemo(() => getSharedMaterials(), []);
  const lidRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (lidRef.current) {
      registerFixture({
        fixtureId: 'bench_lid',
        meshGroup: lidRef.current,
        soundKind: 'lid',
      });
    }
    return () => {
      unregisterFixture('bench_lid');
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!lidRef.current) return;
    const isOpen = Boolean(useFurnitureStore.getState().openFixtures.bench_lid);
    const targetRotX = isOpen ? -1.25 : 0;
    const blend = 1 - Math.exp(-9 * dt);
    lidRef.current.rotation.x += (targetRotX - lidRef.current.rotation.x) * blend;
  });

  return (
    <group name="storage_bench" position={position} rotation={rotation}>
      {/* Wooden legs */}
      {[
        [-0.48, 0.07, -0.18],
        [0.48, 0.07, -0.18],
        [-0.48, 0.07, 0.18],
        [0.48, 0.07, 0.18],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} material={mats.walnut} castShadow>
          <cylinderGeometry args={[0.032, 0.024, 0.14, 6]} />
        </mesh>
      ))}
      {/* Hollow oak chest body (bottom + 4 side walls) */}
      <mesh position={[0, 0.145, 0]} material={mats.walnut} receiveShadow>
        <boxGeometry args={[1.14, 0.05, 0.48]} />
      </mesh>
      <mesh position={[0, 0.28, -0.22]} material={mats.oak} castShadow receiveShadow>
        <boxGeometry args={[1.14, 0.32, 0.04]} />
      </mesh>
      <mesh position={[0, 0.28, 0.22]} material={mats.oak} castShadow receiveShadow>
        <boxGeometry args={[1.14, 0.32, 0.04]} />
      </mesh>
      <mesh position={[-0.55, 0.28, 0]} material={mats.oak} castShadow receiveShadow>
        <boxGeometry args={[0.04, 0.32, 0.48]} />
      </mesh>
      <mesh position={[0.55, 0.28, 0]} material={mats.oak} castShadow receiveShadow>
        <boxGeometry args={[0.04, 0.32, 0.48]} />
      </mesh>
      {/* Front decorative panel & brass latch */}
      <mesh position={[0, 0.28, 0.248]} material={mats.paintedCream} receiveShadow>
        <boxGeometry args={[0.98, 0.2, 0.018]} />
      </mesh>
      <mesh position={[0, 0.37, 0.258]} material={mats.brass}>
        <boxGeometry args={[0.07, 0.04, 0.016]} />
      </mesh>
      {/* Folded spare blanket tucked on one corner inside */}
      <mesh position={[0.3, 0.22, -0.02]} material={mats.throwTerracotta} receiveShadow>
        <boxGeometry args={[0.36, 0.1, 0.32]} />
      </mesh>

      {/* Interactive hinged sage cushion lid */}
      <group ref={lidRef} position={[0, 0.44, -0.23]} userData={{ fixtureId: 'bench_lid' }}>
        <mesh position={[0, 0.035, 0.23]} material={mats.sageCushion} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.085, 0.46]} />
        </mesh>
        <mesh
          position={[-0.36, 0.16, 0.18]}
          rotation={[-0.18, 0.3, -0.22]}
          scale={[0.8, 0.85, 0.42]}
          material={mats.pillowMustard}
          castShadow
        >
          <dodecahedronGeometry args={[0.19, 0]} />
        </mesh>
      </group>

      {/* Solid perimeter collider blocking player while leaving interior floor searchable */}
      <RigidBody type="fixed" colliders={false} name="storage_bench_collider">
        <CuboidCollider args={[0.56, 0.17, 0.23]} position={[0, 0.17, 0]} />
      </RigidBody>
    </group>
  );
}

/**
 * Tall top-heavy dynamic brass & walnut floor lamp — wobbles and tips right over
 * when you clumsily walk into it in the dark!
 */
export function FloorLamp({ position }: { position: [number, number, number] }) {
  const mats = useMemo(() => getSharedMaterials(), []);
  const bodyRef = useRef<RapierRigidBody>(null);

  useEffect(() => {
    if (!bodyRef.current) return;
    registerPushable({
      id: 'floor_lamp',
      body: bodyRef.current,
      radius: 0.23,
      tipOffsetY: 0.85,
      strength: 0.36,
      soundKind: 'metal',
    });
    return () => {
      unregisterPushable('floor_lamp');
    };
  }, []);

  return (
    <RigidBody
      ref={bodyRef}
      name="floor_lamp"
      type="dynamic"
      position={position}
      colliders={false}
      mass={4.5}
      linearDamping={2.6}
      angularDamping={2.0}
      restitution={0.06}
      friction={0.9}
    >
      <CylinderCollider args={[0.8, 0.21]} position={[0, 0.8, 0]} />
      <mesh position={[0, 0.025, 0]} material={mats.walnut} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.21, 0.05, 10]} />
      </mesh>
      <mesh position={[0, 0.78, 0]} material={mats.brass} castShadow>
        <cylinderGeometry args={[0.018, 0.024, 1.5, 8]} />
      </mesh>
      <mesh position={[0, 0.55, 0]} material={mats.oak}>
        <cylinderGeometry args={[0.028, 0.028, 0.32, 8]} />
      </mesh>
      <mesh position={[0, 1.56, 0]} material={mats.lampShade} castShadow>
        <cylinderGeometry args={[0.19, 0.24, 0.28, 10, 1, false]} />
      </mesh>
    </RigidBody>
  );
}

/**
 * Wall art frames, floating desk shelf, and cozy cork pinboard.
 */
export function WallArtAndShelves() {
  const mats = useMemo(() => getSharedMaterials(), []);

  return (
    <group name="wall_art">
      {/* Geometric sunset poster framed above the bed (West wall X = -3.99) */}
      <group position={[-3.98, 2.02, -1.65]} rotation={[0, Math.PI / 2, 0]}>
        <mesh material={mats.walnut} castShadow>
          <boxGeometry args={[1.08, 0.76, 0.045]} />
        </mesh>
        <mesh position={[0, 0, 0.026]}>
          <planeGeometry args={[0.96, 0.64]} />
          <meshStandardMaterial color="#F7E4C3" roughness={0.85} />
        </mesh>
        {/* Minimalist sun & rolling hills blocks */}
        <mesh position={[0, 0.06, 0.029]}>
          <circleGeometry args={[0.14, 14]} />
          <meshStandardMaterial color="#D9744A" roughness={0.85} />
        </mesh>
        <mesh position={[-0.18, -0.14, 0.031]}>
          <boxGeometry args={[0.58, 0.28, 0.006]} />
          <meshStandardMaterial color="#5D7D82" roughness={0.9} />
        </mesh>
        <mesh position={[0.2, -0.18, 0.033]}>
          <boxGeometry args={[0.52, 0.24, 0.006]} />
          <meshStandardMaterial color="#3E5C63" roughness={0.9} />
        </mesh>
      </group>

      {/* Cozy cork pinboard above the study desk (West wall X = -3.98) */}
      <group position={[-3.98, 1.48, 1.56]} rotation={[0, Math.PI / 2, 0]}>
        <mesh material={mats.oak} castShadow>
          <boxGeometry args={[1.18, 0.62, 0.04]} />
        </mesh>
        <mesh position={[0, 0, 0.022]} material={mats.cork}>
          <boxGeometry args={[1.08, 0.52, 0.015]} />
        </mesh>
        {/* Pinned colorful reminder notes */}
        <mesh position={[-0.32, 0.06, 0.033]} rotation={[0, 0, 0.08]} material={mats.paper}>
          <boxGeometry args={[0.2, 0.22, 0.005]} />
        </mesh>
        <mesh position={[-0.04, -0.02, 0.033]} rotation={[0, 0, -0.1]} material={mats.pillowMustard}>
          <boxGeometry args={[0.16, 0.16, 0.005]} />
        </mesh>
        <mesh position={[0.24, 0.08, 0.033]} rotation={[0, 0, 0.05]} material={mats.ceramicBlue}>
          <boxGeometry args={[0.22, 0.16, 0.005]} />
        </mesh>
        <mesh position={[0.32, -0.12, 0.033]} rotation={[0, 0, -0.16]} material={mats.throwTerracotta}>
          <boxGeometry args={[0.14, 0.12, 0.005]} />
        </mesh>
      </group>

      {/* Floating wooden shelf above pinboard */}
      <group position={[-3.86, 2.08, 1.56]} rotation={[0, Math.PI / 2, 0]}>
        <mesh material={mats.oakLight} castShadow receiveShadow>
          <boxGeometry args={[1.28, 0.045, 0.24]} />
        </mesh>
        {/* Brass L-brackets */}
        {[-0.44, 0.44].map((bx) => (
          <mesh key={bx} position={[bx, -0.06, -0.07]} material={mats.brassDark}>
            <boxGeometry args={[0.025, 0.1, 0.1]} />
          </mesh>
        ))}
        {/* Tiny books on floating shelf */}
        <mesh position={[-0.36, 0.13, 0]} material={mats.books[0]} castShadow>
          <boxGeometry args={[0.055, 0.22, 0.16]} />
        </mesh>
        <mesh position={[-0.29, 0.145, 0]} material={mats.books[2]} castShadow>
          <boxGeometry args={[0.06, 0.25, 0.17]} />
        </mesh>
        <mesh position={[-0.21, 0.12, 0]} rotation={[0, 0, -0.22]} material={mats.books[6]} castShadow>
          <boxGeometry args={[0.05, 0.2, 0.16]} />
        </mesh>
        {/* Small ceramic vase */}
        <mesh position={[0.34, 0.11, 0]} material={mats.ceramicCream} castShadow>
          <cylinderGeometry args={[0.045, 0.065, 0.18, 8]} />
        </mesh>
      </group>

      {/* Small botanical framed print on the South wall left of the door */}
      <group position={[-0.78, 1.72, ROOM_CONFIG.halfDepth - 0.015]} rotation={[0, Math.PI, 0]}>
        <mesh material={mats.walnutLight} castShadow>
          <boxGeometry args={[0.64, 0.82, 0.04]} />
        </mesh>
        <mesh position={[0, 0, 0.023]} material={mats.paintedCream}>
          <planeGeometry args={[0.54, 0.72]} />
        </mesh>
        {/* Stylized sage leaf motif */}
        <mesh position={[0, -0.04, 0.027]} scale={[0.7, 1.2, 1]} material={mats.plantMid}>
          <circleGeometry args={[0.16, 7]} />
        </mesh>
        <mesh position={[0.09, 0.12, 0.029]} rotation={[0, 0, -0.5]} scale={[0.55, 0.9, 1]} material={mats.plantDeep}>
          <circleGeometry args={[0.1, 6]} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Subtle warm dust motes drifting through the afternoon sunbeam from the North window.
 * Rendered as a single low-cost Points draw call.
 */
export function SunbeamDustMotes() {
  const pointsRef = useRef<THREE.Points>(null);

  const { geometry, basePositions } = useMemo(() => {
    const count = 42;
    const positions = new Float32Array(count * 3);
    const base = new Float32Array(count * 3);

    const hash = (n: number) => {
      const s = Math.sin(n * 91.7 + 14.3) * 43758.5453;
      return s - Math.floor(s);
    };

    for (let i = 0; i < count; i++) {
      const x = -0.7 + hash(i * 3 + 1) * 2.3;
      const y = 0.6 + hash(i * 3 + 2) * 2.1;
      const z = -3.1 + hash(i * 3 + 3) * 2.6;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      base[i * 3] = x;
      base[i * 3 + 1] = y;
      base[i * 3 + 2] = z;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, basePositions: base };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame(({ clock }) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const t = clock.getElapsedTime();
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < attr.count; i++) {
      arr[i * 3] = basePositions[i * 3] + Math.sin(t * 0.25 + i) * 0.08;
      arr[i * 3 + 1] = basePositions[i * 3 + 1] + Math.sin(t * 0.35 + i * 1.7) * 0.1;
      arr[i * 3 + 2] = basePositions[i * 3 + 2] + Math.cos(t * 0.22 + i * 1.3) * 0.07;
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry} name="sunbeam_dust_motes">
      <pointsMaterial
        color="#FFF5D6"
        size={0.032}
        transparent
        opacity={0.55}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}
