import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { usePhoneStore } from '../../store/phoneStore';
import { useDateStore } from '../../store/dateStore';
import { playerRuntimeState } from './playerState';
import { cameraFeedback } from './cameraFeedback';
import { SmartphoneMesh } from './SmartphoneMesh';

const REST_POS = new THREE.Vector3(0.32, -0.34, -0.48);
const HOLD_POS = new THREE.Vector3(0.28, -0.25, -0.5);
const PHONE_CARRY_POS = new THREE.Vector3(0.26, -0.24, -0.54);
const PHONE_CLOSE_POS = new THREE.Vector3(0.0, -0.02, -0.31);

/**
 * Stylized low-poly first-person right hand & forearm (warm hoodie sleeve + cuff + hand).
 * Also holds & raises the interactive Smartphone (`P` to pull out, `F`/Right Click to bring close!).
 */
export function FirstPersonHand() {
  const { camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const phoneHolderRef = useRef<THREE.Group>(null);
  const localPosRef = useRef(new THREE.Vector3().copy(REST_POS));
  const worldPosRef = useRef(new THREE.Vector3());
  const localQuatRef = useRef(new THREE.Quaternion());
  const targetQuatRef = useRef(new THREE.Quaternion());
  const tmpEulerRef = useRef(new THREE.Euler());

  const isPhoneOut = usePhoneStore((s) => s.isOut);
  const dateStage = useDateStore((s) => s.stage);

  const mats = useMemo(
    () => ({
      sleeve: new THREE.MeshStandardMaterial({ color: '#6E7F6B', roughness: 0.9, flatShading: true }),
      cuff: new THREE.MeshStandardMaterial({ color: '#586755', roughness: 0.92, flatShading: true }),
      skin: new THREE.MeshStandardMaterial({ color: '#E8B894', roughness: 0.72, flatShading: true }),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  // Toggle phone with `P` key cleanly (auto-stows held item or lowers inspect!)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (useGameStore.getState().gamePhase !== 'playing') return;
      if (useDateStore.getState().stage !== 'inactive') return;

      if (e.code === 'KeyP') {
        const interaction = useInteractionStore.getState();
        if (interaction.heldItemId) return; // Keep hands free / drop item first
        usePhoneStore.getState().togglePhone();
      } else if (e.code === 'KeyF' && usePhoneStore.getState().isOut) {
        usePhoneStore.getState().toggleClose();
      } else if (e.code === 'KeyG' && useGameStore.getState().currentLevel === 4) {
        usePhoneStore.getState().stowPhone();
        useDateStore.getState().startDate();
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 2 && useGameStore.getState().gamePhase === 'playing') {
        if (usePhoneStore.getState().isOut && !useInteractionStore.getState().heldItemId) {
          usePhoneStore.getState().toggleClose();
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handleMouseDown);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);

  useFrame(({ clock }, rawDelta) => {
    const grp = rootRef.current;
    if (!grp) return;

    const dt = Math.min(rawDelta, 0.05);
    const phone = usePhoneStore.getState();
    const interaction = useInteractionStore.getState();
    const isInspectingItem = interaction.isInspecting && Boolean(interaction.heldItemId);

    // Subtle breathing / walking bob on the hand
    const t = clock.getElapsedTime();
    const bobAmp = playerRuntimeState.isMoving && !phone.isClose ? 0.014 : 0.004;
    const bobFreq = playerRuntimeState.isSprinting ? 11 : 7;
    const bobX = Math.cos(t * bobFreq * 0.5) * bobAmp * 0.6;
    const bobY = Math.sin(t * bobFreq) * bobAmp;

    let targetPos = REST_POS;
    let actionX = 0;
    let actionY = 0;
    let actionZ = 0;
    let actionPitch = 0;

    if (cameraFeedback.handAction && cameraFeedback.handActionTimer > 0) {
      const p = 1 - cameraFeedback.handActionTimer / cameraFeedback.handActionDuration;
      const swing = Math.sin(p * Math.PI);
      if (cameraFeedback.handAction === 'grab') {
        actionZ = -0.16 * swing;
        actionY = 0.05 * swing;
        actionPitch = -0.35 * swing;
      } else if (cameraFeedback.handAction === 'throw') {
        actionZ = p < 0.35 ? 0.12 * (p / 0.35) : -0.28 * swing;
        actionY = 0.08 * swing;
        actionPitch = p < 0.35 ? 0.38 : -0.65 * swing;
      } else if (cameraFeedback.handAction === 'bonk') {
        actionX = -0.1 * swing;
        actionZ = -0.26 * swing;
        actionY = 0.06 * swing;
        actionPitch = -0.8 * swing;
      }
    }

    if (phone.isOut) {
      targetPos = phone.isClose ? PHONE_CLOSE_POS : PHONE_CARRY_POS;
      tmpEulerRef.current.set(phone.isClose ? 0.0 : 0.25, phone.isClose ? 0.0 : -0.18, 0);
    } else if (interaction.heldItemId) {
      targetPos = isInspectingItem ? new THREE.Vector3(0.16, -0.34, -0.45) : HOLD_POS;
      tmpEulerRef.current.set(0.32 + actionPitch, -0.25, 0.15);
    } else {
      tmpEulerRef.current.set(0.42 + actionPitch, -0.22, 0.18);
    }

    const alpha = 1 - Math.exp(-15 * dt);
    localPosRef.current.x += (targetPos.x + bobX + actionX - localPosRef.current.x) * alpha;
    localPosRef.current.y += (targetPos.y + bobY + actionY - localPosRef.current.y) * alpha;
    localPosRef.current.z += (targetPos.z + actionZ - localPosRef.current.z) * alpha;

    targetQuatRef.current.setFromEuler(tmpEulerRef.current);
    localQuatRef.current.slerp(targetQuatRef.current, alpha);

    worldPosRef.current
      .copy(localPosRef.current)
      .applyQuaternion(camera.quaternion)
      .add(camera.position);

    grp.position.copy(worldPosRef.current);
    grp.quaternion.copy(camera.quaternion).multiply(localQuatRef.current);
  });

  // Hide exploring hand during the 3D Date scenes (bike/café has its own hands/handlebars!)
  if (dateStage !== 'inactive') return null;

  return (
    <group ref={rootRef} name="first_person_hand">
      {/* Smartphone held right in front of the palm when pulled out (`P`) */}
      {isPhoneOut && (
        <group ref={phoneHolderRef} position={[-0.01, 0.04, -0.02]}>
          <SmartphoneMesh />
        </group>
      )}

      {/* Hand palm */}
      <mesh position={[0.02, -0.025, 0.04]} material={mats.skin} castShadow>
        <boxGeometry args={[0.075, 0.055, 0.1]} />
      </mesh>
      {/* Thumb cradling side */}
      <mesh position={[-0.032, -0.008, 0.028]} rotation={[0.3, 0.25, -0.35]} material={mats.skin}>
        <boxGeometry args={[0.026, 0.048, 0.028]} />
      </mesh>
      {/* Curled fingers */}
      {[-0.016, 0.008, 0.032].map((fx, i) => (
        <mesh key={i} position={[fx, 0.01, -0.005]} rotation={[0.4, 0, 0]} material={mats.skin}>
          <boxGeometry args={[0.02, 0.042, 0.032]} />
        </mesh>
      ))}
      {/* Wrist */}
      <mesh position={[0.038, -0.06, 0.115]} rotation={[0.25, -0.1, 0]} material={mats.skin}>
        <boxGeometry args={[0.062, 0.056, 0.09]} />
      </mesh>
      {/* Cozy rolled-up hoodie cuff & forearm */}
      <mesh position={[0.055, -0.09, 0.18]} rotation={[0.25, -0.1, 0]} material={mats.cuff}>
        <boxGeometry args={[0.088, 0.078, 0.05]} />
      </mesh>
      <mesh position={[0.082, -0.145, 0.295]} rotation={[0.25, -0.12, 0]} material={mats.sleeve}>
        <boxGeometry args={[0.098, 0.086, 0.24]} />
      </mesh>
    </group>
  );
}
