import { forwardRef, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createBotanicalArtTexture,
  createCafeMenuBoardTexture,
  createCafeSignTexture,
  createChalkboardTexture,
  createCheckerFloorTexture,
  createRoadTexture,
} from './StoryTextures';

function std(color: string, roughness = 0.82, metalness = 0, emissive?: string, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
    emissive: emissive ? new THREE.Color(emissive) : undefined,
    emissiveIntensity,
  });
}

/**
 * Handcrafted vintage yellow scooter with curved apron, headlamp, brass mirrors,
 * handlebars, stitched brown seat, luggage rack, exhaust puffs, spinning wheels,
 * and an optional hilariously crooked striped orange traffic cone!
 */
export const CuteScooter = forwardRef<
  THREE.Group,
  {
    withCone?: boolean;
    headlampOn?: boolean;
    wheelsSpinning?: boolean;
    position?: [number, number, number];
    rotation?: [number, number, number];
  }
>(function CuteScooter(
  { withCone = false, headlampOn = false, wheelsSpinning = false, position = [0, 0, 0], rotation = [0, 0, 0] },
  ref,
) {
  const frontWheelRef = useRef<THREE.Group>(null);
  const rearWheelRef = useRef<THREE.Group>(null);
  const puffRefs = useRef<(THREE.Mesh | null)[]>([]);
  const coneRef = useRef<THREE.Group>(null);

  const mats = useMemo(
    () => ({
      yellow: std('#E7B44A', 0.38, 0.08),
      cream: std('#F7EFE0', 0.52),
      leather: std('#70442D', 0.86),
      dark: std('#292C33', 0.65),
      chrome: std('#D8DDE3', 0.25, 0.85),
      brass: std('#C9A255', 0.32, 0.78),
      tail: std('#D9493D', 0.35, 0, '#FF4230', 0.8),
      lamp: std('#FFF4CC', 0.15, 0, '#FFE08A', headlampOn ? 2.4 : 0.2),
      cone: std('#EB6F2D', 0.65),
      coneStripe: std('#FAF6EE', 0.8),
      puff: new THREE.MeshBasicMaterial({ color: '#F7F3EA', transparent: true, opacity: 0.68 }),
    }),
    [headlampOn],
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (wheelsSpinning) {
      if (frontWheelRef.current) frontWheelRef.current.rotation.x -= dt * 13;
      if (rearWheelRef.current) rearWheelRef.current.rotation.x -= dt * 13;
    }
    const t = clock.getElapsedTime();
    puffRefs.current.forEach((p, i) => {
      if (!p) return;
      const cycle = ((t * (wheelsSpinning ? 2.8 : 0.9) + i * 0.33) % 1);
      p.position.set(0.18 + Math.sin(cycle * 5 + i) * 0.04, 0.2 + cycle * 0.28, -0.78 - cycle * 0.62);
      const sc = 0.05 + cycle * (wheelsSpinning ? 0.14 : 0.07);
      p.scale.setScalar(sc);
      p.visible = wheelsSpinning || cycle < 0.7;
    });
    if (coneRef.current) {
      coneRef.current.rotation.z = -0.58 + Math.sin(t * (wheelsSpinning ? 18 : 3.2)) * (wheelsSpinning ? 0.1 : 0.02);
    }
  });

  return (
    <group ref={ref} position={position} rotation={rotation}>
      {/* Step-through floorboard */}
      <mesh position={[0, 0.29, 0.05]} material={mats.cream} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.07, 0.88]} />
      </mesh>
      <mesh position={[0, 0.33, 0.05]} material={mats.dark}>
        <boxGeometry args={[0.3, 0.02, 0.62]} />
      </mesh>

      {/* Rear rounded body shell */}
      <mesh position={[0, 0.49, -0.34]} material={mats.yellow} castShadow receiveShadow>
        <boxGeometry args={[0.46, 0.38, 0.68]} />
      </mesh>
      {/* Cream side trim plates */}
      {[-0.236, 0.236].map((sx, i) => (
        <mesh key={i} position={[sx, 0.49, -0.34]} material={mats.cream}>
          <boxGeometry args={[0.02, 0.16, 0.46]} />
        </mesh>
      ))}
      {/* Rear tail light & license plate */}
      <mesh position={[0, 0.52, -0.69]} material={mats.tail}>
        <boxGeometry args={[0.14, 0.08, 0.04]} />
      </mesh>
      <mesh position={[0, 0.36, -0.69]} material={mats.cream}>
        <boxGeometry args={[0.18, 0.11, 0.02]} />
      </mesh>

      {/* Stitched brown leather seat */}
      <mesh position={[0, 0.72, -0.26]} material={mats.leather} castShadow>
        <boxGeometry args={[0.34, 0.11, 0.54]} />
      </mesh>
      <mesh position={[0, 0.75, -0.52]} rotation={[0, 0, Math.PI / 2]} material={mats.chrome}>
        <cylinderGeometry args={[0.015, 0.015, 0.32, 8]} />
      </mesh>

      {/* Front leg shield / fairing */}
      <mesh position={[0, 0.56, 0.44]} rotation={[-0.2, 0, 0]} material={mats.yellow} castShadow>
        <boxGeometry args={[0.42, 0.64, 0.18]} />
      </mesh>
      <mesh position={[0, 0.56, 0.54]} rotation={[-0.2, 0, 0]} material={mats.cream}>
        <boxGeometry args={[0.12, 0.46, 0.03]} />
      </mesh>
      {/* Front mudguard */}
      <mesh position={[0, 0.36, 0.58]} material={mats.yellow} castShadow>
        <boxGeometry args={[0.26, 0.14, 0.38]} />
      </mesh>

      {/* Steering column + handlebars + headlamp + brass mirrors */}
      <mesh position={[0, 0.88, 0.4]} rotation={[-0.18, 0, 0]} material={mats.yellow} castShadow>
        <cylinderGeometry args={[0.055, 0.068, 0.28, 10]} />
      </mesh>
      <mesh position={[0, 0.99, 0.38]} rotation={[0, 0, Math.PI / 2]} material={mats.chrome}>
        <cylinderGeometry args={[0.022, 0.022, 0.66, 8]} />
      </mesh>
      {[-0.31, 0.31].map((gx, i) => (
        <group key={i}>
          <mesh position={[gx, 0.99, 0.38]} rotation={[0, 0, Math.PI / 2]} material={mats.dark}>
            <cylinderGeometry args={[0.028, 0.028, 0.14, 8]} />
          </mesh>
          {/* Mirror stalks & round brass mirrors */}
          <mesh position={[gx * 0.72, 1.1, 0.4]} rotation={[0, 0, gx > 0 ? -0.3 : 0.3]} material={mats.chrome}>
            <cylinderGeometry args={[0.008, 0.008, 0.2, 6]} />
          </mesh>
          <mesh position={[gx * 0.84, 1.2, 0.4]} material={mats.brass}>
            <cylinderGeometry args={[0.052, 0.052, 0.018, 10]} />
          </mesh>
        </group>
      ))}
      {/* Round headlamp housing & glowing lens */}
      <mesh position={[0, 0.96, 0.48]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}>
        <cylinderGeometry args={[0.095, 0.085, 0.1, 12]} />
      </mesh>
      <mesh position={[0, 0.96, 0.535]} rotation={[Math.PI / 2, 0, 0]} material={mats.lamp}>
        <cylinderGeometry args={[0.078, 0.078, 0.018, 12]} />
      </mesh>
      {headlampOn && (
        <pointLight position={[0, 0.95, 1.1]} color="#FFE6A8" intensity={3.2} distance={5} decay={2} />
      )}

      {/* Chrome exhaust pipe */}
      <mesh position={[0.2, 0.2, -0.52]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}>
        <cylinderGeometry args={[0.032, 0.028, 0.48, 8]} />
      </mesh>

      {/* Spinning spoked tires */}
      {[
        { ref: frontWheelRef, z: 0.56 },
        { ref: rearWheelRef, z: -0.48 },
      ].map(({ ref: wRef, z }, idx) => (
        <group key={idx} ref={wRef} position={[0, 0.23, z]}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={mats.dark} castShadow>
            <cylinderGeometry args={[0.23, 0.23, 0.12, 14]} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} material={mats.chrome}>
            <cylinderGeometry args={[0.12, 0.12, 0.132, 10]} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} material={mats.yellow}>
            <boxGeometry args={[0.136, 0.21, 0.035]} />
          </mesh>
        </group>
      ))}

      {/* Exhaust puff particles */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            puffRefs.current[i] = el;
          }}
          material={mats.puff}
        >
          <dodecahedronGeometry args={[1, 0]} />
        </mesh>
      ))}

      {/* Hilariously wedged striped traffic cone (bumpy arrival gag!) */}
      {withCone && (
        <group ref={coneRef} position={[0.22, 0.38, 0.66]} rotation={[0.42, 0.25, -0.58]}>
          <mesh position={[0, -0.18, 0]} material={mats.cone}>
            <boxGeometry args={[0.38, 0.04, 0.38]} />
          </mesh>
          <mesh position={[0, 0.08, 0]} material={mats.cone} castShadow>
            <coneGeometry args={[0.16, 0.52, 10]} />
          </mesh>
          <mesh position={[0, 0.08, 0]} material={mats.coneStripe}>
            <cylinderGeometry args={[0.072, 0.105, 0.11, 10]} />
          </mesh>
        </group>
      )}
    </group>
  );
});

