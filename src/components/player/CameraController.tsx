import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { CAMERA_CONFIG, PLAYER_CONFIG } from '../game/GameConfig';
import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useDateStore } from '../../store/dateStore';
import { useCutsceneStore } from '../../store/cutsceneStore';
import { useSurvivalStore } from '../../store/survivalStore';
import { requestGamePointerLock } from '../ui/pointerLockHelper';
import { inspectInputState } from './interactionRegistry';
import { playerRuntimeState } from './playerState';

/**
 * Handles pointer-lock lifecycle and first-person mouse look rotation.
 * Separated from movement physics so future camera effects (blur, focus,
 * spectacles transition, head-bob) can compose cleanly on top.
 */
export function CameraController() {
  const { camera, gl } = useThree();
  const setCanvasElement = useGameStore((s) => s.setCanvasElement);
  const setPointerLocked = useGameStore((s) => s.setPointerLocked);
  const setPointerLockHint = useGameStore((s) => s.setPointerLockHint);

  useEffect(() => {
    const dom = gl.domElement;
    setCanvasElement(dom);

    // Initialize camera orientation cleanly
    camera.rotation.order = 'YXZ';
    playerRuntimeState.yaw = PLAYER_CONFIG.spawnYaw;
    playerRuntimeState.pitch = PLAYER_CONFIG.spawnPitch;
    camera.rotation.set(playerRuntimeState.pitch, playerRuntimeState.yaw, 0, 'YXZ');

    const handlePointerLockChange = () => {
      const locked = document.pointerLockElement === dom;
      setPointerLocked(locked);
      if (locked) {
        setPointerLockHint(null);
      }
    };

    const handlePointerLockError = () => {
      setPointerLocked(false);
      setPointerLockHint('Pointer lock was blocked by the browser. Click again to enter.');
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== dom) return;

      // Guard against rare browser spikes right after pointer lock engages
      const maxDelta = 180;
      const dx = Math.max(-maxDelta, Math.min(maxDelta, e.movementX));
      const dy = Math.max(-maxDelta, Math.min(maxDelta, e.movementY));

      // Route mouse motion to object rotation while inspecting close-up
      if (useInteractionStore.getState().isInspecting) {
        inspectInputState.deltaX += dx;
        inspectInputState.deltaY += dy;
        return;
      }

      const sens = CAMERA_CONFIG.mouseSensitivity * useSettingsStore.getState().mouseSensitivity;
      playerRuntimeState.yaw -= dx * sens;
      playerRuntimeState.pitch -= dy * sens;

      // Clamp vertical pitch to prevent camera flipping
      playerRuntimeState.pitch = Math.max(
        CAMERA_CONFIG.minPitch,
        Math.min(CAMERA_CONFIG.maxPitch, playerRuntimeState.pitch),
      );

      camera.rotation.set(playerRuntimeState.pitch, playerRuntimeState.yaw, 0, 'YXZ');
    };

    const handleCanvasMouseDown = () => {
      if (document.pointerLockElement === dom) return;
      if (useGameStore.getState().gamePhase !== 'playing') return;
      if (useDateStore.getState().stage !== 'inactive') return;
      if (useCutsceneStore.getState().activeCutscene) return;
      if (useInteractionStore.getState().showFoundModal) return;
      if (useSurvivalStore.getState().outcome === 'out_of_patience') return;
      requestGamePointerLock(true);
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    document.addEventListener('pointerlockchange', handlePointerLockChange);
    document.addEventListener('pointerlockerror', handlePointerLockError);
    document.addEventListener('mousemove', handleMouseMove);
    dom.addEventListener('mousedown', handleCanvasMouseDown);
    dom.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      document.removeEventListener('pointerlockerror', handlePointerLockError);
      document.removeEventListener('mousemove', handleMouseMove);
      dom.removeEventListener('mousedown', handleCanvasMouseDown);
      dom.removeEventListener('contextmenu', handleContextMenu);
      setCanvasElement(null);
      if (document.pointerLockElement === dom) {
        document.exitPointerLock?.();
      }
    };
  }, [camera, gl, setCanvasElement, setPointerLocked, setPointerLockHint]);

  return null;
}
