import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { Bedroom } from '../environment/Bedroom';
import { MyopiaPostProcess } from '../game/MyopiaPostProcess';
import { CAMERA_CONFIG, ROOM_CONFIG } from '../game/GameConfig';
import { useCutsceneStore } from '../../store/cutsceneStore';
import { useVisionStore } from '../../store/visionStore';
import { CutsceneCharacter } from '../story/CutsceneCharacter';
import {
  CafeExteriorSet,
  CafeInteriorSet,
  CuteScooter,
  HousePorchSet,
} from '../story/StoryProps';
import {
  createAlarmClockTexture,
  createStorySkyTexture,
} from '../story/StoryTextures';

function easeOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Hand-directed multi-shot 3D Storymode Cinema!
 * - `wake_up`: Runs INSIDE the real `<Bedroom />` with `<MyopiaPostProcess />` blur,
 *   flashing `08:58` digital alarm clock, and grinning Brother peeking through the cracked door!
 * - `date_departure`: Full sunlit suburban porch, phone check, hopping onto the vintage scooter & zipping off!
 * - `cafe_arrival`: Brew & Bloom Café exterior with painted sign, awning, string lights, Maya waving,
 *   and a hilarious wobbly traffic-cone arrival gag if the bike ride was bumpy!
 * - `date_ending`: Warm Brew & Bloom Café interior transforming between golden sunset (`good`),
 *   cozy amber dusk (`mid`), and rainy window / spilled glass / march-out (`bad`).
 */
export function CutsceneScene() {
  const { camera } = useThree();
  const activeCutscene = useCutsceneStore((s) => s.activeCutscene);

  // Restore standard gameplay FOV cleanly whenever leaving any cutscene
  useEffect(() => {
    return () => {
      const cam = camera as THREE.PerspectiveCamera;
      if (cam.isPerspectiveCamera && cam.fov !== CAMERA_CONFIG.fov) {
        cam.fov = CAMERA_CONFIG.fov;
        cam.updateProjectionMatrix();
      }
    };
  }, [camera]);

  if (activeCutscene === 'wake_up') return <WakeUpAct />;
  if (activeCutscene === 'date_departure') return <DateDepartureAct />;
  if (activeCutscene === 'cafe_arrival') return <CafeArrivalAct />;
  return <DateEndingAct />;
}