export function LowPolyTree({
  position,
  scale = 1,
  tint = 'green',
}: {
  position: [number, number, number];
  scale?: number;
  tint?: 'green' | 'autumn' | 'dusk';
}) {
  const colors =
    tint === 'autumn'
      ? ['#9E573B', '#C97B48', '#DDA857']
      : tint === 'dusk'
        ? ['#2F4640', '#3F5D52', '#4F705D']
        : ['#4B7249', '#638C58', '#7FA666'];
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.22, 1.8, 7]} />
        <meshStandardMaterial color="#6D4B34" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 2.25, 0]} castShadow>
        <icosahedronGeometry args={[1.05, 0]} />
        <meshStandardMaterial color={colors[0]} roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0.55, 1.98, 0.3]}>
        <icosahedronGeometry args={[0.68, 0]} />
        <meshStandardMaterial color={colors[1]} roughness={0.85} flatShading />
      </mesh>
      <mesh position={[-0.45, 2.45, -0.22]}>
        <icosahedronGeometry args={[0.6, 0]} />
        <meshStandardMaterial color={colors[2]} roughness={0.85} flatShading />
      </mesh>
    </group>
  );
}

export function StreetLamp({
  position,
  lit = false,
}: {
  position: [number, number, number];
  lit?: boolean;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 1.65, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.08, 3.3, 8]} />
        <meshStandardMaterial color="#35393D" roughness={0.5} metalness={0.55} flatShading />
      </mesh>
      <mesh position={[0, 3.32, 0]}>
        <cylinderGeometry args={[0.2, 0.14, 0.3, 6]} />
        <meshStandardMaterial
          color="#FFF2CC"
          emissive="#FFD582"
          emissiveIntensity={lit ? 2.1 : 0.45}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, 3.52, 0]}>
        <coneGeometry args={[0.28, 0.18, 6]} />
        <meshStandardMaterial color="#2D3136" roughness={0.5} metalness={0.6} flatShading />
      </mesh>
      {lit && <pointLight position={[0, 3.2, 0]} color="#FFD68A" intensity={4.5} distance={10} decay={2} />}
    </group>
  );
}

