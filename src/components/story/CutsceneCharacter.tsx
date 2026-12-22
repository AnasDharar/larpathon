import { forwardRef, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export type CharacterRole = 'you' | 'brother' | 'maya';

export type CharacterPose =
  | 'idle'
  | 'walk'
  | 'wave'
  | 'peek_door'
  | 'phone_read'
  | 'ride_scooter'
  | 'shrug'
  | 'shock'
  | 'sit_cafe'
  | 'sit_laugh'
  | 'sit_shrug'
  | 'sit_awkward'
  | 'facepalm'
  | 'march_out';

export type CharacterMood = 'neutral' | 'sleepy' | 'smile' | 'grin' | 'laugh' | 'shock' | 'awkward' | 'frown';

interface CutsceneCharacterProps {
  role: CharacterRole;
  pose?: CharacterPose;
  mood?: CharacterMood;
  speaking?: boolean;
  glasses?: 'none' | 'old_spectacles' | 'actual_spectacles';
  position?: [number, number, number];
  rotation?: [number, number, number];
  headYaw?: number;
  headPitch?: number;
  scale?: number;
  showProp?: 'phone' | 'tote' | 'matcha' | 'none';
}

function makeMat(color: string, roughness = 0.82, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
  });
}

/**
 * Articulated stylized low-poly character rig for all Storymode cutscenes.
 * Features shoes, jointed legs, hoodie/cardigan details, shoulder→forearm→hand arms,
 * neck, sculpted head, ears, distinct styled hair, blinking eyes, animated eyebrows,
 * talking mouth, optional spectacles (synced to equipped pair!), and handheld props.
 */