/** ACT I — INSIDE THE REAL BEDROOM (authentic myopia blur + alarm clock + brother peeking!) */
function WakeUpAct() {
  const { camera } = useThree();
  const beatIndex = useCutsceneStore((s) => s.beatIndex);
  const beatTimeRef = useRef(0);
  const alarmTex = useMemo(() => createAlarmClockTexture(), []);
  const alarmRef = useRef<THREE.Group>(null);
  const posTmp = useMemo(() => new THREE.Vector3(), []);
  const lookTmp = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => () => alarmTex.dispose(), [alarmTex]);
  useEffect(() => {
    beatTimeRef.current = 0;
  }, [beatIndex]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    beatTimeRef.current += dt;
    const bt = beatTimeRef.current;
    const g = clock.getElapsedTime();

    // Subtle alarm clock rattle during Beat 0!
    if (alarmRef.current) {
      if (beatIndex === 0 && (bt % 0.72) < 0.25) {
        alarmRef.current.rotation.z = Math.sin(g * 55) * 0.09;
      } else {
        alarmRef.current.rotation.z *= 0.85;
      }
    }

    const cam = camera as THREE.PerspectiveCamera;
    if (beatIndex === 0) {
      // Shot 1: Groggy sideways wake-up off the bed pillow → drifts over to the EMPTY nightstand!
      const p = easeOutCubic(bt / 3.4);
      posTmp.set(
        THREE.MathUtils.lerp(-2.55, -1.95, p),
        THREE.MathUtils.lerp(0.95, 1.38, p) + Math.sin(g * 1.4) * 0.025,
        THREE.MathUtils.lerp(-1.55, -1.85, p),
      );
      const panPanic = bt > 2.2 ? Math.sin((bt - 2.2) * 3.8) * 0.45 : 0;
      lookTmp.set(-3.65, THREE.MathUtils.lerp(0.68, 0.78, p), -2.92 + panPanic * 0.75);
      cam.position.lerp(posTmp, 1 - Math.exp(-5 * dt));
      cam.lookAt(lookTmp);
      cam.rotation.z += Math.sin(g * 1.1) * 0.015 + (1 - p) * 0.14;
      cam.fov = THREE.MathUtils.lerp(cam.fov, 58, 1 - Math.exp(-4 * dt));
      cam.updateProjectionMatrix();
    } else if (beatIndex === 1) {
      // Shot 2: Whip pan across the sunlit bedroom to the cracked entrance door where Brother grins!
      const p = easeOutCubic(bt / 2.2);
      posTmp.set(THREE.MathUtils.lerp(-0.4, 0.55, p), 1.44 + Math.sin(g * 1.8) * 0.02, 0.25 + p * 0.45);
      lookTmp.set(1.55, 1.36, 3.38);
      cam.position.lerp(posTmp, 1 - Math.exp(-5.5 * dt));
      cam.lookAt(lookTmp);
      cam.fov = THREE.MathUtils.lerp(cam.fov, 48, 1 - Math.exp(-5 * dt));
      cam.updateProjectionMatrix();
    } else {
      // Shot 3: Comic pull-back wide shot showing the messy search ahead across the whole bedroom!
      const p = easeOutCubic(bt / 3.0);
      posTmp.set(THREE.MathUtils.lerp(0.65, 2.25, p), THREE.MathUtils.lerp(1.58, 1.92, p), THREE.MathUtils.lerp(1.9, 2.55, p));
      lookTmp.set(-1.35, 0.95, -0.8);
      cam.position.lerp(posTmp, 1 - Math.exp(-3.6 * dt));
      cam.lookAt(lookTmp);
      cam.fov = THREE.MathUtils.lerp(cam.fov, 60, 1 - Math.exp(-4 * dt));
      cam.updateProjectionMatrix();
    }
  });

  return (
    <>
      <color attach="background" args={['#E9DFCE']} />
      <ambientLight intensity={0.32} color="#FFF4E3" />
      <hemisphereLight args={['#FFF2D8', '#8C6C50', 0.96]} />
      <directionalLight
        position={[1.8, 5.2, -9.0]}
        intensity={2.35}
        color="#FFE9C2"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5.5}
        shadow-camera-right={5.5}
        shadow-camera-top={5.5}
        shadow-camera-bottom={-5.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />
      <pointLight position={[0.25, ROOM_CONFIG.height - 0.92, -0.05]} color="#FFE0AE" intensity={5.4} distance={10} decay={2} />
      <pointLight position={[-3.5, 1.05, -2.9]} color="#FFCF87" intensity={1.9} distance={4.0} decay={2} />
      {/* Warm hallway backlight spilling around the cracked door! */}
      <pointLight position={[1.65, 1.5, 4.4]} color="#FFE1A8" intensity={5.5} distance={6.5} decay={2} />

      <ContactShadows
        position={[0, 0.004, 0]}
        opacity={0.34}
        scale={10}
        blur={2.1}
        far={2.4}
        frames={1}
        resolution={256}
        color="#3D2A1B"
      />

      {/* REAL bedroom environment with door cracked ajar for Brother's peek! */}
      <Physics paused gravity={[0, -22, 0]}>
        <Bedroom cutsceneDoorOpen cutsceneDoorAngle={-0.98} />
      </Physics>

      {/* Live digital alarm clock rattling on the bedside table! */}
      <group ref={alarmRef} position={[-3.66, 0.71, -2.7]} rotation={[0, 1.15, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.22, 0.11, 0.09]} />
          <meshStandardMaterial color="#3A312A" roughness={0.5} flatShading />
        </mesh>
        <mesh position={[0, 0, 0.048]}>
          <planeGeometry args={[0.18, 0.085]} />
          <meshBasicMaterial map={alarmTex} />
        </mesh>
      </group>

      {/* Mischievous Brother physically peeking around the cracked bedroom door! */}
      <CutsceneCharacter
        role="brother"
        pose={beatIndex === 1 ? 'peek_door' : 'wave'}
        mood="grin"
        speaking={beatIndex === 1}
        position={[1.38, 0, 3.48]}
        rotation={[0, Math.PI + 0.16, 0]}
        headYaw={0.14}
      />

      {/* Real depth-aware myopia blur makes waking up blind feel unmistakably authentic! */}
      <MyopiaPostProcess />
    </>
  );
}