export function StringLights({
  start,
  end,
  sag = 0.38,
  bulbs = 9,
}: {
  start: [number, number, number];
  end: [number, number, number];
  sag?: number;
  bulbs?: number;
}) {
  const points = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let i = 0; i < bulbs; i++) {
      const u = i / (bulbs - 1);
      arr.push([
        THREE.MathUtils.lerp(start[0], end[0], u),
        THREE.MathUtils.lerp(start[1], end[1], u) - Math.sin(u * Math.PI) * sag,
        THREE.MathUtils.lerp(start[2], end[2], u),
      ]);
    }
    return arr;
  }, [start, end, sag, bulbs]);

  return (
    <group>
      {points.map((pt, i) => (
        <mesh key={i} position={pt}>
          <sphereGeometry args={[0.048, 8, 6]} />
          <meshBasicMaterial color={i % 2 === 0 ? '#FFE7A3' : '#FFD384'} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Sunny suburban street + matching family house porch for `date_departure`.
 */
export function HousePorchSet() {
  const roadTex = useMemo(() => createRoadTexture(), []);
  useEffect(() => () => roadTex.dispose(), [roadTex]);

  return (
    <group name="house_porch_set">
      {/* Lush lawn & distant rolling hills */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[48, 0.1, 44]} />
        <meshStandardMaterial color="#7EA864" roughness={0.95} flatShading />
      </mesh>
      {/* Sidewalk curb */}
      <mesh position={[0, 0.04, 0.6]} receiveShadow>
        <boxGeometry args={[42, 0.12, 1.8]} />
        <meshStandardMaterial color="#DFD6C7" roughness={0.9} flatShading />
      </mesh>
      {/* Textured asphalt street */}
      <mesh position={[0, 0.005, 3.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[46, 4.4]} />
        <meshStandardMaterial map={roadTex} roughness={0.92} />
      </mesh>
      {/* Far sidewalk */}
      <mesh position={[0, 0.04, 6.4]} receiveShadow>
        <boxGeometry args={[42, 0.12, 1.4]} />
        <meshStandardMaterial color="#DFD6C7" roughness={0.9} />
      </mesh>

      {/* Main Cozy Family House Facade (matches interior teal front door!) */}
      <group position={[-0.6, 0, -4.4]}>
        {/* Stucco house body */}
        <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[8.4, 4.4, 4.2]} />
          <meshStandardMaterial color="#F2E6D1" roughness={0.92} flatShading />
        </mesh>
        {/* Terracotta pitched roof */}
        <mesh position={[0, 5.1, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.38, 0.55, 0.92]} castShadow>
          <coneGeometry args={[5.2, 3.2, 4]} />
          <meshStandardMaterial color="#BD6446" roughness={0.85} flatShading />
        </mesh>
        {/* Teal Front Door matching LivingKitchen.tsx */}
        <mesh position={[0.4, 1.25, 2.13]}>
          <boxGeometry args={[1.18, 2.38, 0.08]} />
          <meshStandardMaterial color="#4C7B85" roughness={0.78} flatShading />
        </mesh>
        <mesh position={[0.4, 1.8, 2.18]}>
          <boxGeometry args={[0.58, 0.58, 0.04]} />
          <meshStandardMaterial color="#DCEFF8" emissive="#FFE3A8" emissiveIntensity={0.28} />
        </mesh>
        <mesh position={[0.84, 1.12, 2.2]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshStandardMaterial color="#C9A255" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Windows with shutters */}
        {[-2.35, 2.65].map((wx, i) => (
          <group key={i} position={[wx, 1.65, 2.14]}>
            <mesh>
              <boxGeometry args={[1.38, 1.38, 0.06]} />
              <meshStandardMaterial color="#EFE6D6" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0, 0.03]}>
              <boxGeometry args={[1.14, 1.14, 0.04]} />
              <meshStandardMaterial color="#9EC7DF" emissive="#FFE7BA" emissiveIntensity={0.22} />
            </mesh>
            <mesh position={[0, 0, 0.055]}>
              <boxGeometry args={[1.16, 0.05, 0.02]} />
              <meshStandardMaterial color="#EFE6D6" />
            </mesh>
            <mesh position={[0, 0, 0.055]}>
              <boxGeometry args={[0.05, 1.16, 0.02]} />
              <meshStandardMaterial color="#EFE6D6" />
            </mesh>
          </group>
        ))}
        {/* Wooden porch deck + awning */}
        <mesh position={[0.4, 0.14, 2.85]} receiveShadow castShadow>
          <boxGeometry args={[3.4, 0.28, 1.5]} />
          <meshStandardMaterial color="#B58052" roughness={0.82} flatShading />
        </mesh>
        <mesh position={[0.4, 2.75, 2.8]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[3.8, 0.12, 1.65]} />
          <meshStandardMaterial color="#8F5C3F" roughness={0.8} flatShading />
        </mesh>
        {[-1.2, 2.0].map((px, i) => (
          <mesh key={i} position={[px, 1.45, 3.4]} castShadow>
            <boxGeometry args={[0.14, 2.55, 0.14]} />
            <meshStandardMaterial color="#EFE6D6" roughness={0.8} />
          </mesh>
        ))}
      </group>

      {/* Stone walkway to the curb & cute mailbox */}
      {[0, 0.85, 1.7].map((dz, i) => (
        <mesh key={i} position={[-0.2, 0.03, -1.2 + dz]} receiveShadow>
          <cylinderGeometry args={[0.42, 0.44, 0.05, 7]} />
          <meshStandardMaterial color="#E6DCCB" roughness={0.9} flatShading />
        </mesh>
      ))}
      <group position={[1.45, 0, 0.2]}>
        <mesh position={[0, 0.52, 0]}>
          <boxGeometry args={[0.08, 1.04, 0.08]} />
          <meshStandardMaterial color="#754D34" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.06, 0]} castShadow>
          <boxGeometry args={[0.26, 0.24, 0.44]} />
          <meshStandardMaterial color="#C95F42" roughness={0.55} flatShading />
        </mesh>
      </group>

      {/* White picket fence */}
      <group>
        {Array.from({ length: 24 }).map((_, i) => {
          const fx = -7.2 + i * 0.62;
          if (fx > -0.95 && fx < 0.7) return null;
          return (
            <mesh key={i} position={[fx, 0.48, -0.55]} castShadow>
              <boxGeometry args={[0.14, 0.96, 0.05]} />
              <meshStandardMaterial color="#F2EBDE" roughness={0.85} />
            </mesh>
          );
        })}
        <mesh position={[-4.2, 0.55, -0.55]}>
          <boxGeometry args={[6.1, 0.07, 0.06]} />
          <meshStandardMaterial color="#F2EBDE" />
        </mesh>
        <mesh position={[4.1, 0.55, -0.55]}>
          <boxGeometry args={[6.6, 0.07, 0.06]} />
          <meshStandardMaterial color="#F2EBDE" />
        </mesh>
      </group>

      {/* Neighboring pastel cottages & swaying trees */}
      <mesh position={[-10.2, 1.9, -4.6]} castShadow>
        <boxGeometry args={[5.8, 3.8, 4.0]} />
        <meshStandardMaterial color="#DCE6DC" roughness={0.92} flatShading />
      </mesh>
      <mesh position={[-10.2, 4.5, -4.6]} rotation={[0, Math.PI / 4, 0]} scale={[1.2, 0.55, 0.9]}>
        <coneGeometry args={[4.2, 2.8, 4]} />
        <meshStandardMaterial color="#7C8D7E" roughness={0.88} flatShading />
      </mesh>
      <mesh position={[9.4, 1.9, -4.8]} castShadow>
        <boxGeometry args={[5.6, 3.8, 4.0]} />
        <meshStandardMaterial color="#F0DEC8" roughness={0.92} flatShading />
      </mesh>
      <mesh position={[9.4, 4.5, -4.8]} rotation={[0, Math.PI / 4, 0]} scale={[1.2, 0.55, 0.9]}>
        <coneGeometry args={[4.2, 2.8, 4]} />
        <meshStandardMaterial color="#A0654A" roughness={0.88} flatShading />
      </mesh>

      <LowPolyTree position={[-5.4, 0, -1.6]} scale={1.15} />
      <LowPolyTree position={[5.6, 0, -1.5]} scale={1.05} tint="autumn" />
      <LowPolyTree position={[-7.8, 0, 7.6]} scale={1.25} />
      <LowPolyTree position={[8.2, 0, 7.8]} scale={1.0} />
      <StreetLamp position={[3.2, 0, 1.1]} />
      <StreetLamp position={[-6.0, 0, 1.1]} />

      {/* Distant hills */}
      <mesh position={[-10, -2.5, -18]}>
        <sphereGeometry args={[12, 12, 8]} />
        <meshBasicMaterial color="#9BB98D" />
      </mesh>
      <mesh position={[12, -2.8, -20]}>
        <sphereGeometry args={[14, 12, 8]} />
        <meshBasicMaterial color="#87AC79" />
      </mesh>
    </group>
  );
}