export const CutsceneCharacter = forwardRef<THREE.Group, CutsceneCharacterProps>(
  function CutsceneCharacter(
    {
      role,
      pose = 'idle',
      mood = 'neutral',
      speaking = false,
      glasses = 'none',
      position = [0, 0, 0],
      rotation = [0, 0, 0],
      headYaw = 0,
      headPitch = 0,
      scale = 1,
      showProp = 'none',
    },
    ref,
  ) {
    const bodyRef = useRef<THREE.Group>(null);
    const headRef = useRef<THREE.Group>(null);
    const leftLegRef = useRef<THREE.Group>(null);
    const rightLegRef = useRef<THREE.Group>(null);
    const leftShinRef = useRef<THREE.Group>(null);
    const rightShinRef = useRef<THREE.Group>(null);
    const leftArmRef = useRef<THREE.Group>(null);
    const rightArmRef = useRef<THREE.Group>(null);
    const leftForearmRef = useRef<THREE.Group>(null);
    const rightForearmRef = useRef<THREE.Group>(null);
    const leftEyeRef = useRef<THREE.Mesh>(null);
    const rightEyeRef = useRef<THREE.Mesh>(null);
    const leftBrowRef = useRef<THREE.Mesh>(null);
    const rightBrowRef = useRef<THREE.Mesh>(null);
    const mouthRef = useRef<THREE.Mesh>(null);
    const blinkTimerRef = useRef(1.8 + Math.random() * 2.2);

    const mats = useMemo(() => {
      if (role === 'you') {
        return {
          skin: makeMat('#E5B28C', 0.72),
          skinShade: makeMat('#D19973', 0.76),
          hair: makeMat('#3A281D', 0.9),
          top: makeMat('#667D66', 0.9), // sage-olive cozy hoodie
          topAccent: makeMat('#F2E9D8', 0.9), // cream drawstrings / inner tee
          topPocket: makeMat('#556B55', 0.92),
          pants: makeMat('#344052', 0.9), // dark rolled denim
          shoe: makeMat('#EFE6D6', 0.78),
          sole: makeMat('#8F5C3F', 0.88),
          blush: makeMat('#DC8B7E', 0.88),
          dark: makeMat('#241B15', 0.75),
          mouth: makeMat('#8B423D', 0.7),
          brass: makeMat('#C9A255', 0.34, 0.75),
          frameDark: makeMat('#231812', 0.48),
          lensGlass: new THREE.MeshStandardMaterial({
            color: '#DCEEF7',
            roughness: 0.08,
            metalness: 0.1,
            transparent: true,
            opacity: 0.28,
          }),
          phoneBody: makeMat('#262B31', 0.4, 0.5),
          phoneScreen: new THREE.MeshBasicMaterial({ color: '#CBE9F8' }),
          tote: makeMat('#DFC7A7', 0.92),
          matcha: makeMat('#7FA86A', 0.45),
        };
      }
      if (role === 'brother') {
        return {
          skin: makeMat('#E8B894', 0.72),
          skinShade: makeMat('#D19B77', 0.76),
          hair: makeMat('#2A1E17', 0.9),
          top: makeMat('#3F7D85', 0.86), // matches BrotherNPC teal hoodie!
          topAccent: makeMat('#F2E7D3', 0.9),
          topPocket: makeMat('#2E6168', 0.9),
          pants: makeMat('#3D4250', 0.9),
          shoe: makeMat('#C95F42', 0.78),
          sole: makeMat('#EFE8DC', 0.85),
          blush: makeMat('#E09585', 0.88),
          dark: makeMat('#241B15', 0.75),
          mouth: makeMat('#8B423D', 0.7),
          brass: makeMat('#C9A255', 0.34, 0.75),
          frameDark: makeMat('#231812', 0.48),
          lensGlass: makeMat('#DCEEF7', 0.2),
          phoneBody: makeMat('#262B31', 0.4, 0.5),
          phoneScreen: new THREE.MeshBasicMaterial({ color: '#CBE9F8' }),
          tote: makeMat('#DFC7A7', 0.92),
          matcha: makeMat('#7FA86A', 0.45),
        };
      }
      // Maya
      return {
        skin: makeMat('#E9BA97', 0.7),
        skinShade: makeMat('#D49F7A', 0.74),
        hair: makeMat('#2A1C19', 0.88),
        top: makeMat('#9E4B5B', 0.88), // warm berry-rose cardigan
        topAccent: makeMat('#FAF1E4', 0.9), // cream inner tee
        topPocket: makeMat('#833C4A', 0.9),
        pants: makeMat('#2F3542', 0.9), // tailored dark skirt/trousers
        shoe: makeMat('#5A3828', 0.7), // warm leather ankle boots
        sole: makeMat('#2C1E17', 0.85),
        blush: makeMat('#DF8D89', 0.88),
        dark: makeMat('#241B15', 0.75),
        mouth: makeMat('#99464A', 0.65),
        brass: makeMat('#D9AF5E', 0.32, 0.78),
        frameDark: makeMat('#231812', 0.48),
        lensGlass: makeMat('#DCEEF7', 0.2),
        phoneBody: makeMat('#E8D3CE', 0.45, 0.2),
        phoneScreen: new THREE.MeshBasicMaterial({ color: '#FCE5EE' }),
        tote: makeMat('#E8D6BC', 0.92),
        matcha: makeMat('#7FAF68', 0.42),
      };
    }, [role]);

    useEffect(() => {
      return () => {
        Object.values(mats).forEach((m) => m.dispose());
      };
    }, [mats]);

    useFrame(({ clock }, rawDelta) => {
      const dt = Math.min(rawDelta, 0.05);
      const t = clock.getElapsedTime();
      const b = 1 - Math.exp(-9 * dt);

      const lerp = (obj: THREE.Object3D | null, prop: 'x' | 'y' | 'z', target: number, isPos = false) => {
        if (!obj) return;
        if (isPos) obj.position[prop] += (target - obj.position[prop]) * b;
        else obj.rotation[prop] += (target - obj.rotation[prop]) * b;
      };

      // Subtle breathing + pose body height/lean
      let bodyY = Math.sin(t * 2.1 + (role === 'maya' ? 1 : 0)) * 0.012;
      let bodyRotX = 0;
      let bodyRotZ = 0;

      // Default neutral arm/leg targets
      let lLegX = 0;
      let rLegX = 0;
      let lShinX = 0;
      let rShinX = 0;
      let lArmX = 0.08;
      let rArmX = 0.08;
      let lArmZ = 0.14;
      let rArmZ = -0.14;
      let lForeX = -0.18;
      let rForeX = -0.18;
      let hYaw = headYaw;
      let hPitch = headPitch;
      let hRoll = 0;

      if (pose === 'walk' || pose === 'march_out') {
        const freq = pose === 'march_out' ? 9.5 : 6.4;
        const swing = Math.sin(t * freq) * (pose === 'march_out' ? 0.56 : 0.42);
        lLegX = swing;
        rLegX = -swing;
        lShinX = Math.max(0, -swing * 0.55);
        rShinX = Math.max(0, swing * 0.55);
        lArmX = -swing * 0.65;
        rArmX = swing * 0.65;
        lForeX = -0.35;
        rForeX = -0.35;
        bodyY = Math.abs(Math.sin(t * freq)) * 0.045;
        bodyRotX = pose === 'march_out' ? 0.08 : 0.03;
      } else if (pose === 'wave') {
        rArmX = -2.35;
        rArmZ = -0.38 - Math.sin(t * 8.5) * 0.28;
        rForeX = -0.35 + Math.sin(t * 8.5) * 0.22;
        lArmX = 0.12;
        lArmZ = 0.22;
        lForeX = -0.3;
        bodyRotZ = Math.sin(t * 3.0) * 0.03;
        hRoll = 0.08;
      } else if (pose === 'peek_door') {
        bodyRotZ = -0.22;
        bodyRotX = 0.06;
        lArmX = -0.85;
        lArmZ = 0.55;
        lForeX = -0.7;
        rArmX = -2.0;
        rArmZ = -0.35 - Math.sin(t * 7.5) * 0.24;
        rForeX = -0.45;
        hRoll = -0.1;
      } else if (pose === 'phone_read') {
        rArmX = -0.95;
        rArmZ = -0.18;
        rForeX = -1.15;
        lArmX = -0.72;
        lArmZ = 0.22;
        lForeX = -0.95;
        hPitch = 0.28;
      } else if (pose === 'ride_scooter') {
        bodyY = -0.14;
        bodyRotX = 0.16;
        lLegX = -1.05;
        rLegX = -1.05;
        lShinX = 1.1;
        rShinX = 1.1;
        lArmX = -0.92;
        rArmX = -0.92;
        lArmZ = 0.22;
        rArmZ = -0.22;
        lForeX = -0.42;
        rForeX = -0.42;
        hPitch = -0.06;
      } else if (pose === 'shrug') {
        lArmX = -0.65;
        rArmX = -0.65;
        lArmZ = 0.68;
        rArmZ = -0.68;
        lForeX = -1.05;
        rForeX = -1.05;
        hRoll = Math.sin(t * 2.5) * 0.08;
      } else if (pose === 'shock') {
        lArmX = -1.45;
        rArmX = -1.45;
        lArmZ = 0.42;
        rArmZ = -0.42;
        lForeX = -0.95;
        rForeX = -0.95;
        bodyRotX = -0.12;
        bodyY = 0.03;
      } else if (pose === 'sit_cafe') {
        bodyY = -0.22;
        lLegX = -1.42;
        rLegX = -1.42;
        lShinX = 1.48;
        rShinX = 1.48;
        lArmX = -0.58;
        rArmX = -0.58;
        lArmZ = 0.16;
        rArmZ = -0.16;
        lForeX = -0.82;
        rForeX = -0.82;
        bodyRotX = 0.08;
      } else if (pose === 'sit_shrug') {
        bodyY = -0.22;
        lLegX = -1.42;
        rLegX = -1.42;
        lShinX = 1.48;
        rShinX = 1.48;
        lArmX = -0.62;
        rArmX = -0.62;
        lArmZ = 0.65;
        rArmZ = -0.65;
        lForeX = -1.0;
        rForeX = -1.0;
        hRoll = Math.sin(t * 2.5) * 0.08;
      } else if (pose === 'sit_laugh') {
        bodyY = -0.22 + Math.abs(Math.sin(t * 6.5)) * 0.025;
        lLegX = -1.42;
        rLegX = -1.42;
        lShinX = 1.48;
        rShinX = 1.48;
        lArmX = -0.65;
        rArmX = -0.95;
        lForeX = -0.85;
        rForeX = -1.25;
        bodyRotX = 0.14 + Math.sin(t * 6.5) * 0.04;
        hPitch = -0.06 + Math.sin(t * 6.5) * 0.06;
      } else if (pose === 'sit_awkward') {
        bodyY = -0.22;
        lLegX = -1.42;
        rLegX = -1.42;
        lShinX = 1.48;
        rShinX = 1.48;
        lArmX = -0.35;
        rArmX = -1.25;
        rArmZ = -0.22;
        rForeX = -1.2;
        bodyRotX = 0.05;
        hRoll = 0.14;
      } else if (pose === 'facepalm') {
        bodyY = -0.22;
        lLegX = -1.42;
        rLegX = -1.42;
        lShinX = 1.48;
        rShinX = 1.48;
        bodyRotX = 0.28;
        lArmX = -0.7;
        rArmX = -1.55;
        rArmZ = -0.1;
        rForeX = -1.4;
        hPitch = 0.34;
      }

      if (role === 'you' && pose === 'idle' && speaking) {
        hPitch += Math.sin(t * 7.2) * 0.03;
      }

      lerp(bodyRef.current, 'y', bodyY, true);
      lerp(bodyRef.current, 'x', bodyRotX);
      lerp(bodyRef.current, 'z', bodyRotZ);
      lerp(leftLegRef.current, 'x', lLegX);
      lerp(rightLegRef.current, 'x', rLegX);
      lerp(leftShinRef.current, 'x', lShinX);
      lerp(rightShinRef.current, 'x', rShinX);
      lerp(leftArmRef.current, 'x', lArmX);
      lerp(leftArmRef.current, 'z', lArmZ);
      lerp(rightArmRef.current, 'x', rArmX);
      lerp(rightArmRef.current, 'z', rArmZ);
      lerp(leftForearmRef.current, 'x', lForeX);
      lerp(rightForearmRef.current, 'x', rForeX);
      lerp(headRef.current, 'y', hYaw);
      lerp(headRef.current, 'x', hPitch);
      lerp(headRef.current, 'z', hRoll);

      // Natural blinking
      blinkTimerRef.current -= dt;
      let eyeScaleY = mood === 'sleepy' ? 0.32 : mood === 'laugh' ? 0.28 : 1.0;
      if (blinkTimerRef.current <= 0) {
        if (blinkTimerRef.current > -0.12) {
          eyeScaleY = 0.1;
        } else {
          blinkTimerRef.current = 2.2 + Math.random() * 2.8;
        }
      }
      if (mood === 'shock') eyeScaleY = 1.38;
      if (leftEyeRef.current && rightEyeRef.current) {
        leftEyeRef.current.scale.y = eyeScaleY;
        rightEyeRef.current.scale.y = eyeScaleY;
      }

      // Expressive eyebrows
      let browY = 1.545;
      let browTilt = 0;
      if (mood === 'grin') {
        browY = 1.55;
        browTilt = 0.22;
      } else if (mood === 'shock') {
        browY = 1.575;
        browTilt = -0.15;
      } else if (mood === 'frown' || mood === 'awkward') {
        browY = 1.54;
        browTilt = mood === 'frown' ? 0.2 : -0.22;
      } else if (mood === 'smile' || mood === 'laugh') {
        browY = 1.555;
      }
      if (leftBrowRef.current && rightBrowRef.current) {
        leftBrowRef.current.position.y += (browY - leftBrowRef.current.position.y) * b;
        rightBrowRef.current.position.y += (browY - rightBrowRef.current.position.y) * b;
        leftBrowRef.current.rotation.z += (-browTilt - leftBrowRef.current.rotation.z) * b;
        rightBrowRef.current.rotation.z += (browTilt - rightBrowRef.current.rotation.z) * b;
      }

      // Animated mouth synced lightly with speaking state
      if (mouthRef.current) {
        const talkOpen = speaking ? 0.6 + Math.abs(Math.sin(t * 14.5)) * 1.4 : 1.0;
        const baseSx =
          mood === 'shock' ? 0.65 : mood === 'laugh' || mood === 'grin' ? 1.25 : mood === 'frown' ? 0.85 : 1.0;
        const baseSy =
          mood === 'shock' ? 2.4 : mood === 'laugh' ? 1.8 : mood === 'grin' ? 1.3 : 1.0;
        mouthRef.current.scale.x = baseSx;
        mouthRef.current.scale.y = speaking ? Math.max(baseSy, talkOpen) : baseSy;
        mouthRef.current.rotation.z = mood === 'awkward' ? 0.2 : mood === 'grin' ? 0.08 : 0;
      }
    });

    const isFemale = role === 'maya';
    const shoulderW = isFemale ? 0.24 : 0.27;
    const torsoW = isFemale ? 0.36 : 0.42;

    return (
      <group ref={ref} position={position} rotation={rotation} scale={scale}>
        <group ref={bodyRef}>
          {/* Legs with hip → knee/shin → chunky sneakers/boots */}
          <group ref={leftLegRef} position={[-0.095, 0.72, 0]}>
            <mesh position={[0, -0.17, 0]} material={mats.pants} castShadow>
              <boxGeometry args={[0.13, 0.34, 0.14]} />
            </mesh>
            <group ref={leftShinRef} position={[0, -0.34, 0]}>
              <mesh position={[0, -0.16, 0]} material={mats.pants} castShadow>
                <boxGeometry args={[0.115, 0.32, 0.13]} />
              </mesh>
              <mesh position={[0, -0.34, 0.035]} material={mats.shoe} castShadow>
                <boxGeometry args={[0.135, 0.085, 0.22]} />
              </mesh>
              <mesh position={[0, -0.38, 0.035]} material={mats.sole}>
                <boxGeometry args={[0.142, 0.025, 0.23]} />
              </mesh>
            </group>
          </group>

          <group ref={rightLegRef} position={[0.095, 0.72, 0]}>
            <mesh position={[0, -0.17, 0]} material={mats.pants} castShadow>
              <boxGeometry args={[0.13, 0.34, 0.14]} />
            </mesh>
            <group ref={rightShinRef} position={[0, -0.34, 0]}>
              <mesh position={[0, -0.16, 0]} material={mats.pants} castShadow>
                <boxGeometry args={[0.115, 0.32, 0.13]} />
              </mesh>
              <mesh position={[0, -0.34, 0.035]} material={mats.shoe} castShadow>
                <boxGeometry args={[0.135, 0.085, 0.22]} />
              </mesh>
              <mesh position={[0, -0.38, 0.035]} material={mats.sole}>
                <boxGeometry args={[0.142, 0.025, 0.23]} />
              </mesh>
            </group>
          </group>

          {/* Torso / hoodie / cardigan */}
          <mesh position={[0, 1.0, 0]} material={mats.top} castShadow receiveShadow>
            <boxGeometry args={[torsoW, 0.56, 0.25]} />
          </mesh>
          {/* Hips band */}
          <mesh position={[0, 0.73, 0]} material={mats.pants} castShadow>
            <boxGeometry args={[torsoW * 0.94, 0.1, 0.23]} />
          </mesh>

          {isFemale ? (
            <>
              {/* Cream inner tee + cardigan lapel */}
              <mesh position={[0, 1.03, 0.128]} material={mats.topAccent}>
                <boxGeometry args={[0.12, 0.48, 0.014]} />
              </mesh>
              {/* Gold pendant necklace */}
              <mesh position={[0, 1.19, 0.138]} material={mats.brass}>
                <sphereGeometry args={[0.022, 8, 6]} />
              </mesh>
              {/* Crossbody tote strap */}
              <mesh position={[0.02, 1.0, 0.136]} rotation={[0, 0, -0.62]} material={mats.shoe}>
                <boxGeometry args={[0.035, 0.62, 0.014]} />
              </mesh>
              {/* Pleated skirt hem */}
              <mesh position={[0, 0.66, 0]} material={mats.pants} castShadow>
                <boxGeometry args={[0.42, 0.18, 0.27]} />
              </mesh>
            </>
          ) : (
            <>
              {/* Hoodie front pocket & cream drawstrings */}
              <mesh position={[0, 0.88, 0.132]} material={mats.topPocket}>
                <boxGeometry args={[0.26, 0.15, 0.024]} />
              </mesh>
              <mesh position={[0, 1.27, -0.09]} material={mats.topPocket} castShadow>
                <boxGeometry args={[0.32, 0.1, 0.12]} />
              </mesh>
              {[-0.055, 0.055].map((dx, i) => (
                <mesh key={i} position={[dx, 1.16, 0.134]} material={mats.topAccent}>
                  <boxGeometry args={[0.016, 0.16, 0.012]} />
                </mesh>
              ))}
            </>
          )}

          {/* Left Arm: shoulder → forearm → hand */}
          <group ref={leftArmRef} position={[-shoulderW, 1.21, 0]}>
            <mesh position={[0, -0.14, 0]} material={mats.top} castShadow>
              <boxGeometry args={[0.105, 0.28, 0.115]} />
            </mesh>
            <group ref={leftForearmRef} position={[0, -0.27, 0]}>
              <mesh position={[0, -0.12, 0]} material={mats.top} castShadow>
                <boxGeometry args={[0.092, 0.24, 0.1]} />
              </mesh>
              <mesh position={[0, -0.26, 0]} material={mats.skin} castShadow>
                <boxGeometry args={[0.082, 0.085, 0.082]} />
              </mesh>
              {showProp === 'tote' && (
                <group position={[-0.03, -0.44, 0]}>
                  <mesh material={mats.tote} castShadow>
                    <boxGeometry args={[0.1, 0.3, 0.26]} />
                  </mesh>
                </group>
              )}
            </group>
          </group>

          {/* Right Arm: shoulder → forearm → hand (+ optional phone / iced matcha!) */}
          <group ref={rightArmRef} position={[shoulderW, 1.21, 0]}>
            <mesh position={[0, -0.14, 0]} material={mats.top} castShadow>
              <boxGeometry args={[0.105, 0.28, 0.115]} />
            </mesh>
            <group ref={rightForearmRef} position={[0, -0.27, 0]}>
              <mesh position={[0, -0.12, 0]} material={mats.top} castShadow>
                <boxGeometry args={[0.092, 0.24, 0.1]} />
              </mesh>
              <mesh position={[0, -0.26, 0]} material={mats.skin} castShadow>
                <boxGeometry args={[0.082, 0.085, 0.082]} />
              </mesh>
              {showProp === 'phone' && (
                <group position={[0, -0.32, 0.055]} rotation={[-0.4, 0, 0]}>
                  <mesh material={mats.phoneBody} castShadow>
                    <boxGeometry args={[0.085, 0.16, 0.016]} />
                  </mesh>
                  <mesh position={[0, 0, 0.01]} material={mats.phoneScreen}>
                    <planeGeometry args={[0.072, 0.135]} />
                  </mesh>
                </group>
              )}
              {showProp === 'matcha' && (
                <group position={[0, -0.33, 0.04]}>
                  <mesh material={mats.matcha} castShadow>
                    <cylinderGeometry args={[0.042, 0.032, 0.13, 10]} />
                  </mesh>
                  <mesh position={[0, 0.07, 0]} material={mats.topAccent}>
                    <cylinderGeometry args={[0.046, 0.044, 0.02, 10]} />
                  </mesh>
                </group>
              )}
            </group>
          </group>

          {/* Neck */}
          <mesh position={[0, 1.31, 0]} material={mats.skinShade}>
            <cylinderGeometry args={[0.06, 0.068, 0.1, 8]} />
          </mesh>

          {/* Head Assembly */}
          <group ref={headRef} position={[0, 0.0, 0]}>
            {/* Head */}
            <mesh position={[0, 1.48, 0]} material={mats.skin} castShadow>
              <boxGeometry args={[0.29, 0.3, 0.27]} />
            </mesh>
            {/* Ears */}
            {[-0.155, 0.155].map((ex, i) => (
              <mesh key={i} position={[ex, 1.48, -0.01]} material={mats.skinShade}>
                <boxGeometry args={[0.04, 0.08, 0.055]} />
              </mesh>
            ))}
            {/* Cute low-poly nose nub */}
            <mesh position={[0, 1.465, 0.145]} material={mats.skinShade}>
              <boxGeometry args={[0.038, 0.042, 0.032]} />
            </mesh>
            {/* Subtle rosy cheeks */}
            {[-0.092, 0.092].map((cx, i) => (
              <mesh key={i} position={[cx, 1.445, 0.138]} material={mats.blush}>
                <boxGeometry args={[0.042, 0.022, 0.008]} />
              </mesh>
            ))}

            {/* Eyes */}
            <mesh ref={leftEyeRef} position={[-0.066, 1.49, 0.138]} material={mats.dark}>
              <boxGeometry args={[0.036, 0.046, 0.016]} />
            </mesh>
            <mesh ref={rightEyeRef} position={[0.066, 1.49, 0.138]} material={mats.dark}>
              <boxGeometry args={[0.036, 0.046, 0.016]} />
            </mesh>

            {/* Eyebrows */}
            <mesh ref={leftBrowRef} position={[-0.068, 1.545, 0.14]} material={mats.hair}>
              <boxGeometry args={[0.066, 0.017, 0.015]} />
            </mesh>
            <mesh ref={rightBrowRef} position={[0.068, 1.545, 0.14]} material={mats.hair}>
              <boxGeometry args={[0.066, 0.017, 0.015]} />
            </mesh>

            {/* Expressive Mouth */}
            <mesh ref={mouthRef} position={[0, 1.398, 0.14]} material={mats.mouth}>
              <boxGeometry args={[0.075, 0.022, 0.014]} />
            </mesh>

            {/* Optional Glasses on YOU when found & worn! */}
            {glasses !== 'none' && (
              <group position={[0, 1.49, 0.156]}>
                {[-0.066, 0.066].map((gx, i) => (
                  <group key={i} position={[gx, 0, 0]}>
                    <mesh
                      material={glasses === 'old_spectacles' ? mats.brass : mats.frameDark}
                    >
                      <boxGeometry args={[0.095, 0.072, 0.012]} />
                    </mesh>
                    <mesh position={[0, 0, 0.004]} material={mats.lensGlass}>
                      <planeGeometry args={[0.076, 0.052]} />
                    </mesh>
                  </group>
                ))}
                <mesh
                  position={[0, 0.006, 0]}
                  material={glasses === 'old_spectacles' ? mats.brass : mats.frameDark}
                >
                  <boxGeometry args={[0.04, 0.014, 0.012]} />
                </mesh>
              </group>
            )}

            {/* Distinct styled hair per character */}
            {role === 'you' && (
              <group>
                <mesh position={[0, 1.645, -0.015]} material={mats.hair} castShadow>
                  <boxGeometry args={[0.325, 0.11, 0.3]} />
                </mesh>
                <mesh position={[0, 1.52, -0.14]} material={mats.hair} castShadow>
                  <boxGeometry args={[0.305, 0.24, 0.065]} />
                </mesh>
                {/* Messy bedhead tufts */}
                <mesh position={[-0.08, 1.68, 0.08]} rotation={[0.25, 0, 0.25]} material={mats.hair}>
                  <boxGeometry args={[0.12, 0.09, 0.14]} />
                </mesh>
                <mesh position={[0.09, 1.68, 0.05]} rotation={[-0.2, 0, -0.3]} material={mats.hair}>
                  <boxGeometry args={[0.11, 0.08, 0.13]} />
                </mesh>
                <mesh position={[0.02, 1.62, 0.135]} rotation={[0.15, 0, -0.2]} material={mats.hair}>
                  <boxGeometry args={[0.16, 0.06, 0.06]} />
                </mesh>
              </group>
            )}

            {role === 'brother' && (
              <group>
                <mesh position={[0, 1.64, -0.01]} material={mats.hair} castShadow>
                  <boxGeometry args={[0.315, 0.1, 0.29]} />
                </mesh>
                <mesh position={[0, 1.51, -0.14]} material={mats.hair}>
                  <boxGeometry args={[0.29, 0.2, 0.055]} />
                </mesh>
                {/* Spiky mischievous front quiff */}
                <mesh position={[-0.06, 1.71, 0.1]} rotation={[-0.35, 0, 0.15]} material={mats.hair}>
                  <boxGeometry args={[0.12, 0.12, 0.1]} />
                </mesh>
                <mesh position={[0.06, 1.69, 0.11]} rotation={[-0.25, 0, -0.2]} material={mats.hair}>
                  <boxGeometry args={[0.1, 0.09, 0.09]} />
                </mesh>
              </group>
            )}

            {role === 'maya' && (
              <group>
                {/* Layered bob crown */}
                <mesh position={[0, 1.645, -0.015]} material={mats.hair} castShadow>
                  <boxGeometry args={[0.335, 0.125, 0.31]} />
                </mesh>
                {/* Full back hair flow */}
                <mesh position={[0, 1.44, -0.145]} material={mats.hair} castShadow>
                  <boxGeometry args={[0.33, 0.42, 0.09]} />
                </mesh>
                {/* Framing side locks */}
                <mesh position={[-0.16, 1.45, -0.02]} material={mats.hair} castShadow>
                  <boxGeometry args={[0.075, 0.38, 0.22]} />
                </mesh>
                <mesh position={[0.16, 1.45, -0.02]} material={mats.hair} castShadow>
                  <boxGeometry args={[0.075, 0.38, 0.22]} />
                </mesh>
                {/* Side-swept bangs & gold hair clip! */}
                <mesh position={[-0.04, 1.6, 0.142]} rotation={[0, 0, 0.14]} material={mats.hair}>
                  <boxGeometry args={[0.2, 0.07, 0.04]} />
                </mesh>
                <mesh position={[0.1, 1.59, 0.15]} rotation={[0, 0, -0.18]} material={mats.brass}>
                  <boxGeometry args={[0.055, 0.018, 0.016]} />
                </mesh>
              </group>
            )}
          </group>
        </group>
      </group>
    );
  },
);
