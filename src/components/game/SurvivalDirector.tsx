import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CAMERA_CONFIG } from './GameConfig';
import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useSurvivalStore } from '../../store/survivalStore';
import { useVisionStore } from '../../store/visionStore';
import { useDateStore, DATE_COUNTDOWN_SECONDS } from '../../store/dateStore';
import { playerRuntimeState } from '../player/playerState';
import { soundEngine } from './soundEngine';

const FOCUS_DRAIN_PER_SEC = 100 / 3; // Exactly 3.0 seconds max squint duration
const FOCUS_REGEN_PER_SEC = 6.5; // Slow recovery (~15s from empty to full)
const SQUINT_FOV_DROP = 4; // subtle squint zoom degrees

/**
 * Headless frame-loop director for the forward-counting stopwatch,
 * Patience, slow-refilling 3s Focus squinting, footsteps, and family callout beats.
 */
export function SurvivalDirector() {
  const { camera } = useThree();

  const squintHeldRef = useRef(false);
  const exhaustedRef = useRef(false);
  const elapsedRef = useRef(0);
  const patienceRef = useRef(100);
  const focusRef = useRef(100);
  const focusStrengthRef = useRef(0);
  const hudSyncAccumRef = useRef(0);
  const stepAccumRef = useRef(0);
  const lastWholeSecRef = useRef(0);
  const dateCountRef = useRef(DATE_COUNTDOWN_SECONDS);

  const sentStartLineRef = useRef(false);
  const sent60LineRef = useRef(false);
  const sent120LineRef = useRef(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        squintHeldRef.current = true;
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        squintHeldRef.current = false;
      }
    };
    const handleBlur = () => {
      squintHeldRef.current = false;
    };

    const unsubSurvival = useSurvivalStore.subscribe((state, prev) => {
      if (state.elapsedTime === 0 && prev.elapsedTime > 0) {
        elapsedRef.current = 0;
        dateCountRef.current = DATE_COUNTDOWN_SECONDS;
        useDateStore.getState().resetDateCountdown();
        patienceRef.current = state.patience;
        focusRef.current = state.focus;
        exhaustedRef.current = false;
        lastWholeSecRef.current = 0;
        sentStartLineRef.current = false;
        sent60LineRef.current = false;
        sent120LineRef.current = false;
      } else if (Math.abs(state.patience - prev.patience) >= 0.5) {
        patienceRef.current = state.patience;
      }
    });

    const unsubGame = useGameStore.subscribe((state, prev) => {
      if (prev.gamePhase === 'playing' && state.gamePhase !== 'playing') {
        squintHeldRef.current = false;
      }
      if (
        prev.gamePhase === 'start' &&
        state.gamePhase === 'playing' &&
        !sentStartLineRef.current
      ) {
        sentStartLineRef.current = true;
        useSurvivalStore
          .getState()
          .showCallout(
            'MOM',
            "Wake up! We're leaving soon—please tell me you didn't lose them again.",
          );
      }
    });

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      unsubSurvival();
      unsubGame();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      useVisionStore.getState().setFocusStrength(0);
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const gamePhase = useGameStore.getState().gamePhase;
    const survival = useSurvivalStore.getState();
    const isInspecting = useInteractionStore.getState().isInspecting;
    const persp = camera as THREE.PerspectiveCamera;

    const isActiveRun = gamePhase === 'playing' && survival.outcome === 'active';

    // 1. Focus / Squinting (hold Space — 16% blur reduction, 3s max, slow refill)
    const canSquint = isActiveRun && !isInspecting && !exhaustedRef.current;
    const wantsSquint = canSquint && squintHeldRef.current && focusRef.current > 0.5;

    if (wantsSquint) {
      focusRef.current = Math.max(0, focusRef.current - FOCUS_DRAIN_PER_SEC * dt);
      if (focusRef.current <= 0.1) {
        exhaustedRef.current = true;
      }
    } else if (gamePhase === 'playing') {
      focusRef.current = Math.min(100, focusRef.current + FOCUS_REGEN_PER_SEC * dt);
      if (exhaustedRef.current && focusRef.current >= 25) {
        exhaustedRef.current = false;
      }
    }

    const targetFocusStrength = wantsSquint ? 1 : 0;
    const fsBlend = 1 - Math.exp(-9 * dt);
    focusStrengthRef.current += (targetFocusStrength - focusStrengthRef.current) * fsBlend;
    if (Math.abs(focusStrengthRef.current) < 0.002) focusStrengthRef.current = 0;
    useVisionStore.getState().setFocusStrength(focusStrengthRef.current);

    const desiredFov = CAMERA_CONFIG.fov - focusStrengthRef.current * SQUINT_FOV_DROP;
    if (Math.abs(persp.fov - desiredFov) > 0.02) {
      persp.fov = desiredFov;
      persp.updateProjectionMatrix();
    }

    if (!isActiveRun) return;

    // 2. Forward-counting stopwatch + Level 4 2:00 Date countdown!
    elapsedRef.current += dt;
    const currentLevel = useGameStore.getState().currentLevel;
    if (currentLevel === 4 && useDateStore.getState().stage === 'inactive') {
      dateCountRef.current = Math.max(0, dateCountRef.current - dt);
      if (Math.ceil(dateCountRef.current) !== Math.ceil(useDateStore.getState().dateCountdown)) {
        useDateStore.getState().setDateCountdown(dateCountRef.current);
      }
      if (dateCountRef.current <= 0) {
        useDateStore.getState().startDate();
        return;
      }
    }
    const wholeSec = Math.floor(elapsedRef.current);
    if (wholeSec > lastWholeSecRef.current) {
      lastWholeSecRef.current = wholeSec;
      if (wholeSec === 60 && !sent60LineRef.current) {
        sent60LineRef.current = true;
        survival.showCallout('MOM', 'One minute left! Are you even looking?!');
      }
      if (wholeSec === 120 && !sent120LineRef.current) {
        sent120LineRef.current = true;
        survival.showCallout('BROTHER', 'Tick-tock, zero-eyes. Need a magnifying glass?');
      }
    }

    // 3. Footsteps synced to player speed
    if (playerRuntimeState.isMoving && playerRuntimeState.isGrounded && !isInspecting) {
      const stepRate = playerRuntimeState.isSprinting ? 3.2 : 2.1;
      stepAccumRef.current += dt * stepRate;
      if (stepAccumRef.current >= 1) {
        stepAccumRef.current -= 1;
        soundEngine.playFootstep(playerRuntimeState.isSprinting);
      }
    } else {
      stepAccumRef.current = 0.6;
    }

    // 4. Throttled HUD store sync (~10 Hz)
    hudSyncAccumRef.current += dt;
    if (hudSyncAccumRef.current >= 0.1) {
      hudSyncAccumRef.current = 0;
      survival.setResources(elapsedRef.current, patienceRef.current, focusRef.current, wantsSquint);
    }
  });

  return null;
}