/** ACT II — SUNLIT FRONT PORCH & SCOOTER DEPARTURE */
function DateDepartureAct() {
  const { camera } = useThree();
  const beatIndex = useCutsceneStore((s) => s.beatIndex);
  const equippedId = useVisionStore((s) => s.equippedId);
  const skyTex = useMemo(() => createStorySkyTexture('morning'), []);
  const scooterRef = useRef<THREE.Group>(null);
  const youRef = useRef<THREE.Group>(null);
  const beatTimeRef = useRef(0);
  const riderMountedRef = useRef(false);

  useEffect(() => () => skyTex.dispose(), [skyTex]);
  useEffect(() => {
    beatTimeRef.current = 0;
    if (beatIndex === 0) riderMountedRef.current = false;
  }, [beatIndex]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    beatTimeRef.current += dt;
    const bt = beatTimeRef.current;
    const cam = camera as THREE.PerspectiveCamera;

    if (beatIndex === 0) {
      // Establishing sunlit neighborhood crane glide toward YOU checking Maya's text on the porch!
      const p = easeOutCubic(bt / 3.8);
      cam.position.set(
        THREE.MathUtils.lerp(4.4, 2.2, p),
        THREE.MathUtils.lerp(2.7, 1.55, p),
        THREE.MathUtils.lerp(6.8, 3.6, p),
      );
      cam.lookAt(-0.1, 1.25, -0.4);
      cam.fov = THREE.MathUtils.lerp(cam.fov, 46, 1 - Math.exp(-4 * dt));
      cam.updateProjectionMatrix();

      if (youRef.current) {
        const walkP = Math.min(1, bt / 1.9);
        youRef.current.position.set(-0.2, 0.14 * (1 - walkP), THREE.MathUtils.lerp(-1.55, -0.1, walkP));
        youRef.current.rotation.set(0, 0.18, 0);
      }
      if (scooterRef.current) {
        scooterRef.current.position.set(0.35, 0, 2.35);
        scooterRef.current.rotation.set(0, Math.PI / 2, 0);
      }
    } else {
      // Hero three-quarter shot as YOU hop onto the yellow scooter & blast off down the sunny road!
      const mountPhase = Math.min(1, bt / 0.9);
      const ridePhase = Math.max(0, bt - 1.35);
      const travelX = 0.35 + ridePhase * ridePhase * 3.1;
      riderMountedRef.current = bt > 0.72;

      if (scooterRef.current) {
        scooterRef.current.position.set(travelX, 0, 2.35);
        scooterRef.current.rotation.set(0, Math.PI / 2, -Math.min(0.06, ridePhase * 0.03));
      }
      if (youRef.current) {
        if (!riderMountedRef.current) {
          youRef.current.position.set(
            THREE.MathUtils.lerp(-0.2, 0.15, mountPhase),
            Math.sin(mountPhase * Math.PI) * 0.36,
            THREE.MathUtils.lerp(-0.1, 2.35, mountPhase),
          );
          youRef.current.rotation.set(0, THREE.MathUtils.lerp(0.18, Math.PI / 2, mountPhase), 0);
        } else {
          youRef.current.position.set(travelX - 0.18, 0.08, 2.35);
          youRef.current.rotation.set(0, Math.PI / 2, 0);
        }
      }

      cam.position.set(
        THREE.MathUtils.lerp(-2.5, -1.6, Math.min(1, bt / 3.0)),
        1.48,
        THREE.MathUtils.lerp(5.8, 5.2, Math.min(1, bt / 3.0)),
      );
      cam.lookAt(Math.min(8.5, travelX * 0.85), 1.05, 2.3);
      cam.fov = THREE.MathUtils.lerp(cam.fov, 50, 1 - Math.exp(-4 * dt));
      cam.updateProjectionMatrix();
    }
  });

  return (
    <>
      <color attach="background" args={['#9ED0ED']} />
      <mesh position={[0, 8, -28]}>
        <planeGeometry args={[80, 32]} />
        <meshBasicMaterial map={skyTex} />
      </mesh>
      <ambientLight intensity={0.48} color="#FFF7E8" />
      <hemisphereLight args={['#BBE0F7', '#7F9E68', 0.9]} />
      <directionalLight
        position={[9, 14, 10]}
        intensity={2.25}
        color="#FFE9BF"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0005}
      />
      <fog attach="fog" args={['#CFE5F0', 22, 54]} />

      <HousePorchSet />
      <CuteScooter
        ref={scooterRef}
        headlampOn={beatIndex === 1}
        wheelsSpinning={beatIndex === 1}
        position={[0.35, 0, 2.35]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <CutsceneCharacter
        ref={youRef}
        role="you"
        glasses={equippedId}
        pose={beatIndex === 0 ? 'phone_read' : 'ride_scooter'}
        mood={beatIndex === 0 ? 'shock' : 'grin'}
        speaking={beatIndex === 1}
        showProp={beatIndex === 0 ? 'phone' : 'none'}
        position={[-0.2, 0, -0.1]}
      />
    </>
  );
}

