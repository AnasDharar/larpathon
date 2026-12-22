import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useGameStore } from '../../store/gameStore';
import { useFurnitureStore } from '../../store/furnitureStore';
import { useTaskStore } from '../../store/taskStore';
import { registerFixture, unregisterFixture } from '../player/fixtureRegistry';
import { getSharedMaterials } from './materials';

/**
 * Connected stylized low-poly Bathroom (Level 2: The Bathroom Incident).
 * X: [-3.8, -0.42], Z: [3.72, 6.95].
 * Includes checkered tile floor, swinging bathroom door, hinged mirror cabinet,
 * running faucet urgent task, shower shelf (where glasses got hidden!), and toilet.
 */
export function Bathroom() {
  const mats = useMemo(() => getSharedMaterials(), []);
  const showCeiling = useGameStore((s) => s.showCeiling);
  const tileRef = useRef<THREE.InstancedMesh>(null);
  const doorPivotRef = useRef<THREE.Group>(null);
  const mirrorDoorRef = useRef<THREE.Group>(null);
  const toiletLidRef = useRef<THREE.Group>(null);
  const faucetRef = useRef<THREE.Group>(null);
  const waterStreamRef = useRef<THREE.Mesh>(null);

  const isDoorOpen = useFurnitureStore((s) => Boolean(s.openFixtures.bathroom_door));
  const isTapTaskActive = useTaskStore((s) => s.activeTask?.id === 'turn_off_tap');

  const minX = -3.8;
  const maxX = -0.42;
  const minZ = 3.72;
  const maxZ = 6.95;
  const midX = (minX + maxX) * 0.5;
  const midZ = (minZ + maxZ) * 0.5;
  const w = maxX - minX;
  const d = maxZ - minZ;
  const h = 3.2;

  // Checkered tile floor (1 draw call!)
  const tiles = useMemo(() => {
    const size = 0.42;
    const cols = Math.ceil(w / size);
    const rows = Math.ceil(d / size);
    const items: { matrix: THREE.Matrix4; color: THREE.Color }[] = [];
    const dummy = new THREE.Object3D();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        dummy.position.set(minX + (c + 0.5) * size, -0.015, minZ + (r + 0.5) * size);
        dummy.scale.set(size - 0.012, 0.03, size - 0.012);
        dummy.updateMatrix();
        items.push({
          matrix: dummy.matrix.clone(),
          color: new THREE.Color((r + c) % 2 === 0 ? '#EAECE4' : '#B9CEC7'),
        });
      }
    }
    return items;
  }, [w, d, minX, minZ]);

  useLayoutEffect(() => {
    if (!tileRef.current) return;
    tiles.forEach((tile, i) => {
      tileRef.current!.setMatrixAt(i, tile.matrix);
      tileRef.current!.setColorAt(i, tile.color);
    });
    tileRef.current.instanceMatrix.needsUpdate = true;
    if (tileRef.current.instanceColor) tileRef.current.instanceColor.needsUpdate = true;
  }, [tiles]);

  useEffect(() => {
    if (doorPivotRef.current) {
      registerFixture({
        fixtureId: 'bathroom_door',
        meshGroup: doorPivotRef.current,
        soundKind: 'door',
      });
    }
    if (mirrorDoorRef.current) {
      registerFixture({
        fixtureId: 'bathroom_mirror_door',
        meshGroup: mirrorDoorRef.current,
        soundKind: 'door',
      });
    }
    if (toiletLidRef.current) {
      registerFixture({
        fixtureId: 'toilet_lid',
        meshGroup: toiletLidRef.current,
        soundKind: 'lid',
      });
    }
    if (faucetRef.current) {
      registerFixture({
        fixtureId: 'bathroom_faucet',
        meshGroup: faucetRef.current,
        soundKind: 'drawer',
      });
    }
    return () => {
      unregisterFixture('bathroom_door');
      unregisterFixture('bathroom_mirror_door');
      unregisterFixture('toilet_lid');
      unregisterFixture('bathroom_faucet');
    };
  }, []);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const blend = 1 - Math.exp(-8.5 * dt);
    const open = useFurnitureStore.getState().openFixtures;

    if (doorPivotRef.current) {
      const target = open.bathroom_door ? 1.55 : 0;
      doorPivotRef.current.rotation.y += (target - doorPivotRef.current.rotation.y) * blend;
    }
    if (mirrorDoorRef.current) {
      const target = open.bathroom_mirror_door ? -1.65 : 0;
      mirrorDoorRef.current.rotation.y += (target - mirrorDoorRef.current.rotation.y) * blend;
    }
    if (toiletLidRef.current) {
      const target = open.toilet_lid ? -1.45 : 0;
      toiletLidRef.current.rotation.x += (target - toiletLidRef.current.rotation.x) * blend;
    }
    if (waterStreamRef.current) {
      waterStreamRef.current.visible = isTapTaskActive;
      if (isTapTaskActive) {
        const s = 0.85 + Math.sin(clock.getElapsedTime() * 18) * 0.15;
        waterStreamRef.current.scale.set(s, 1, s);
      }
    }
  });

  return (
    <group name="bathroom">
      {/* Checkered tile floor */}
      <instancedMesh ref={tileRef} args={[undefined, undefined, tiles.length]} receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.55} />
      </instancedMesh>

      {/* Ceiling & cool fresh light */}
      {showCeiling && (
        <mesh position={[midX, h + 0.08, midZ]} material={mats.ceiling}>
          <boxGeometry args={[w + 0.4, 0.16, d + 0.4]} />
        </mesh>
      )}
      <pointLight
        position={[midX, h - 0.35, midZ]}
        color="#EBF7FC"
        intensity={4.2}
        distance={7.5}
        decay={2}
      />

      {/* West bathroom wall */}
      <mesh position={[minX - 0.11, h * 0.5, midZ]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[0.22, h, d + 0.44]} />
      </mesh>
      <mesh position={[minX + 0.006, 0.65, midZ]} receiveShadow>
        <boxGeometry args={[0.012, 1.3, d]} />
        <meshStandardMaterial color="#CFE0DC" roughness={0.5} />
      </mesh>

      {/* South bathroom wall with frosted daylight window */}
      <mesh position={[midX, h * 0.5, maxZ + 0.11]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[w + 0.44, h, 0.22]} />
      </mesh>
      <mesh position={[midX, 0.65, maxZ - 0.006]} receiveShadow>
        <boxGeometry args={[w, 1.3, 0.012]} />
        <meshStandardMaterial color="#CFE0DC" roughness={0.5} />
      </mesh>
      <mesh position={[midX, 2.05, maxZ - 0.01]}>
        <planeGeometry args={[1.3, 0.8]} />
        <meshBasicMaterial color="#DDF1FA" />
      </mesh>

      {/* Soft sage bath mat */}
      <mesh position={[-1.95, 0.012, 5.18]} material={mats.curtainSage} receiveShadow>
        <boxGeometry args={[0.92, 0.02, 0.58]} />
      </mesh>

      {/* Hinged bathroom door bridging East wall opening (Z: [4.65, 5.70]) */}
      <group position={[maxX + 0.11, 0, 5.175]}>
        {/* Contrasting dark walnut frame so the doorway reads clearly even with myopia blur */}
        <mesh position={[0, 1.13, -0.54]} material={mats.walnut}>
          <boxGeometry args={[0.25, 2.26, 0.06]} />
        </mesh>
        <mesh position={[0, 1.13, 0.54]} material={mats.walnut}>
          <boxGeometry args={[0.25, 2.26, 0.06]} />
        </mesh>
        <mesh position={[0, 2.26, 0]} material={mats.walnut}>
          <boxGeometry args={[0.25, 0.07, 1.14]} />
        </mesh>

        <group
          ref={doorPivotRef}
          position={[0, 0, -0.52]}
          userData={{ fixtureId: 'bathroom_door' }}
        >
          <mesh position={[0, 1.12, 0.52]} material={mats.walnutLight} castShadow receiveShadow>
            <boxGeometry args={[0.055, 2.24, 1.02]} />
          </mesh>
          {/* Decorative brown recessed panels on both hallway and bathroom faces */}
          <mesh position={[0.029, 1.56, 0.52]} material={mats.walnut} receiveShadow>
            <boxGeometry args={[0.014, 0.84, 0.72]} />
          </mesh>
          <mesh position={[-0.029, 1.56, 0.52]} material={mats.walnut} receiveShadow>
            <boxGeometry args={[0.014, 0.84, 0.72]} />
          </mesh>
          <mesh position={[0.029, 0.58, 0.52]} material={mats.walnut} receiveShadow>
            <boxGeometry args={[0.014, 0.66, 0.72]} />
          </mesh>
          <mesh position={[-0.029, 0.58, 0.52]} material={mats.walnut} receiveShadow>
            <boxGeometry args={[0.014, 0.66, 0.72]} />
          </mesh>
          <mesh position={[0.05, 0.98, 0.88]} material={mats.brass}>
            <sphereGeometry args={[0.034, 8, 8]} />
          </mesh>
          <mesh position={[-0.05, 0.98, 0.88]} material={mats.brass}>
            <sphereGeometry args={[0.034, 8, 8]} />
          </mesh>
        </group>
        {!isDoorOpen && (
          <RigidBody type="fixed" colliders={false} name="bathroom_door_collider">
            <CuboidCollider args={[0.08, 1.12, 0.52]} position={[0, 1.12, 0]} />
          </RigidBody>
        )}
      </group>

      {/* Vanity Sink & Interactive Mirror Cabinet (North bathroom wall) */}
      <group position={[-1.55, 0, minZ + 0.34]}>
        {/* Vanity base cabinet */}
        <mesh position={[0, 0.41, 0]} material={mats.paintedCream} castShadow receiveShadow>
          <boxGeometry args={[1.08, 0.82, 0.56]} />
        </mesh>
        {/* Countertop strictly at Y = 0.85 */}
        <mesh position={[0, 0.835, 0]} material={mats.ceramicCream} castShadow receiveShadow>
          <boxGeometry args={[1.14, 0.05, 0.6]} />
        </mesh>
        {/* Sink basin */}
        <mesh position={[0, 0.865, 0.02]}>
          <cylinderGeometry args={[0.21, 0.16, 0.04, 12]} />
          <meshStandardMaterial color="#D4E8EE" roughness={0.22} />
        </mesh>

        {/* Interactive Faucet (Urgent Task: turn off running tap!) */}
        <group
          ref={faucetRef}
          position={[0, 0.92, -0.18]}
          userData={{ fixtureId: 'bathroom_faucet' }}
        >
          <mesh material={mats.brass} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 0.14, 8]} />
          </mesh>
          <mesh position={[0, 0.075, 0.09]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
            <cylinderGeometry args={[0.02, 0.02, 0.18, 8]} />
          </mesh>
          {/* Running blue water stream when urgent task active */}
          <mesh ref={waterStreamRef} position={[0, -0.02, 0.17]} visible={false}>
            <cylinderGeometry args={[0.018, 0.024, 0.22, 8]} />
            <meshStandardMaterial
              color="#7FD3F5"
              emissive="#47B5E8"
              emissiveIntensity={0.9}
              transparent
              opacity={0.82}
            />
          </mesh>
          {isTapTaskActive && (
            <pointLight position={[0, 0.06, 0.18]} color="#7FD3F5" intensity={1.8} distance={3.2} decay={2} />
          )}
        </group>

        {/* Soap dispenser */}
        <mesh position={[0.38, 0.93, -0.1]} material={mats.ceramicBlue}>
          <cylinderGeometry args={[0.042, 0.048, 0.14, 8]} />
        </mesh>

        {/* Interactive hinged Mirror Cabinet above sink */}
        <group position={[0, 1.56, -0.18]}>
          {/* Cabinet backing */}
          <mesh position={[0, 0, -0.06]} material={mats.oak} receiveShadow>
            <boxGeometry args={[0.88, 0.72, 0.12]} />
          </mesh>
          {/* Interior shelf (top Y = 1.44 in world!) */}
          <mesh position={[0, -0.14, -0.02]} material={mats.oakLight}>
            <boxGeometry args={[0.82, 0.032, 0.18]} />
          </mesh>
          {/* Swinging mirror door */}
          <group
            ref={mirrorDoorRef}
            position={[-0.44, 0, 0.07]}
            userData={{ fixtureId: 'bathroom_mirror_door' }}
          >
            <mesh position={[0.44, 0, 0]} material={mats.oakLight} castShadow>
              <boxGeometry args={[0.88, 0.72, 0.032]} />
            </mesh>
            <mesh position={[0.44, 0, 0.02]}>
              <planeGeometry args={[0.76, 0.6]} />
              <meshStandardMaterial color="#D8EEF7" roughness={0.1} metalness={0.65} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Stylized Shower Corner + The Famous Shower Shelf (West/North corner) */}
      <group position={[-3.12, 0, 4.38]}>
        {/* Raised tiled shower tray */}
        <mesh position={[0, 0.05, 0]} material={mats.ceramicCream} receiveShadow>
          <boxGeometry args={[1.28, 0.1, 1.24]} />
        </mesh>
        {/* Brass showerhead */}
        <mesh position={[0, 2.0, -0.5]} rotation={[0.6, 0, 0]} material={mats.brass}>
          <cylinderGeometry args={[0.04, 0.09, 0.08, 10]} />
        </mesh>
        {/* Partial translucent shower curtain */}
        <mesh position={[0.58, 1.15, 0.25]} material={mats.curtainSage}>
          <boxGeometry args={[0.03, 2.05, 0.72]} />
        </mesh>
        {/* Signature Wooden/Ceramic Shower Shelf (strictly Y = 1.26 top!) */}
        <mesh position={[-0.1, 1.24, -0.44]} material={mats.oakLight} castShadow receiveShadow>
          <boxGeometry args={[0.76, 0.04, 0.26]} />
        </mesh>
        {/* Shampoo bottle */}
        <mesh position={[-0.3, 1.38, -0.44]} material={mats.throwTerracotta}>
          <cylinderGeometry args={[0.045, 0.05, 0.24, 8]} />
        </mesh>
      </group>

      {/* Stylized Porcelain Toilet with liftable lid (South-West corner) */}
      <group position={[-3.12, 0, 6.22]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.22, 0]} material={mats.ceramicCream} castShadow receiveShadow>
          <cylinderGeometry args={[0.18, 0.14, 0.44, 10]} />
        </mesh>
        <mesh position={[0, 0.56, -0.22]} material={mats.ceramicCream} castShadow>
          <boxGeometry args={[0.42, 0.56, 0.2]} />
        </mesh>
        <group
          ref={toiletLidRef}
          position={[0, 0.45, -0.1]}
          userData={{ fixtureId: 'toilet_lid' }}
        >
          <mesh position={[0, 0.02, 0.16]} material={mats.ceramicCream} castShadow>
            <cylinderGeometry args={[0.21, 0.21, 0.04, 12]} />
          </mesh>
        </group>
      </group>

      {/* Cute rubber ducky sitting near the vanity */}
      <mesh position={[-1.92, 0.895, minZ + 0.34]} scale={[1.1, 0.8, 0.9]} material={mats.pillowMustard}>
        <dodecahedronGeometry args={[0.05, 0]} />
      </mesh>

      {/* Bathroom solid physics colliders */}
      <RigidBody type="fixed" colliders={false} name="bathroom_colliders">
        <CuboidCollider args={[w * 0.5 + 0.5, 0.25, d * 0.5 + 0.5]} position={[midX, -0.25, midZ]} />
        <CuboidCollider args={[0.11, h * 0.5, d * 0.5 + 0.2]} position={[minX - 0.11, h * 0.5, midZ]} />
        <CuboidCollider args={[w * 0.5 + 0.2, h * 0.5, 0.11]} position={[midX, h * 0.5, maxZ + 0.11]} />
        {/* Vanity */}
        <CuboidCollider args={[0.56, 0.42, 0.3]} position={[-1.55, 0.42, minZ + 0.34]} />
        {/* Toilet */}
        <CuboidCollider args={[0.3, 0.42, 0.28]} position={[-3.12, 0.42, 6.22]} />
      </RigidBody>
    </group>
  );
}
