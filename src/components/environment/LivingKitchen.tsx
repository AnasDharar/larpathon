import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CuboidCollider, CylinderCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { useGameStore } from '../../store/gameStore';
import { useFurnitureStore } from '../../store/furnitureStore';
import { useTaskStore } from '../../store/taskStore';
import { registerFixture, unregisterFixture } from '../player/fixtureRegistry';
import { registerPushable, unregisterPushable } from '../player/pushableRegistry';
import { getSharedMaterials } from './materials';

/**
 * Connected open-plan Living Hall (East) & Kitchen (West).
 * X: [-3.2, +5.8], Z: [7.02, 12.2].
 * Bridges Hallway (North doorway) → Outside Yard (South front door).
 */
export function LivingKitchen() {
  const mats = useMemo(() => getSharedMaterials(), []);
  const showCeiling = useGameStore((s) => s.showCeiling);
  const frontDoorRef = useRef<THREE.Group>(null);
  const stoveSwitchRef = useRef<THREE.Group>(null);
  const stoveLightRef = useRef<THREE.PointLight>(null);
  const stoolRef = useRef<RapierRigidBody>(null);
  const poufRef = useRef<RapierRigidBody>(null);

  const isFrontDoorOpen = useFurnitureStore((s) => Boolean(s.openFixtures.front_door));
  const isStoveTaskActive = useTaskStore((s) => s.activeTask?.id === 'turn_off_stove');

  const minX = -3.2;
  const maxX = 5.8;
  const minZ = 7.02;
  const maxZ = 12.2;
  const midX = (minX + maxX) * 0.5;
  const midZ = (minZ + maxZ) * 0.5;
  const w = maxX - minX;
  const d = maxZ - minZ;
  const h = 3.2;

  useEffect(() => {
    if (frontDoorRef.current) {
      registerFixture({
        fixtureId: 'front_door',
        meshGroup: frontDoorRef.current,
        soundKind: 'door',
      });
    }
    if (stoveSwitchRef.current) {
      registerFixture({
        fixtureId: 'stove_switch',
        meshGroup: stoveSwitchRef.current,
        soundKind: 'door',
      });
    }
    if (stoolRef.current) {
      registerPushable({
        id: 'kitchen_stool',
        body: stoolRef.current,
        radius: 0.24,
        tipOffsetY: 0.35,
        strength: 0.56,
        soundKind: 'wood',
      });
    }
    if (poufRef.current) {
      registerPushable({
        id: 'living_pouf',
        body: poufRef.current,
        radius: 0.27,
        tipOffsetY: 0.22,
        strength: 0.62,
        soundKind: 'ceramic',
      });
    }
    return () => {
      unregisterFixture('front_door');
      unregisterFixture('stove_switch');
      unregisterPushable('kitchen_stool');
      unregisterPushable('living_pouf');
    };
  }, []);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (frontDoorRef.current) {
      const target = isFrontDoorOpen ? 1.58 : 0;
      const blend = 1 - Math.exp(-8.5 * dt);
      frontDoorRef.current.rotation.y += (target - frontDoorRef.current.rotation.y) * blend;
    }
    if (stoveLightRef.current) {
      stoveLightRef.current.intensity = isStoveTaskActive
        ? 2.2 + Math.sin(clock.getElapsedTime() * 8) * 1.2
        : 0;
    }
  });

  return (
    <group name="living_kitchen">
      {/* Floors: warm oak Living Hall (East) + pale cream/terracotta Kitchen (West) */}
      <mesh position={[midX, -0.02, midZ]} receiveShadow>
        <boxGeometry args={[w + 0.4, 0.04, d + 0.4]} />
        <meshStandardMaterial color="#C39160" roughness={0.82} />
      </mesh>
      <mesh position={[-1.4, 0.005, midZ]} receiveShadow>
        <boxGeometry args={[3.5, 0.012, d]} />
        <meshStandardMaterial color="#E6DDD0" roughness={0.72} />
      </mesh>

      {/* Ceiling & warm lights */}
      {showCeiling && (
        <mesh position={[midX, h + 0.08, midZ]} material={mats.ceiling}>
          <boxGeometry args={[w + 0.4, 0.16, d + 0.4]} />
        </mesh>
      )}
      <pointLight position={[-1.2, h - 0.5, 9.6]} color="#FFF1D6" intensity={5.2} distance={9} decay={2} />
      <pointLight position={[3.3, h - 0.5, 9.6]} color="#FFE5BC" intensity={5.4} distance={10} decay={2} />

      {/* Outer walls */}
      {/* North wall split cleanly around Hallway doorway (X: [1.125, 2.175]) */}
      <mesh position={[-1.0375, h * 0.5, minZ - 0.11]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[4.325, h, 0.22]} />
      </mesh>
      <mesh position={[3.9875, h * 0.5, minZ - 0.11]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[3.625, h, 0.22]} />
      </mesh>
      {/* West wall */}
      <mesh position={[minX - 0.11, h * 0.5, midZ]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[0.22, h, d + 0.44]} />
      </mesh>
      {/* East wall */}
      <mesh position={[maxX + 0.11, h * 0.5, midZ]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[0.22, h, d + 0.44]} />
      </mesh>
      {/* South wall split around Front Yard Door (X: [1.1, 2.2]) */}
      <mesh position={[-1.05, h * 0.5, maxZ + 0.11]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[4.3, h, 0.22]} />
      </mesh>
      <mesh position={[4.0, h * 0.5, maxZ + 0.11]} material={mats.wallUpper} receiveShadow>
        <boxGeometry args={[3.6, h, 0.22]} />
      </mesh>
      <mesh position={[1.65, 2.725, maxZ + 0.11]} material={mats.wallUpper}>
        <boxGeometry args={[1.1, 0.95, 0.22]} />
      </mesh>

      {/* Swinging Front Door leading to Outside Yard! */}
      <group position={[1.65, 0, maxZ + 0.11]}>
        <group ref={frontDoorRef} position={[-0.54, 0, 0]} userData={{ fixtureId: 'front_door' }}>
          <mesh position={[0.54, 1.12, 0]} material={mats.duvetTeal} castShadow receiveShadow>
            <boxGeometry args={[1.06, 2.24, 0.06]} />
          </mesh>
          <mesh position={[0.92, 1.0, -0.05]} material={mats.brass}>
            <sphereGeometry args={[0.036, 8, 8]} />
          </mesh>
          <mesh position={[0.92, 1.0, 0.05]} material={mats.brass}>
            <sphereGeometry args={[0.036, 8, 8]} />
          </mesh>
          {/* Little frosted window pane in front door */}
          <mesh position={[0.54, 1.65, 0]}>
            <boxGeometry args={[0.56, 0.56, 0.07]} />
            <meshBasicMaterial color="#DCEFF8" />
          </mesh>
        </group>
        {!isFrontDoorOpen && (
          <RigidBody type="fixed" colliders={false} name="front_door_collider">
            <CuboidCollider args={[0.54, 1.12, 0.08]} position={[0, 1.12, 0]} />
          </RigidBody>
        )}
      </group>

      {/* --- KITCHEN ZONE (West side) --- */}
      {/* Countertop run along West wall */}
      <group position={[-2.78, 0, 9.6]}>
        <mesh position={[0, 0.43, 0]} material={mats.paintedCream} castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.86, 3.6]} />
        </mesh>
        {/* Butcher block counter top strictly at Y = 0.89 */}
        <mesh position={[0, 0.875, 0]} material={mats.oakLight} castShadow receiveShadow>
          <boxGeometry args={[0.84, 0.05, 3.66]} />
        </mesh>
        {/* Toaster prop */}
        <mesh position={[0.06, 0.99, -1.2]} material={mats.ceramicBlue} castShadow>
          <boxGeometry args={[0.24, 0.18, 0.3]} />
        </mesh>
      </group>

      {/* Real Kitchen Stove & Simmering Pot (Urgent Task Target!) */}
      <group
        ref={stoveSwitchRef}
        position={[-2.76, 0, 9.6]}
        userData={{ fixtureId: 'stove_switch' }}
      >
        {/* Dark stovetop slab */}
        <mesh position={[0.04, 0.91, 0]} material={mats.ironDark}>
          <boxGeometry args={[0.72, 0.04, 0.82]} />
        </mesh>
        {/* 4 burners (glow orange-red while urgent stove task is active!) */}
        {[
          [-0.12, -0.2],
          [0.2, -0.2],
          [-0.12, 0.2],
          [0.2, 0.2],
        ].map(([bx, bz], i) => (
          <mesh key={i} position={[bx, 0.936, bz]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.1, 10]} />
            <meshStandardMaterial
              color={isStoveTaskActive ? '#FF5E3A' : '#2C2A28'}
              emissive={isStoveTaskActive ? '#FF451C' : '#000000'}
              emissiveIntensity={isStoveTaskActive ? 2.2 : 0}
            />
          </mesh>
        ))}
        {/* Simmering soup pot */}
        <mesh position={[-0.12, 1.04, -0.2]} material={mats.throwTerracotta} castShadow>
          <cylinderGeometry args={[0.14, 0.13, 0.18, 10]} />
        </mesh>
        {/* Front glowing alert panel */}
        <mesh position={[0.41, 0.78, 0]}>
          <boxGeometry args={[0.04, 0.12, 0.65]} />
          <meshStandardMaterial
            color={isStoveTaskActive ? '#FF5E3A' : '#4C4742'}
            emissive={isStoveTaskActive ? '#FF451C' : '#000000'}
            emissiveIntensity={isStoveTaskActive ? 1.8 : 0}
          />
        </mesh>
        <pointLight ref={stoveLightRef} position={[0.6, 1.15, 0]} color="#FF5E3A" distance={4.5} decay={2} intensity={0} />
      </group>

      {/* Stylized Vintage Mint Fridge (NW corner of kitchen) */}
      <group position={[-2.62, 0, 7.62]}>
        <mesh position={[0, 0.95, 0]} receiveShadow castShadow>
          <boxGeometry args={[0.88, 1.9, 0.86]} />
          <meshStandardMaterial color="#BBD5CE" roughness={0.42} flatShading />
        </mesh>
        <mesh position={[0.46, 1.32, 0.25]} material={mats.brass}>
          <boxGeometry args={[0.05, 0.34, 0.04]} />
        </mesh>
        <mesh position={[0.46, 0.62, 0.25]} material={mats.brass}>
          <boxGeometry args={[0.05, 0.34, 0.04]} />
        </mesh>
      </group>

      {/* Cozy Round Kitchen Dining Table (top strictly Y = 0.78) */}
      <group position={[-0.7, 0, 10.6]}>
        <mesh position={[0, 0.38, 0]} material={mats.walnut} castShadow>
          <cylinderGeometry args={[0.07, 0.1, 0.76, 8]} />
        </mesh>
        <mesh position={[0, 0.04, 0]} material={mats.walnut}>
          <cylinderGeometry args={[0.42, 0.45, 0.08, 10]} />
        </mesh>
        <mesh position={[0, 0.755, 0]} material={mats.oakLight} castShadow receiveShadow>
          <cylinderGeometry args={[0.68, 0.68, 0.05, 14]} />
        </mesh>
      </group>

      {/* --- LIVING HALL ZONE (East side) --- */}
      {/* Large warm woven living room rug */}
      <mesh position={[3.65, 0.008, 9.55]} material={mats.rugBase} receiveShadow>
        <boxGeometry args={[3.2, 0.014, 2.8]} />
      </mesh>
      <mesh position={[3.65, 0.012, 9.55]} material={mats.rugStripe} receiveShadow>
        <boxGeometry args={[2.8, 0.012, 2.4]} />
      </mesh>

      {/* Cozy chunky low-poly Sofa facing East TV (seat top strictly Y = 0.46) */}
      <group position={[2.85, 0, 9.55]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.23, 0]} material={mats.duvetTeal} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.46, 0.88]} />
        </mesh>
        <mesh position={[0, 0.64, -0.34]} material={mats.duvetTeal} castShadow>
          <boxGeometry args={[2.2, 0.62, 0.24]} />
        </mesh>
        <mesh position={[-1.02, 0.44, 0]} material={mats.duvetTeal} castShadow>
          <boxGeometry args={[0.24, 0.5, 0.88]} />
        </mesh>
        <mesh position={[1.02, 0.44, 0]} material={mats.duvetTeal} castShadow>
          <boxGeometry args={[0.24, 0.5, 0.88]} />
        </mesh>
        {/* Mustard accent throw pillow */}
        <mesh position={[-0.72, 0.62, -0.14]} rotation={[0.2, 0.3, -0.2]} scale={[0.9, 0.9, 0.45]} material={mats.pillowMustard}>
          <dodecahedronGeometry args={[0.2, 0]} />
        </mesh>
      </group>

      {/* Coffee Table (top strictly Y = 0.44) */}
      <group position={[3.95, 0, 9.55]}>
        <mesh position={[0, 0.415, 0]} material={mats.oakLight} castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.05, 1.32]} />
        </mesh>
        {[
          [-0.3, 0.2, -0.54],
          [0.3, 0.2, -0.54],
          [-0.3, 0.2, 0.54],
          [0.3, 0.2, 0.54],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]} material={mats.walnut}>
            <cylinderGeometry args={[0.028, 0.02, 0.4, 6]} />
          </mesh>
        ))}
      </group>

      {/* TV Console & Low-Poly TV against East wall */}
      <group position={[5.34, 0, 9.55]}>
        <mesh position={[0, 0.28, 0]} material={mats.walnutLight} castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.56, 1.85]} />
        </mesh>
        {/* TV frame */}
        <mesh position={[0.06, 0.98, 0]} material={mats.ironDark} castShadow>
          <boxGeometry args={[0.1, 0.78, 1.32]} />
        </mesh>
        <mesh position={[0, 0.98, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[1.18, 0.66]} />
          <meshStandardMaterial color="#354A54" roughness={0.28} />
        </mesh>
      </group>

      {/* Dynamic tippable wooden kitchen stool (great blind trip hazard!) */}
      <RigidBody
        ref={stoolRef}
        name="kitchen_stool"
        type="dynamic"
        position={[0.35, 0, 10.6]}
        colliders={false}
        mass={4.8}
        linearDamping={2.6}
        angularDamping={2.2}
        restitution={0.05}
      >
        <CylinderCollider args={[0.25, 0.22]} position={[0, 0.25, 0]} />
        <mesh position={[0, 0.48, 0]} material={mats.oakLight} castShadow>
          <cylinderGeometry args={[0.21, 0.21, 0.05, 10]} />
        </mesh>
        {[
          [-0.12, 0.23, -0.12],
          [0.12, 0.23, -0.12],
          [-0.12, 0.23, 0.12],
          [0.12, 0.23, 0.12],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]} material={mats.walnut}>
            <cylinderGeometry args={[0.022, 0.016, 0.46, 6]} />
          </mesh>
        ))}
      </RigidBody>

      {/* Dynamic bouncy living-room floor pouf */}
      <RigidBody
        ref={poufRef}
        name="living_pouf"
        type="dynamic"
        position={[3.65, 0, 11.1]}
        colliders={false}
        mass={4.0}
        linearDamping={2.4}
        angularDamping={2.0}
        restitution={0.12}
      >
        <CylinderCollider args={[0.19, 0.27]} position={[0, 0.19, 0]} />
        <mesh position={[0, 0.19, 0]} material={mats.throwTerracotta} castShadow>
          <cylinderGeometry args={[0.27, 0.25, 0.36, 12]} />
        </mesh>
        <mesh position={[0, 0.37, 0]} material={mats.pillowMustard}>
          <cylinderGeometry args={[0.25, 0.27, 0.04, 12]} />
        </mesh>
      </RigidBody>

      {/* Solid colliders */}
      <RigidBody type="fixed" colliders={false} name="living_kitchen_colliders">
        <CuboidCollider args={[w * 0.5 + 0.5, 0.25, d * 0.5 + 0.5]} position={[midX, -0.25, midZ]} />
        {/* North wall split */}
        <CuboidCollider args={[2.1625, h * 0.5, 0.11]} position={[-1.0375, h * 0.5, minZ - 0.11]} />
        <CuboidCollider args={[1.8125, h * 0.5, 0.11]} position={[3.9875, h * 0.5, minZ - 0.11]} />
        {/* West & East */}
        <CuboidCollider args={[0.11, h * 0.5, d * 0.5 + 0.2]} position={[minX - 0.11, h * 0.5, midZ]} />
        <CuboidCollider args={[0.11, h * 0.5, d * 0.5 + 0.2]} position={[maxX + 0.11, h * 0.5, midZ]} />
        {/* South wall split around Front Door */}
        <CuboidCollider args={[2.15, h * 0.5, 0.11]} position={[-1.05, h * 0.5, maxZ + 0.11]} />
        <CuboidCollider args={[1.8, h * 0.5, 0.11]} position={[4.0, h * 0.5, maxZ + 0.11]} />
        {/* Furniture */}
        <CuboidCollider args={[0.42, 0.45, 1.83]} position={[-2.78, 0.45, 9.6]} />
        <CuboidCollider args={[0.44, 0.95, 0.43]} position={[-2.62, 0.95, 7.62]} />
        <CuboidCollider args={[0.68, 0.39, 0.68]} position={[-0.7, 0.39, 10.6]} />
        <CuboidCollider args={[0.44, 0.23, 1.1]} position={[2.85, 0.23, 9.55]} />
        <CuboidCollider args={[0.39, 0.22, 0.66]} position={[3.95, 0.22, 9.55]} />
        <CuboidCollider args={[0.28, 0.45, 0.92]} position={[5.34, 0.45, 9.55]} />
      </RigidBody>
    </group>
  );
}
