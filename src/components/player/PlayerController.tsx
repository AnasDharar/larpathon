import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  CapsuleCollider,
  RigidBody,
  useRapier,
  type RapierCollider,
  type RapierRigidBody,
} from '@react-three/rapier';
import type { KinematicCharacterController } from '@dimforge/rapier3d-compat';
import { pickRandomSpawn, PLAYER_CONFIG } from '../game/GameConfig';
import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { PlayerInput } from './PlayerInput';
import { getAllInteractables, isInteractableColliderHandle } from './interactionRegistry';
import { getAllPushables, isPushableBodyHandle } from './pushableRegistry';
import { playerRuntimeState, resetPlayerRuntimeState } from './playerState';
import { useSurvivalStore } from '../../store/survivalStore';
import { soundEngine } from '../game/soundEngine';
import { spawnImpactBurst } from '../game/ImpactParticles';
import { cameraFeedback, tickCameraFeedback, triggerRecoil, triggerShake } from './cameraFeedback';

/**
 * Kinematic first-person character controller backed by Rapier's CharacterController.
 * - Capsule collider with wall sliding, corner gliding, and solid furniture collision.
 * - Gravity keeps the player firmly grounded.
 * - Delta-time-based acceleration/deceleration and normalized diagonal movement.
 * - Zero React setState calls inside the frame loop.
 */