/**
 * Rich sunlit Brew & Bloom Café exterior for `cafe_arrival`.
 */
export function CafeExteriorSet({ bumpy }: { bumpy: boolean }) {
  const signTex = useMemo(() => createCafeSignTexture(), []);
  const chalkTex = useMemo(() => createChalkboardTexture(bumpy), [bumpy]);
  const roadTex = useMemo(() => createRoadTexture(), []);

  useEffect(() => {
    return () => {
      signTex.dispose();
      chalkTex.dispose();
      roadTex.dispose();
    };
  }, [signTex, chalkTex, roadTex]);

  return (
    <group name="cafe_exterior_set">
      {/* Cobblestone café patio & street */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[26, 0.08, 12]} />
        <meshStandardMaterial color="#DACCB8" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 0.004, 4.1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 4.2]} />
        <meshStandardMaterial map={roadTex} roughness={0.92} />
      </mesh>

      {/* Main Brew & Bloom Café facade */}
      <group position={[0, 0, -2.8]}>
        <mesh position={[0, 2.5, -0.3]} castShadow receiveShadow>
          <boxGeometry args={[12.5, 5.0, 2.4]} />
          <meshStandardMaterial color="#F3E5D0" roughness={0.92} flatShading />
        </mesh>
        {/* Dark berry-wood wainscoting base */}
        <mesh position={[0, 0.45, 0.92]}>
          <boxGeometry args={[12.5, 0.9, 0.12]} />
          <meshStandardMaterial color="#6D3944" roughness={0.82} flatShading />
        </mesh>
        {/* Warm cornice roofline */}
        <mesh position={[0, 5.05, 0.25]} castShadow>
          <boxGeometry args={[13.0, 0.34, 3.0]} />
          <meshStandardMaterial color="#592D36" roughness={0.78} />
        </mesh>

        {/* Glowing warm café windows */}
        {[-3.2, 3.2].map((wx, i) => (
          <group key={i} position={[wx, 1.85, 0.93]}>
            <mesh>
              <boxGeometry args={[2.8, 2.0, 0.08]} />
              <meshStandardMaterial color="#592D36" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0, 0.03]}>
              <planeGeometry args={[2.5, 1.72]} />
              <meshStandardMaterial color="#FFE2B0" emissive="#FFBA66" emissiveIntensity={0.62} />
            </mesh>
            <mesh position={[0, 0, 0.05]}>
              <boxGeometry args={[0.08, 1.76, 0.04]} />
              <meshStandardMaterial color="#592D36" />
            </mesh>
            {/* Flower window box */}
            <mesh position={[0, -1.04, 0.22]} castShadow>
              <boxGeometry args={[2.6, 0.24, 0.36]} />
              <meshStandardMaterial color="#754D34" roughness={0.85} flatShading />
            </mesh>
            {[-0.85, -0.3, 0.3, 0.85].map((fx, fi) => (
              <mesh key={fi} position={[fx, -0.84, 0.22]}>
                <dodecahedronGeometry args={[0.16, 0]} />
                <meshStandardMaterial color={fi % 2 === 0 ? '#5F8D54' : '#E08294'} flatShading />
              </mesh>
            ))}
          </group>
        ))}

        {/* Double wooden café entrance doors */}
        <group position={[0, 0, 0.93]}>
          <mesh position={[0, 1.32, 0]}>
            <boxGeometry args={[2.0, 2.64, 0.1]} />
            <meshStandardMaterial color="#4A262E" roughness={0.7} />
          </mesh>
          <mesh position={[-0.44, 1.48, 0.04]}>
            <planeGeometry args={[0.68, 1.56]} />
            <meshStandardMaterial color="#FFDFA8" emissive="#FFB85C" emissiveIntensity={0.7} />
          </mesh>
          <mesh position={[0.44, 1.48, 0.04]}>
            <planeGeometry args={[0.68, 1.56]} />
            <meshStandardMaterial color="#FFDFA8" emissive="#FFB85C" emissiveIntensity={0.7} />
          </mesh>
          {[-0.1, 0.1].map((hx, i) => (
            <mesh key={i} position={[hx, 1.1, 0.09]}>
              <cylinderGeometry args={[0.02, 0.02, 0.28, 6]} />
              <meshStandardMaterial color="#D9AE5B" metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
        </group>

        {/* Terracotta & cream striped fabric awning! */}
        <group position={[0, 3.05, 1.65]} rotation={[0.38, 0, 0]}>
          {Array.from({ length: 13 }).map((_, i) => (
            <mesh key={i} position={[-5.4 + i * 0.9, 0, 0]} castShadow>
              <boxGeometry args={[0.9, 0.08, 1.85]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#B54E5A' : '#FAF2E3'} roughness={0.9} flatShading />
            </mesh>
          ))}
        </group>

        {/* Crisp painted BREW & BLOOM wooden sign! */}
        <mesh position={[0, 4.02, 0.98]} castShadow>
          <boxGeometry args={[4.45, 1.24, 0.12]} />
          <meshStandardMaterial color="#592D36" roughness={0.75} />
        </mesh>
        <mesh position={[0, 4.02, 1.05]}>
          <planeGeometry args={[4.2, 1.12]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
      </group>

      {/* Draped warm patio fairy string lights */}
      <StringLights start={[-4.8, 3.15, -0.4]} end={[4.8, 3.15, -0.4]} sag={0.42} bulbs={11} />

      {/* A-frame chalkboard menu on sidewalk */}
      <group position={[2.25, 0.56, -0.85]} rotation={[0, -0.35, 0]}>
        <mesh rotation={[-0.12, 0, 0]} castShadow>
          <boxGeometry args={[0.72, 1.02, 0.05]} />
          <meshStandardMaterial color="#6D4B34" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.032]} rotation={[-0.12, 0, 0]}>
          <planeGeometry args={[0.62, 0.88]} />
          <meshBasicMaterial map={chalkTex} />
        </mesh>
      </group>

      {/* Sidewalk bistro table with two cups */}
      <group position={[-2.4, 0, -0.65]}>
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.04, 0.07, 0.72, 8]} />
          <meshStandardMaterial color="#2D3136" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.48, 0.48, 0.045, 16]} />
          <meshStandardMaterial color="#FAF2E4" roughness={0.65} />
        </mesh>
        <mesh position={[0.14, 0.82, 0.08]}>
          <cylinderGeometry args={[0.04, 0.03, 0.14, 8]} />
          <meshStandardMaterial color="#7FAF68" roughness={0.4} />
        </mesh>
      </group>

      <LowPolyTree position={[-5.6, 0, -0.2]} scale={1.12} tint="autumn" />
      <LowPolyTree position={[5.8, 0, -0.3]} scale={1.08} />
      <StreetLamp position={[4.1, 0, 1.2]} lit />
    </group>
  );
}

