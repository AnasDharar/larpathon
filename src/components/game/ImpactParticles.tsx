import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface Particle {
  active: boolean;
  life: number;
  maxLife: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  scale: number;
  color: THREE.Color;
}

const POOL_SIZE = 48;
const pool: Particle[] = Array.from({ length: POOL_SIZE }, () => ({
  active: false,
  life: 0,
  maxLife: 0.45,
  pos: new THREE.Vector3(),
  vel: new THREE.Vector3(),
  scale: 0.05,
  color: new THREE.Color('#EFE3CE'),
}));

let nextIdx = 0;

/**
 * Fires a lightweight low-poly dust/star burst anywhere in world space
 * (furniture bumps, brother bonk stars, thrown item impact puffs).
 */
export function spawnImpactBurst(
  x: number,
  y: number,
  z: number,
  colorHex = '#E9DAC1',
  count = 8,
  speed = 2.1,
): void {
  for (let i = 0; i < count; i++) {
    const p = pool[nextIdx % POOL_SIZE];
    nextIdx += 1;
    p.active = true;
    p.maxLife = 0.28 + Math.random() * 0.26;
    p.life = p.maxLife;
    p.pos.set(x, y, z);
    const angle = Math.random() * Math.PI * 2;
    const spd = (0.45 + Math.random() * 0.85) * speed;
    p.vel.set(Math.cos(angle) * spd, 0.9 + Math.random() * 1.8, Math.sin(angle) * spd);
    p.scale = 0.045 + Math.random() * 0.05;
    p.color.set(colorHex);
  }
}

export function ImpactParticles() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const zeroScale = useMemo(() => new THREE.Vector3(0, 0, 0), []);

  useEffect(() => {
    const m = meshRef.current;
    if (!m) return;
    for (let i = 0; i < POOL_SIZE; i++) {
      dummy.position.set(0, -100, 0);
      dummy.scale.copy(zeroScale);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, pool[i].color);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [dummy, zeroScale]);

  useFrame((_, rawDelta) => {
    const m = meshRef.current;
    if (!m) return;
    const dt = Math.min(rawDelta, 0.05);
    let dirty = false;

    for (let i = 0; i < POOL_SIZE; i++) {
      const p = pool[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        dummy.position.set(0, -100, 0);
        dummy.scale.copy(zeroScale);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
        continue;
      }
      p.vel.y -= 6.8 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const s = p.scale * (p.life / p.maxLife);
      dummy.position.copy(p.pos);
      dummy.rotation.set(p.life * 8, p.life * 10, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, p.color);
    }

    if (dirty) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, POOL_SIZE]} frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}
