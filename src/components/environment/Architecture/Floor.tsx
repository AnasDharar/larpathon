import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { PALETTE, ROOM_CONFIG } from '../../game/GameConfig';

/**
 * Stylized wooden plank floor using a single InstancedMesh draw call.
 * Top surface sits strictly at Y = 0.0.
 */
export function Floor() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const { width, depth, halfWidth, halfDepth } = ROOM_CONFIG;

  const plankWidth = 0.25;
  const plankLength = 1.0;
  const plankThickness = 0.04;
  const gap = 0.008;

  const { count, matrices, colors } = useMemo(() => {
    const cols = Math.ceil(depth / plankWidth); // rows running along X
    const rows = Math.ceil(width / plankLength) + 1;
    const items: { matrix: THREE.Matrix4; color: THREE.Color }[] = [];
    const dummy = new THREE.Object3D();

    // Deterministic pseudo-random helper so planks look hand-laid and never flicker
    const hash = (n: number) => {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
      return s - Math.floor(s);
    };

    for (let r = 0; r < cols; r++) {
      const z = -halfDepth + (r + 0.5) * plankWidth;
      if (z - plankWidth * 0.5 > halfDepth) continue;
      const offsetX = r % 2 === 0 ? 0 : plankLength * 0.45;
      for (let c = 0; c < rows; c++) {
        const rawStart = -halfWidth - offsetX + c * plankLength;
        const rawEnd = rawStart + plankLength;
        const startX = Math.max(-halfWidth, rawStart);
        const endX = Math.min(halfWidth, rawEnd);
        const segLen = endX - startX;
        if (segLen <= 0.05) continue;

        const actualWidth = Math.min(plankWidth, halfDepth - (z - plankWidth * 0.5));
        const cx = (startX + endX) * 0.5;
        const cz = Math.min(z, halfDepth - actualWidth * 0.5);

        dummy.position.set(cx, -plankThickness * 0.5, cz);
        dummy.scale.set(segLen - gap, 1, actualWidth - gap);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();

        const paletteIdx = Math.floor(hash(r * 31 + c * 17) * PALETTE.floorPlanks.length);
        const baseColor = new THREE.Color(PALETTE.floorPlanks[paletteIdx]);
        const jitter = (hash(r * 13 + c * 41) - 0.5) * 0.05;
        baseColor.offsetHSL(0, 0, jitter);

        items.push({ matrix: dummy.matrix.clone(), color: baseColor });
      }
    }

    return {
      count: items.length,
      matrices: items.map((i) => i.matrix),
      colors: items.map((i) => i.color),
    };
  }, [width, depth, halfWidth, halfDepth]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      mesh.setMatrixAt(i, matrices[i]);
      mesh.setColorAt(i, colors[i]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count, matrices, colors]);

  return (
    <group name="floor">
      {/* Dark subfloor underneath plank seams so no light leaks between cracks */}
      <mesh position={[0, -0.055, 0]} receiveShadow>
        <boxGeometry args={[width + 0.4, 0.04, depth + 0.4]} />
        <meshStandardMaterial color="#6D482E" roughness={0.95} />
      </mesh>

      {/* Instanced oak planks */}
      <instancedMesh ref={meshRef} args={[undefined, undefined, count]} receiveShadow>
        <boxGeometry args={[1, plankThickness, 1]} />
        <meshStandardMaterial roughness={0.78} metalness={0.0} />
      </instancedMesh>

      {/* Reliable thick floor collider with top face strictly at Y = 0 */}
      <RigidBody type="fixed" colliders={false} name="floor_collider">
        <CuboidCollider args={[halfWidth + 0.5, 0.25, halfDepth + 0.5]} position={[0, -0.25, 0]} />
      </RigidBody>
    </group>
  );
}