/**
 * Full warm Brew & Bloom Café interior for `date_ending` (`good` / `mid` / `bad`!).
 */
export function CafeInteriorSet({ tier }: { tier: 'good' | 'mid' | 'bad' }) {
  const floorTex = useMemo(() => createCheckerFloorTexture(), []);
  const menuTex = useMemo(() => createCafeMenuBoardTexture(), []);
  const artTex = useMemo(() => createBotanicalArtTexture(), []);
  const heartsRef = useRef<THREE.Group>(null);
  const sparklesRef = useRef<THREE.Group>(null);
  const rainRef = useRef<THREE.Group>(null);
  const candleFlameRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    return () => {
      floorTex.dispose();
      menuTex.dispose();
      artTex.dispose();
    };
  }, [floorTex, menuTex, artTex]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (candleFlameRef.current) {
      candleFlameRef.current.scale.set(
        1 + Math.sin(t * 14) * 0.12,
        (tier === 'bad' ? 0.5 : 1.0) + Math.sin(t * 11) * 0.22,
        1,
      );
    }
    if (heartsRef.current) {
      heartsRef.current.children.forEach((child, i) => {
        child.position.y = 1.35 + ((t * 0.38 + i * 0.34) % 1.45);
        child.rotation.y = t * 1.4 + i;
      });
    }
    if (sparklesRef.current) {
      sparklesRef.current.children.forEach((child, i) => {
        child.position.y = 1.45 + Math.sin(t * 2.4 + i * 1.3) * 0.18;
        child.rotation.z = t * 1.8 + i;
      });
    }
    if (rainRef.current) {
      rainRef.current.children.forEach((drop, i) => {
        drop.position.y = 2.8 - ((t * 4.5 + i * 0.42) % 2.6);
      });
    }
  });

  const isBad = tier === 'bad';
  const isGood = tier === 'good';

  return (
    <group name="cafe_interior_set">
      {/* Checkered cream & terracotta tile floor */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 12]} />
        <meshStandardMaterial map={floorTex} roughness={0.78} />
      </mesh>

      {/* Cozy walls & wood wainscoting */}
      <mesh position={[0, 2.2, -3.2]} receiveShadow>
        <boxGeometry args={[14, 4.4, 0.2]} />
        <meshStandardMaterial color={isBad ? '#C8C5BE' : '#EFE2CC'} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.52, -3.06]}>
        <boxGeometry args={[14, 1.04, 0.08]} />
        <meshStandardMaterial color="#6D3944" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[-5.2, 2.2, 0]} receiveShadow>
        <boxGeometry args={[0.2, 4.4, 12]} />
        <meshStandardMaterial color={isBad ? '#BCB9B2' : '#EADCC5'} roughness={0.92} />
      </mesh>
      <mesh position={[5.2, 2.2, 0]} receiveShadow>
        <boxGeometry args={[0.2, 4.4, 12]} />
        <meshStandardMaterial color={isBad ? '#BCB9B2' : '#EADCC5'} roughness={0.92} />
      </mesh>

      {/* Huge arched-look café window showing sunset / evening / rainy dusk */}
      <group position={[-2.2, 1.95, -3.04]}>
        <mesh>
          <boxGeometry args={[3.4, 2.2, 0.1]} />
          <meshStandardMaterial color="#4A262E" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <planeGeometry args={[3.1, 1.9]} />
          <meshBasicMaterial color={isGood ? '#F7B478' : isBad ? '#354558' : '#7D6A7B'} />
        </mesh>
        {/* Rain streaks outside window on Bad ending! */}
        {isBad && (
          <group ref={rainRef} position={[0, -1.2, 0.06]}>
            {Array.from({ length: 14 }).map((_, i) => (
              <mesh key={i} position={[-1.3 + i * 0.2, 1.4, 0]} rotation={[0, 0, 0.16]}>
                <planeGeometry args={[0.025, 0.28]} />
                <meshBasicMaterial color="#9EC1DC" transparent opacity={0.62} />
              </mesh>
            ))}
          </group>
        )}
        <mesh position={[0, 0, 0.08]}>
          <boxGeometry args={[0.08, 1.95, 0.05]} />
          <meshStandardMaterial color="#4A262E" />
        </mesh>
        <mesh position={[0, 0.1, 0.08]}>
          <boxGeometry args={[3.15, 0.07, 0.05]} />
          <meshStandardMaterial color="#4A262E" />
        </mesh>
      </group>

      {/* Wall Chalk Menu Board & Framed Botanical Art */}
      <mesh position={[2.25, 2.15, -3.04]}>
        <boxGeometry args={[2.55, 1.42, 0.08]} />
        <meshStandardMaterial color="#5A3828" roughness={0.8} />
      </mesh>
      <mesh position={[2.25, 2.15, -2.99]}>
        <planeGeometry args={[2.35, 1.26]} />
        <meshBasicMaterial map={menuTex} />
      </mesh>
      <mesh position={[0, 2.15, -3.05]}>
        <boxGeometry args={[0.92, 1.12, 0.06]} />
        <meshStandardMaterial color="#6D4B34" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.15, -3.01]}>
        <planeGeometry args={[0.78, 0.96]} />
        <meshBasicMaterial map={artTex} />
      </mesh>

      {/* Background Espresso Bar Counter */}
      <group position={[2.4, 0, -2.2]}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[3.2, 1.0, 0.72]} />
          <meshStandardMaterial color="#6D3944" roughness={0.8} flatShading />
        </mesh>
        <mesh position={[0, 1.02, 0]}>
          <boxGeometry args={[3.3, 0.06, 0.8]} />
          <meshStandardMaterial color="#C89B6E" roughness={0.65} />
        </mesh>
        {/* Espresso machine */}
        <mesh position={[-0.6, 1.28, 0]} castShadow>
          <boxGeometry args={[0.62, 0.46, 0.48]} />
          <meshStandardMaterial color="#C8CDD4" metalness={0.75} roughness={0.3} flatShading />
        </mesh>
      </group>

      {/* Fairy string lights & hanging pendant bulbs */}
      <StringLights start={[-4.6, 3.05, -2.5]} end={[4.6, 3.05, -2.5]} sag={0.32} bulbs={10} />
      <group position={[0, 2.65, 0.05]}>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.9, 6]} />
          <meshStandardMaterial color="#2D2A28" />
        </mesh>
        <mesh>
          <coneGeometry args={[0.32, 0.24, 12, 1, true]} />
          <meshStandardMaterial color="#C96C4B" side={THREE.DoubleSide} roughness={0.6} flatShading />
        </mesh>
        <mesh position={[0, -0.05, 0]}>
          <sphereGeometry args={[0.07, 8, 6]} />
          <meshBasicMaterial color={isBad ? '#CFE0EC' : '#FFE8B0'} />
        </mesh>
      </group>

      {/* Candlelit Café Table with Cream Cloth, Pasta Plates, Matcha, Vase & Chairs */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.41, 0]}>
          <cylinderGeometry args={[0.065, 0.14, 0.82, 10]} />
          <meshStandardMaterial color="#2D2B2A" metalness={0.55} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.84, 0.84, 0.05, 18]} />
          <meshStandardMaterial color="#8A5A3A" roughness={0.7} flatShading />
        </mesh>
        {/* Tablecloth runner */}
        <mesh position={[0, 0.848, 0]} receiveShadow>
          <cylinderGeometry args={[0.66, 0.66, 0.012, 18]} />
          <meshStandardMaterial color="#FAF2E4" roughness={0.92} />
        </mesh>

        {/* Two plates of pasta */}
        {[-0.36, 0.36].map((px, i) => (
          <group key={i} position={[px, 0.865, 0.04]}>
            <mesh>
              <cylinderGeometry args={[0.18, 0.14, 0.025, 12]} />
              <meshStandardMaterial color="#FAF4EA" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.032, 0]}>
              <dodecahedronGeometry args={[0.09, 0]} />
              <meshStandardMaterial color="#E6BE68" roughness={0.65} flatShading />
            </mesh>
            <mesh position={[0, 0.062, 0]}>
              <sphereGeometry args={[0.042, 8, 6]} />
              <meshStandardMaterial color="#C8553D" roughness={0.55} />
            </mesh>
          </group>
        ))}

        {/* Iced Honey Matcha glasses (one tipped over on Bad ending!) */}
        <mesh position={[0.26, 0.94, -0.26]}>
          <cylinderGeometry args={[0.045, 0.036, 0.16, 10]} />
          <meshStandardMaterial color="#7FAF68" roughness={0.35} />
        </mesh>
        <mesh
          position={[isBad ? -0.28 : -0.26, isBad ? 0.89 : 0.94, -0.26]}
          rotation={isBad ? [0.2, 0.4, 1.48] : [0, 0, 0]}
        >
          <cylinderGeometry args={[0.045, 0.036, 0.16, 10]} />
          <meshStandardMaterial color="#BCE0F0" transparent opacity={0.75} roughness={0.2} />
        </mesh>
        {isBad && (
          <mesh position={[-0.4, 0.856, -0.28]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.16, 12]} />
            <meshBasicMaterial color="#9EC7DE" transparent opacity={0.65} />
          </mesh>
        )}

        {/* Flickering Beeswax Candle */}
        <mesh position={[0, 0.93, 0]}>
          <cylinderGeometry args={[0.042, 0.046, 0.15, 8]} />
          <meshStandardMaterial color="#F7EBCE" roughness={0.85} />
        </mesh>
        <mesh ref={candleFlameRef} position={[0, 1.045, 0]}>
          <coneGeometry args={[0.028, 0.085, 6]} />
          <meshBasicMaterial color="#FFE082" />
        </mesh>

        {/* Left & Right Wooden Café Chairs (Maya's chair knocked slightly angled on Bad!) */}
        {[-0.95, 0.95].map((cx, i) => (
          <group
            key={i}
            position={[cx, 0, i === 1 && isBad ? 0.22 : 0]}
            rotation={[0, i === 0 ? Math.PI / 2 : -Math.PI / 2 + (isBad ? 0.42 : 0), 0]}
          >
            <mesh position={[0, 0.46, 0]} castShadow>
              <boxGeometry args={[0.48, 0.05, 0.46]} />
              <meshStandardMaterial color="#7C4E31" roughness={0.72} flatShading />
            </mesh>
            <mesh position={[0, 0.72, -0.2]} castShadow>
              <boxGeometry args={[0.48, 0.5, 0.05]} />
              <meshStandardMaterial color="#7C4E31" roughness={0.72} flatShading />
            </mesh>
            {[
              [-0.19, 0.22, -0.18],
              [0.19, 0.22, -0.18],
              [-0.19, 0.22, 0.18],
              [0.19, 0.22, 0.18],
            ].map(([lx, ly, lz], li) => (
              <mesh key={li} position={[lx, ly, lz]}>
                <cylinderGeometry args={[0.024, 0.018, 0.44, 6]} />
                <meshStandardMaterial color="#5A3722" />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Mood FX: Hearts for Good, Golden Sparkles for Mid */}
      {isGood && (
        <group ref={heartsRef}>
          {[-0.52, 0, 0.52, -0.26, 0.26].map((hx, i) => (
            <mesh key={i} position={[hx, 1.5 + i * 0.2, -0.1 + (i % 2) * 0.2]}>
              <dodecahedronGeometry args={[0.095, 0]} />
              <meshBasicMaterial color={i % 2 === 0 ? '#E85D75' : '#F48C9D'} />
            </mesh>
          ))}
        </group>
      )}
      {tier === 'mid' && (
        <group ref={sparklesRef}>
          {[-0.45, 0.08, 0.48].map((sx, i) => (
            <mesh key={i} position={[sx, 1.55, 0.05]}>
              <octahedronGeometry args={[0.075, 0]} />
              <meshBasicMaterial color="#F7C96B" />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