/** ACT III — BREW & BLOOM CAFÉ EXTERIOR (clean glide vs hilarious traffic-cone arrival!) */
function CafeArrivalAct() {
  const { camera } = useThree();
  const beatIndex = useCutsceneStore((s) => s.beatIndex);
  const variant = useCutsceneStore((s) => s.variant);
  const equippedId = useVisionStore((s) => s.equippedId);
  const bumpy = variant === 'bumpy';
  const skyTex = useMemo(() => createStorySkyTexture('golden'), []);
  const scooterRef = useRef<THREE.Group>(null);
  const youRef = useRef<THREE.Group>(null);
  const beatTimeRef = useRef(0);

  useEffect(() => () => skyTex.dispose(), [skyTex]);
  useEffect(() => {
    beatTimeRef.current = 0;
  }, [beatIndex]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    beatTimeRef.current += dt;
    const bt = beatTimeRef.current;
    const cam = camera as THREE.PerspectiveCamera;

    const arrivalP = easeOutCubic(Math.min(1, bt / 1.55));
    const scooterX = beatIndex === 0 ? THREE.MathUtils.lerp(-5.6, -1.15, arrivalP) : -1.15;

    if (scooterRef.current) {
      scooterRef.current.position.set(scooterX, 0, 1.35);
      const wobble = bumpy && beatIndex === 0 && bt > 1.0 && bt < 2.2 ? Math.sin(bt * 24) * 0.07 : 0;
      scooterRef.current.rotation.set(0, Math.PI / 2 - 0.14, wobble);
    }

    if (youRef.current) {
      if (beatIndex === 0) {
        youRef.current.position.set(scooterX - 0.15, 0.08, 1.35);
        youRef.current.rotation.set(0, Math.PI / 2 - 0.14, 0);
      } else {
        const dismount = easeOutCubic(Math.min(1, bt / 0.8));
        youRef.current.position.set(
          THREE.MathUtils.lerp(-1.25, -0.45, dismount),
          0,
          THREE.MathUtils.lerp(1.35, 0.55, dismount),
        );
        youRef.current.rotation.set(0, 1.15, 0);
      }
    }

    if (beatIndex === 0) {
      // Shot 1: Sweeping curb shot punching in on the cone (if bumpy!) & Maya's reaction!
      cam.position.set(
        THREE.MathUtils.lerp(1.8, bumpy ? -0.35 : 0.9, easeOutCubic(bt / 3.0)),
        THREE.MathUtils.lerp(1.72, bumpy ? 1.25 : 1.52, easeOutCubic(bt / 3.0)),
        THREE.MathUtils.lerp(5.2, bumpy ? 3.55 : 4.6, easeOutCubic(bt / 3.0)),
      );
      cam.lookAt(bumpy ? -0.3 : 0.1, 1.18, -0.35);
      cam.fov = THREE.MathUtils.lerp(cam.fov, bumpy ? 42 : 48, 1 - Math.exp(-4 * dt));
      cam.updateProjectionMatrix();
    } else {
      // Shot 2: Classic comedy two-shot outside Brew & Bloom sign as YOU shrug shamelessly!
      cam.position.lerp(new THREE.Vector3(0.45, 1.52, 4.35), 1 - Math.exp(-4.5 * dt));
      cam.lookAt(0.15, 1.28, -0.2);
      cam.fov = THREE.MathUtils.lerp(cam.fov, 46, 1 - Math.exp(-4 * dt));
      cam.updateProjectionMatrix();
    }
  });

  return (
    <>
      <color attach="background" args={['#E7B98A']} />
      <mesh position={[0, 8, -20]}>
        <planeGeometry args={[60, 28]} />
        <meshBasicMaterial map={skyTex} />
      </mesh>
      <ambientLight intensity={0.46} color="#FFF0D6" />
      <hemisphereLight args={['#FFD8A8', '#7C624A', 0.85]} />
      <directionalLight
        position={[-7, 10, 9]}
        intensity={2.15}
        color="#FFDAA6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0005}
      />

      <CafeExteriorSet bumpy={bumpy} />
      <CuteScooter
        ref={scooterRef}
        withCone={bumpy}
        headlampOn
        wheelsSpinning={beatIndex === 0}
        position={[-1.15, 0, 1.35]}
        rotation={[0, Math.PI / 2 - 0.14, 0]}
      />

      <CutsceneCharacter
        ref={youRef}
        role="you"
        glasses={equippedId}
        pose={beatIndex === 0 ? 'ride_scooter' : 'shrug'}
        mood={bumpy ? 'awkward' : 'smile'}
        speaking={beatIndex === 1}
        position={[-1.15, 0, 1.35]}
      />

      <CutsceneCharacter
        role="maya"
        pose={beatIndex === 0 ? (bumpy ? 'shock' : 'wave') : bumpy ? 'shrug' : 'idle'}
        mood={beatIndex === 0 ? (bumpy ? 'shock' : 'smile') : 'grin'}
        speaking={beatIndex === 0}
        showProp="matcha"
        position={[1.05, 0, -0.38]}
        rotation={[0, -0.45, 0]}
      />
    </>
  );
}