export function PlayerController() {
  const { camera } = useThree();
  const { world, rapier } = useRapier();

  const bodyRef = useRef<RapierRigidBody>(null);
  const colliderRef = useRef<RapierCollider>(null);
  const controllerRef = useRef<KinematicCharacterController | null>(null);
  const inputRef = useRef<PlayerInput | null>(null);

  // Frame-loop velocity state (mutable refs, zero re-renders)
  const velXRef = useRef(0);
  const velZRef = useRef(0);
  const velYRef = useRef(0);

  // Initialize keyboard input & Rapier character controller with proper cleanup
  useEffect(() => {
    resetPlayerRuntimeState();

    const input = new PlayerInput();
    input.attach();
    inputRef.current = input;

    const controller = world.createCharacterController(PLAYER_CONFIG.skinOffset);
    controller.setMaxSlopeClimbAngle(PLAYER_CONFIG.maxSlopeClimbAngle);
    controller.enableAutostep(
      PLAYER_CONFIG.autoStepMaxHeight,
      PLAYER_CONFIG.autoStepMinWidth,
      true,
    );
    controller.enableSnapToGround(PLAYER_CONFIG.snapToGroundDistance);
    controller.setApplyImpulsesToDynamicBodies(false);
    controllerRef.current = controller;
    playerRuntimeState.collider = colliderRef.current;

    // Position camera right at spawn eye height immediately
    camera.position.set(
      PLAYER_CONFIG.spawnPosition[0],
      PLAYER_CONFIG.spawnPosition[1] + PLAYER_CONFIG.eyeOffsetY,
      PLAYER_CONFIG.spawnPosition[2],
    );

    // Clear held keys whenever leaving playing mode + randomize spawn on reshuffle!
    const unsubscribe = useGameStore.subscribe((state, prev) => {
      if (prev.gamePhase === 'playing' && state.gamePhase !== 'playing') {
        input.reset();
        velXRef.current = 0;
        velZRef.current = 0;
      }
    });

    const applyRandomSpawn = () => {
      const sp = pickRandomSpawn(useGameStore.getState().currentLevel);
      playerRuntimeState.x = sp.pos[0];
      playerRuntimeState.y = sp.pos[1];
      playerRuntimeState.z = sp.pos[2];
      playerRuntimeState.yaw = sp.yaw;
      playerRuntimeState.pitch = PLAYER_CONFIG.spawnPitch;
      if (bodyRef.current) {
        bodyRef.current.setTranslation({ x: sp.pos[0], y: sp.pos[1], z: sp.pos[2] }, true);
        bodyRef.current.setNextKinematicTranslation({ x: sp.pos[0], y: sp.pos[1], z: sp.pos[2] });
      }
      camera.position.set(sp.pos[0], sp.pos[1] + PLAYER_CONFIG.eyeOffsetY, sp.pos[2]);
      camera.rotation.set(playerRuntimeState.pitch, sp.yaw, 0, 'YXZ');
      velXRef.current = 0;
      velZRef.current = 0;
    };

    // Randomize starting spot right on mount!
    applyRandomSpawn();

    const unsubShuffle = useInteractionStore.subscribe((state, prev) => {
      if (state.shuffleVersion !== prev.shuffleVersion) {
        applyRandomSpawn();
      }
    });

    return () => {
      unsubscribe();
      unsubShuffle();
      input.detach();
      inputRef.current = null;
      playerRuntimeState.collider = null;
      if (controllerRef.current) {
        world.removeCharacterController(controllerRef.current);
        controllerRef.current = null;
      }
    };
  }, [world, camera]);

  useFrame((_, rawDelta) => {
    const body = bodyRef.current;
    const collider = colliderRef.current;
    const controller = controllerRef.current;
    const input = inputRef.current;
    if (!body || !collider || !controller || !input) return;

    // Clamp delta to prevent large jumps on tab switch / stutter
    const dt = Math.min(rawDelta, 0.05);
    tickCameraFeedback(dt);
    // Micro hit-stop pause on punchy impacts (e.g. brother bonk!)
    if (cameraFeedback.hitStopTimer > 0) return;

    const isPlaying = useGameStore.getState().gamePhase === 'playing';
    const isInspecting = useInteractionStore.getState().isInspecting;

    let targetVelX = 0;
    let targetVelZ = 0;
    let isSprinting = false;

    if (isPlaying && !isInspecting) {
      const { moveX, moveZ, sprint } = input.getNormalizedAxes();
      const speed = sprint ? PLAYER_CONFIG.sprintSpeed : PLAYER_CONFIG.walkSpeed;
      isSprinting = sprint && (moveX !== 0 || moveZ !== 0);

      // Derive horizontal basis strictly from camera yaw (ignore pitch)
      const yaw = playerRuntimeState.yaw;
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      targetVelX = (forwardX * moveZ + rightX * moveX) * speed;
      targetVelZ = (forwardZ * moveZ + rightZ * moveX) * speed;
    }

    // Frame-rate-independent exponential smoothing for crisp, responsive feel
    const hasInput = Math.abs(targetVelX) > 0.001 || Math.abs(targetVelZ) > 0.001;
    const rate = hasInput ? PLAYER_CONFIG.acceleration : PLAYER_CONFIG.deceleration;
    const blend = 1 - Math.exp(-rate * dt);

    velXRef.current += (targetVelX - velXRef.current) * blend;
    velZRef.current += (targetVelZ - velZRef.current) * blend;

    // Snap tiny residual drift cleanly to zero
    if (!hasInput && Math.hypot(velXRef.current, velZRef.current) < 0.015) {
      velXRef.current = 0;
      velZRef.current = 0;
    }

    // Gravity with small downward grounding bias while standing
    const wasGrounded = controller.computedGrounded();
    if (wasGrounded && velYRef.current < 0) {
      velYRef.current = -0.6;
    } else {
      velYRef.current = Math.max(
        -PLAYER_CONFIG.maxFallSpeed,
        velYRef.current - PLAYER_CONFIG.gravity * dt,
      );
    }

    const desiredTranslation = {
      x: velXRef.current * dt,
      y: velYRef.current * dt,
      z: velZRef.current * dt,
    };

    // Ignore sensors + small props + dynamic pushables inside capsule sweep so manual bump physics drives clean toppling!
    controller.computeColliderMovement(
      collider,
      desiredTranslation,
      rapier.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      (other) => {
        if (isInteractableColliderHandle(other.handle)) return false;
        const parent = other.parent();
        if (parent && isPushableBodyHandle(parent.handle)) return false;
        return true;
      },
    );
    const corrected = controller.computedMovement();
    const cur = body.translation();

    const nextX = cur.x + corrected.x;
    const nextY = cur.y + corrected.y;
    const nextZ = cur.z + corrected.z;

    body.setNextKinematicTranslation({ x: nextX, y: nextY, z: nextZ });

    // Synchronize camera strictly with the capsule position + micro impact shake offset
    camera.position.set(
      nextX + cameraFeedback.offsetX,
      nextY + PLAYER_CONFIG.eyeOffsetY + cameraFeedback.offsetY,
      nextZ,
    );
    if (isPlaying && (Math.abs(cameraFeedback.rotPitch) > 0.0005 || Math.abs(cameraFeedback.rotRoll) > 0.0005)) {
      camera.rotation.set(
        playerRuntimeState.pitch + cameraFeedback.rotPitch,
        playerRuntimeState.yaw,
        cameraFeedback.rotRoll,
        'YXZ',
      );
    }

    // Update shared high-frequency runtime telemetry for future systems
    const actualSpeed = Math.hypot(velXRef.current, velZRef.current);
    playerRuntimeState.x = nextX;
    playerRuntimeState.y = nextY;
    playerRuntimeState.z = nextZ;
    playerRuntimeState.speed = actualSpeed;
    playerRuntimeState.isMoving = actualSpeed > 0.05;
    playerRuntimeState.isSprinting = isSprinting;
    playerRuntimeState.isGrounded = controller.computedGrounded();

    // Real clumsy household bump/shove/topple physics when walking into movable furniture & props!
    if (isPlaying && actualSpeed > 0.35) {
      const nowMs = performance.now();
      const moveDirX = velXRef.current / actualSpeed;
      const moveDirZ = velZRef.current / actualSpeed;

      // 1. Dynamic furniture (chair, floor lamp, potted plants, stool, pouf) — weighty grounded nudge!
      for (const p of getAllPushables()) {
        if (!p.body.isEnabled()) continue;
        if (nowMs - p.lastBumpAt < 580) continue;
        const t = p.body.translation();
        const dx = t.x - nextX;
        const dz = t.z - nextZ;
        const dist = Math.hypot(dx, dz);
        const touchDist = PLAYER_CONFIG.capsuleRadius + p.radius + 0.08;
        if (dist < touchDist && dist > 0.01) {
          p.lastBumpAt = nowMs;
          const pushX = dx / dist;
          const pushZ = dz / dist;
          const factor = Math.min(1.25, actualSpeed / 3.5) * p.strength;
          p.body.wakeUp();
          p.body.applyImpulseAtPoint(
            {
              x: (pushX * 0.72 + moveDirX * 0.28) * factor,
              y: 0.0,
              z: (pushZ * 0.72 + moveDirZ * 0.28) * factor,
            },
            { x: t.x, y: t.y + p.tipOffsetY, z: t.z },
            true,
          );
          soundEngine.playBump(p.soundKind, Math.min(0.85, actualSpeed / 4.5));
          const bumpScale = Math.min(1.0, actualSpeed / 4.5);
          triggerShake(0.032 + bumpScale * 0.025, 0.16);
          triggerRecoil(-0.022 * bumpScale, (Math.random() > 0.5 ? 1 : -1) * 0.022 * bumpScale);
          spawnImpactBurst(
            (nextX + t.x) * 0.5,
            Math.max(0.25, t.y + 0.35),
            (nextZ + t.z) * 0.5,
            p.soundKind === 'ceramic' ? '#D68A66' : '#E8DAC2',
            6,
            1.6,
          );
          const surv = useSurvivalStore.getState();
          surv.recordBump();
          if (isSprinting && surv.outcome === 'active') {
            surv.adjustPatience(-1);
          }
        }
      }

      // 2. Gentle nudge on small unheld props lying around the floor
      for (const item of getAllInteractables()) {
        if (!item.body.isEnabled()) continue;
        const t = item.body.translation();
        if (t.y > 0.35) continue;
        const dx = t.x - nextX;
        const dz = t.z - nextZ;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.4 && dist > 0.01) {
          const kick = Math.min(1.1, actualSpeed / 3.5) * 0.055;
          item.body.wakeUp();
          item.body.applyImpulse(
            { x: (dx / dist) * kick, y: 0.01, z: (dz / dist) * kick },
            true,
          );
        }
      }
    }
  });

  return (
    <RigidBody
      ref={bodyRef}
      name="player"
      type="kinematicPosition"
      position={PLAYER_CONFIG.spawnPosition}
      enabledRotations={[false, false, false]}
      colliders={false}
    >
      <CapsuleCollider
        ref={colliderRef}
        args={[PLAYER_CONFIG.capsuleHalfHeight, PLAYER_CONFIG.capsuleRadius]}
      />
    </RigidBody>
  );
}
