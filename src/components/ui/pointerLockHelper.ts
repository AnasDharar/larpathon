import { useGameStore } from '../../store/gameStore';
import { soundEngine } from '../game/soundEngine';

/**
 * Initiates browser pointer lock synchronously from a user gesture.
 * Also unlocks Web Audio cleanly inside the same click gesture.
 */
export function requestGamePointerLock(silent = false): void {
  soundEngine.unlock();
  const { canvasElement, enterPlaying, setPointerLockHint } = useGameStore.getState();
  if (!canvasElement) return;

  try {
    const result = canvasElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
    if (result && typeof result.then === 'function') {
      result
        .then(() => {
          if (document.pointerLockElement === canvasElement) {
            enterPlaying();
          }
        })
        .catch(() => {
          if (!silent) {
            setPointerLockHint('Click again in a moment to lock the mouse.');
          }
        });
    } else {
      // Fallback for browsers where requestPointerLock returns void
      enterPlaying();
    }
  } catch {
    if (!silent) {
      setPointerLockHint('Click again in a moment to lock the mouse.');
    }
  }
}