/** EPILOGUE — BREW & BLOOM CAFÉ INTERIOR (`good` / `mid` / `bad` cinema endings!) */
function DateEndingAct() {
  const { camera } = useThree();
  const beatIndex = useCutsceneStore((s) => s.beatIndex);
  const variant = useCutsceneStore((s) => s.variant);
  const equippedId = useVisionStore((s) => s.equippedId);
  const tier: 'good' | 'mid' | 'bad' =
    variant === 'good' || variant === 'bad' ? variant : 'mid';
  const mayaRef = useRef<THREE.Group>(null);
  const sweatRef = useRef<THREE.Mesh>(null);
  const beatTimeRef = useRef(0);

  useEffect(() => {
    beatTimeRef.current = 0;
  }, [beatIndex]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    beatTimeRef.current += dt;
    const bt = beatTimeRef.current;
    const t = clock.getElapsedTime();
    const cam = camera as THREE.PerspectiveCamera;

    if (tier === 'bad' && mayaRef.current) {
      if (beatIndex === 0) {
        mayaRef.current.position.set(1.05, 0, 0.05);
        mayaRef.current.rotation.set(0, -Math.PI / 2, 0);
      } else {
        // Maya briskly marches out the café!
        mayaRef.current.position.set(1.05 + bt * 1.45, 0, 0.12);
        mayaRef.current.rotation.set(0, Math.PI / 2, 0);
      }
    }

    if (sweatRef.current) {
      sweatRef.current.position.y = 1.24 - ((t * 0.45) % 0.16);
    }

    if (tier === 'good') {
      const orbit = Math.sin(t * 0.28) * 0.8;
      cam.position.lerp(new THREE.Vector3(orbit, beatIndex === 0 ? 1.42 : 1.38, beatIndex === 0 ? 3.25 : 2.95), 1 - Math.exp(-3.5 * dt));
      cam.lookAt(0, 1.18, -0.15);
      cam.fov = THREE.MathUtils.lerp(cam.fov, 44, 1 - Math.exp(-4 * dt));
    } else if (tier === 'mid') {
      const sway = Math.sin(t * 0.35) * 0.65;
      cam.position.lerp(new THREE.Vector3(sway, 1.48, 3.35), 1 - Math.exp(-3.5 * dt));
      cam.lookAt(0, 1.18, -0.15);
      cam.fov = THREE.MathUtils.lerp(cam.fov, 46, 1 - Math.exp(-4 * dt));
    } else {
      // Deadpan lonely slow pull-back on Bad ending!
      const pull = easeOutCubic(Math.min(1, bt / 4.0));
      cam.position.lerp(
        new THREE.Vector3(beatIndex === 0 ? -0.35 : 0.25, 1.45 + pull * 0.32, beatIndex === 0 ? 3.15 : 3.2 + pull * 1.25),
        1 - Math.exp(-3.2 * dt),
      );
      cam.lookAt(beatIndex === 0 ? 0.1 : -0.45, 1.12, -0.1);
      cam.fov = THREE.MathUtils.lerp(cam.fov, 48, 1 - Math.exp(-4 * dt));
    }
    cam.updateProjectionMatrix();
  });

  const isBad = tier === 'bad';
  const isGood = tier === 'good';

  return (
    <>
      <color attach="background" args={[isBad ? '#2B3642' : isGood ? '#F2CEAA' : '#D9BFA4']} />
      <ambientLight intensity={isBad ? 0.3 : 0.5} color={isBad ? '#B8CEE3' : '#FFF1D9'} />
      <hemisphereLight
        args={[isBad ? '#6E8CA8' : '#FFE3BC', isBad ? '#3C3C42' : '#7C573C', isBad ? 0.45 : 0.85]}
      />
      <directionalLight
        position={[-4, 5, 3]}
        intensity={isBad ? 0.75 : isGood ? 2.2 : 1.55}
        color={isBad ? '#99BADB' : '#FFD396'}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      {/* Warm flickering table candle light */}
      <pointLight
        position={[0, 1.35, 0.1]}
        color="#FFCA7A"
        intensity={isBad ? 1.5 : 4.2}
        distance={6}
        decay={2}
      />

      <CafeInteriorSet tier={tier} />

      {/* YOU seated on the left chair */}
      <CutsceneCharacter
        role="you"
        glasses={equippedId}
        pose={isBad ? (beatIndex === 0 ? 'sit_awkward' : 'facepalm') : isGood ? 'sit_laugh' : 'sit_shrug'}
        mood={isBad ? 'awkward' : isGood ? 'laugh' : 'smile'}
        speaking={beatIndex === 1}
        position={[-0.95, 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
      />

      {/* Comic blue anime sweat-drop on Bad ending! */}
      {isBad && (
        <mesh ref={sweatRef} position={[-0.86, 1.24, 0.24]}>
          <coneGeometry args={[0.045, 0.13, 8]} />
          <meshBasicMaterial color="#7CC5F2" />
        </mesh>
      )}

      {/* Maya seated across (or standing up & marching out on Bad!) */}
      <CutsceneCharacter
        ref={mayaRef}
        role="maya"
        pose={isBad ? (beatIndex === 0 ? 'idle' : 'march_out') : isGood ? 'sit_laugh' : 'sit_cafe'}
        mood={isBad ? 'frown' : isGood ? 'laugh' : 'grin'}
        speaking={beatIndex === 0}
        showProp={isBad ? 'tote' : 'none'}
        position={[0.95, 0, 0]}
        rotation={[0, -Math.PI / 2, 0]}
      />
    </>
  );
}
