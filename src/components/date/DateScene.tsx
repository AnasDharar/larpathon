import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useDateStore, dateRuntimeFeedback } from '../../store/dateStore';
import { soundEngine } from '../game/soundEngine';

interface Obstacle {
  lane: number; // -1, 0, +1
  z: number;
  kind: 'car_red' | 'car_blue' | 'cone';
  hit: boolean;
  warned: boolean;
}

const LANE_WIDTH = 2.6;
const BIKE_DURATION = 20;

/**
 * Live 3D Date Sequence running straight through the player's REAL myopia shader
 * and spectacle frame borders!
 * - 'bike': First-person scooter/bike ride dodging cars & cones down a sunny street.
 * - 'menu' | 'eating' | 'verdict': Seated across from Maya at Brew & Bloom Café.
 */
export function DateScene() {
  const { camera } = useThree();
  const stage = useDateStore((s) => s.stage);
  const attachment = useDateStore((s) => s.attachment);

  const steerXRef = useRef(0);
  const shakeRef = useRef(0);
  const stripeOffsetRef = useRef(0);
  const bikeTimeRef = useRef(BIKE_DURATION);
  const spawnTimerRef = useRef(0.9);
  const keysRef = useRef({ left: false, right: false });
  const handlebarRef = useRef<THREE.Group>(null);
  const roadStripesRef = useRef<THREE.Group>(null);
  const mayaGroupRef = useRef<THREE.Group>(null);
  const speedLinesRef = useRef<THREE.Group>(null);
  const obstacleMeshesRef = useRef<(THREE.Group | null)[]>([]);

  const obstaclesRef = useRef<Obstacle[]>([
    { lane: 0, z: -26, kind: 'car_red', hit: false, warned: false },
    { lane: -1, z: -42, kind: 'cone', hit: false, warned: false },
    { lane: 1, z: -56, kind: 'car_blue', hit: false, warned: false },
    { lane: 0, z: -72, kind: 'car_red', hit: false, warned: false },
    { lane: -1, z: -88, kind: 'car_blue', hit: false, warned: false },
    { lane: 1, z: -102, kind: 'cone', hit: false, warned: false },
  ]);

  const mats = useMemo(
    () => ({
      road: new THREE.MeshStandardMaterial({ color: '#4B4E57', roughness: 0.92 }),
      sidewalk: new THREE.MeshStandardMaterial({ color: '#DDD4C5', roughness: 0.9 }),
      grass: new THREE.MeshStandardMaterial({ color: '#7FA867', roughness: 0.95 }),
      stripe: new THREE.MeshBasicMaterial({ color: '#FBF2DC' }),
      yellow: new THREE.MeshStandardMaterial({ color: '#E2AC44', roughness: 0.45, flatShading: true }),
      red: new THREE.MeshStandardMaterial({ color: '#C95443', roughness: 0.48, flatShading: true }),
      blue: new THREE.MeshStandardMaterial({ color: '#4E7D96', roughness: 0.48, flatShading: true }),
      orange: new THREE.MeshStandardMaterial({ color: '#E87A35', roughness: 0.65, flatShading: true }),
      dark: new THREE.MeshStandardMaterial({ color: '#282B30', roughness: 0.65 }),
      skin: new THREE.MeshStandardMaterial({ color: '#E8B894', roughness: 0.72, flatShading: true }),
      sweater: new THREE.MeshStandardMaterial({ color: '#9E4B5B', roughness: 0.88, flatShading: true }),
      hair: new THREE.MeshStandardMaterial({ color: '#2D1E17', roughness: 0.88, flatShading: true }),
      wood: new THREE.MeshStandardMaterial({ color: '#A67549', roughness: 0.72, flatShading: true }),
      cream: new THREE.MeshStandardMaterial({ color: '#FAF2E4', roughness: 0.78 }),
      pasta: new THREE.MeshStandardMaterial({ color: '#E8BE64', roughness: 0.65, flatShading: true }),
      sauce: new THREE.MeshStandardMaterial({ color: '#C9553B', roughness: 0.55 }),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  // Reset bike state whenever starting a fresh date ride
  useEffect(() => {
    if (stage === 'bike') {
      steerXRef.current = 0;
      bikeTimeRef.current = BIKE_DURATION;
      spawnTimerRef.current = 0.8;
      obstaclesRef.current = [
        { lane: 0, z: -26, kind: 'car_red', hit: false, warned: false },
        { lane: -1, z: -40, kind: 'cone', hit: false, warned: false },
        { lane: 1, z: -54, kind: 'car_blue', hit: false, warned: false },
        { lane: 0, z: -68, kind: 'car_red', hit: false, warned: false },
        { lane: -1, z: -84, kind: 'car_blue', hit: false, warned: false },
        { lane: 1, z: -98, kind: 'cone', hit: false, warned: false },
      ];
      dateRuntimeFeedback.warningLane = null;
    }
  }, [stage]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keysRef.current.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keysRef.current.right = true;
      if (e.code === 'Space' && useDateStore.getState().stage === 'menu') {
        useDateStore.getState().setLeaningCloser(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keysRef.current.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keysRef.current.right = false;
      if (e.code === 'Space') useDateStore.getState().setLeaningCloser(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const ds = useDateStore.getState();

    if (ds.stage === 'bike') {
      const steerDir = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
      steerXRef.current = THREE.MathUtils.clamp(
        steerXRef.current + steerDir * 6.5 * dt,
        -LANE_WIDTH * 1.05,
        LANE_WIDTH * 1.05,
      );

      // Camera positioned above yellow handlebars with subtle hit shake
      shakeRef.current = Math.max(0, shakeRef.current - dt * 2.5);
      const sx = (Math.random() - 0.5) * shakeRef.current * 0.25;
      const sy = (Math.random() - 0.5) * shakeRef.current * 0.16;
      camera.position.set(steerXRef.current + sx, 1.55 + sy, 2.2);
      camera.rotation.set(-0.08, 0, -steerDir * 0.045, 'YXZ');

      if (handlebarRef.current) {
        handlebarRef.current.position.set(steerXRef.current, 1.08, 1.45);
        handlebarRef.current.rotation.z = THREE.MathUtils.lerp(
          handlebarRef.current.rotation.z,
          -steerDir * 0.18,
          dt * 10,
        );
      }

      // Scroll road stripes fast toward player
      const speed = 18;
      stripeOffsetRef.current = (stripeOffsetRef.current + speed * dt) % 6;
      if (roadStripesRef.current) {
        roadStripesRef.current.position.z = stripeOffsetRef.current;
      }

      // Scroll side wind streaks for strong speed sensation
      if (speedLinesRef.current) {
        speedLinesRef.current.position.z = (stripeOffsetRef.current * 2.2) % 6;
      }

      // Update oncoming cars & cones + pre-impact horn anticipation!
      let closestWarnLane: number | null = null;
      obstaclesRef.current.forEach((ob, idx) => {
        ob.z += speed * dt;
        if (ob.z > 5) {
          ob.z = -92 - Math.random() * 24;
          ob.lane = Math.floor(Math.random() * 3) - 1;
          ob.hit = false;
          ob.warned = false;
        }
        const m = obstacleMeshesRef.current[idx];
        if (m) {
          m.position.set(ob.lane * LANE_WIDTH, 0, ob.z);
        }

        const obX = ob.lane * LANE_WIDTH;
        const aligned = Math.abs(obX - steerXRef.current) < (ob.kind === 'cone' ? 0.95 : 1.45);
        if (!ob.hit && ob.kind !== 'cone' && ob.z > -32 && ob.z < -2.5 && aligned) {
          closestWarnLane = ob.lane;
          if (!ob.warned && ob.z > -26) {
            ob.warned = true;
            soundEngine.playClockTick(true);
          }
        }

        // Collision check with player bike!
        if (!ob.hit && ob.z > 0.7 && ob.z < 2.35) {
          if (Math.abs(obX - steerXRef.current) < (ob.kind === 'cone' ? 0.85 : 1.3)) {
            ob.hit = true;
            shakeRef.current = 1.15;
            if (ob.kind === 'cone') {
              ds.hitObstacle('Bonked a traffic cone! "Sorry, pigeon attacked me!"', -8);
            } else {
              ds.hitObstacle('HONK!! You clipped a car mirror on the way!', -15);
            }
          }
        }
      });
      dateRuntimeFeedback.warningLane = closestWarnLane;

      bikeTimeRef.current = Math.max(0, bikeTimeRef.current - dt);
      if (Math.ceil(bikeTimeRef.current) !== Math.ceil(ds.bikeTimeLeft)) {
        ds.setBikeTimeLeft(bikeTimeRef.current);
      }
      if (bikeTimeRef.current <= 0) {
        ds.finishBikeRide();
      }
      return;
    }

    // Café view (menu / eating / verdict): seated across from Maya with lively bounce/recoil reactions!
    dateRuntimeFeedback.mayaBounce = Math.max(0, dateRuntimeFeedback.mayaBounce - dt * 2.4);
    dateRuntimeFeedback.mayaShake = Math.max(0, dateRuntimeFeedback.mayaShake - dt * 2.6);
    if (mayaGroupRef.current) {
      mayaGroupRef.current.position.y = 0.12 + Math.sin(dateRuntimeFeedback.mayaBounce * Math.PI * 2) * 0.08 * dateRuntimeFeedback.mayaBounce;
      mayaGroupRef.current.rotation.z = Math.sin(dateRuntimeFeedback.mayaShake * 32) * 0.14 * dateRuntimeFeedback.mayaShake;
    }

    const targetZ = ds.leaningCloser ? 1.05 : 1.82;
    const targetY = ds.leaningCloser ? 1.32 : 1.48;
    camera.position.lerp(new THREE.Vector3(0, targetY, targetZ), dt * 6);
    camera.rotation.set(ds.stage === 'eating' ? -0.26 : -0.1, 0, 0, 'YXZ');
  });

  if (stage === 'bike') {
    return (
      <group name="date_bike_scene">
        <color attach="background" args={['#9ED0ED']} />
        <ambientLight intensity={0.65} color="#FFF6E5" />
        <directionalLight position={[10, 16, 6]} intensity={1.9} color="#FFE9C2" />

        {/* Road & sidewalks */}
        <mesh position={[0, -0.05, -45]} material={mats.road}>
          <boxGeometry args={[9.4, 0.1, 130]} />
        </mesh>
        {[-6.5, 6.5].map((sx) => (
          <mesh key={sx} position={[sx, 0.05, -45]} material={mats.sidewalk}>
            <boxGeometry args={[3.6, 0.2, 130]} />
          </mesh>
        ))}
        {[-12, 12].map((gx) => (
          <mesh key={gx} position={[gx, -0.08, -45]} material={mats.grass}>
            <boxGeometry args={[8, 0.1, 130]} />
          </mesh>
        ))}

        {/* Side speed wind lines */}
        <group ref={speedLinesRef}>
          {Array.from({ length: 10 }).map((_, i) =>
            [-4.8, 4.8].map((sx) => (
              <mesh key={`${i}-${sx}`} position={[sx, 0.8 + (i % 3) * 0.65, -i * 6 + 4]}>
                <boxGeometry args={[0.04, 0.04, 2.2]} />
                <meshBasicMaterial color="#FFF9EE" transparent opacity={0.55} />
              </mesh>
            )),
          )}
        </group>

        {/* Scrolling lane stripes */}
        <group ref={roadStripesRef}>
          {Array.from({ length: 18 }).map((_, i) =>
            [-1.3, 1.3].map((lx) => (
              <mesh key={`${i}-${lx}`} position={[lx, 0.02, -i * 6 + 6]} material={mats.stripe}>
                <boxGeometry args={[0.16, 0.02, 2.4]} />
              </mesh>
            )),
          )}
        </group>

        {/* Oncoming low-poly cars & orange cones */}
        {obstaclesRef.current.map((ob, idx) => (
          <group
            key={idx}
            ref={(el) => {
              obstacleMeshesRef.current[idx] = el;
            }}
            position={[ob.lane * LANE_WIDTH, 0, ob.z]}
          >
            {ob.kind === 'cone' ? (
              <mesh position={[0, 0.42, 0]} material={mats.orange}>
                <coneGeometry args={[0.3, 0.84, 8]} />
              </mesh>
            ) : (
              <group>
                <mesh
                  position={[0, 0.6, 0]}
                  material={ob.kind === 'car_red' ? mats.red : mats.blue}
                >
                  <boxGeometry args={[1.75, 0.82, 3.3]} />
                </mesh>
                <mesh position={[0, 1.24, -0.2]} material={mats.cream}>
                  <boxGeometry args={[1.45, 0.56, 1.85]} />
                </mesh>
                {[-0.86, 0.86].map((wx) =>
                  [-1.05, 1.05].map((wz) => (
                    <mesh key={`${wx}-${wz}`} position={[wx, 0.34, wz]} rotation={[0, 0, Math.PI / 2]} material={mats.dark}>
                      <cylinderGeometry args={[0.34, 0.34, 0.22, 10]} />
                    </mesh>
                  )),
                )}
              </group>
            )}
          </group>
        ))}

        {/* Player's yellow scooter/bike handlebars & hands */}
        <group ref={handlebarRef} position={[0, 1.08, 1.45]}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={mats.dark}>
            <cylinderGeometry args={[0.025, 0.025, 0.88, 8]} />
          </mesh>
          <mesh position={[0, -0.14, 0.05]} material={mats.yellow}>
            <boxGeometry args={[0.26, 0.34, 0.16]} />
          </mesh>
          {[-0.36, 0.36].map((hx) => (
            <mesh key={hx} position={[hx, 0.02, 0.04]} material={mats.skin}>
              <boxGeometry args={[0.11, 0.09, 0.12]} />
            </mesh>
          ))}
        </group>
      </group>
    );
  }

  // Cozy sunlit Brew & Bloom Café scene with Maya!
  return (
    <group name="date_cafe_scene">
      <color attach="background" args={['#F5E4CA']} />
      <ambientLight intensity={0.62} color="#FFF3DC" />
      <directionalLight position={[4, 7, 4]} intensity={1.7} color="#FFE4B8" />
      <pointLight position={[0, 2.5, -0.8]} color="#FFD699" intensity={5} distance={9} />

      {/* Warm café floor & backing wall */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[14, 0.04, 12]} />
        <meshStandardMaterial color="#B58052" roughness={0.85} />
      </mesh>
      <mesh position={[0, 2.2, -3.2]} material={mats.cream}>
        <boxGeometry args={[14, 4.8, 0.2]} />
      </mesh>
      {/* Café Sign */}
      <mesh position={[0, 2.45, -3.05]} material={mats.sweater}>
        <boxGeometry args={[2.6, 0.65, 0.08]} />
      </mesh>

      {/* Café Table */}
      <mesh position={[0, 0.42, 0.1]} material={mats.dark}>
        <cylinderGeometry args={[0.07, 0.12, 0.84, 8]} />
      </mesh>
      <mesh position={[0, 0.85, 0.1]} material={mats.wood} castShadow receiveShadow>
        <cylinderGeometry args={[0.82, 0.82, 0.06, 18]} />
      </mesh>

      {/* Pasta plate & candle */}
      <group position={[0, 0.89, 0.36]}>
        <mesh material={mats.cream}>
          <cylinderGeometry args={[0.21, 0.17, 0.03, 12]} />
        </mesh>
        <mesh position={[0, 0.035, 0]} material={mats.pasta}>
          <dodecahedronGeometry args={[0.11, 0]} />
        </mesh>
        <mesh position={[0, 0.07, 0]} material={mats.sauce}>
          <sphereGeometry args={[0.048, 8, 6]} />
        </mesh>
      </group>
      <mesh position={[-0.36, 0.94, 0.05]} material={mats.cream}>
        <cylinderGeometry args={[0.045, 0.05, 0.14, 8]} />
      </mesh>
      <mesh position={[-0.36, 1.03, 0.05]}>
        <sphereGeometry args={[0.028, 8, 6]} />
        <meshBasicMaterial color="#FFE184" />
      </mesh>

      {/* Maya seated across from the player! */}
      <group ref={mayaGroupRef} position={[0, 0.12, -0.92]}>
        <mesh position={[0, 0.88, 0]} material={mats.sweater} castShadow>
          <boxGeometry args={[0.48, 0.56, 0.3]} />
        </mesh>
        <mesh position={[0, 1.36, 0]} material={mats.skin} castShadow>
          <boxGeometry args={[0.32, 0.34, 0.3]} />
        </mesh>
        <mesh position={[0, 1.54, -0.02]} material={mats.hair} castShadow>
          <boxGeometry args={[0.38, 0.18, 0.36]} />
        </mesh>
        <mesh position={[-0.18, 1.34, -0.04]} material={mats.hair}>
          <boxGeometry args={[0.1, 0.42, 0.24]} />
        </mesh>
        <mesh position={[0.18, 1.34, -0.04]} material={mats.hair}>
          <boxGeometry args={[0.1, 0.42, 0.24]} />
        </mesh>
        {/* Eyes & smile (shifts slightly if attachment drops low!) */}
        {[-0.075, 0.075].map((ex, i) => (
          <mesh key={i} position={[ex, 1.38, 0.155]} material={mats.hair}>
            <boxGeometry args={[0.04, 0.045, 0.015]} />
          </mesh>
        ))}
        <mesh
          position={[0, 1.27, 0.156]}
          rotation={[0, 0, attachment < 45 ? 0.18 : 0]}
          material={mats.sweater}
        >
          <boxGeometry args={[attachment >= 60 ? 0.12 : 0.08, 0.022, 0.015]} />
        </mesh>
      </group>
    </group>
  );
}
