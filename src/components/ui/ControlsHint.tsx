import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useSurvivalStore } from '../../store/survivalStore';
import { useDateStore } from '../../store/dateStore';
import { requestGamePointerLock } from './pointerLockHelper';

export function ControlsHint() {
  const gamePhase = useGameStore((s) => s.gamePhase);
  const pointerLocked = useGameStore((s) => s.pointerLocked);
  const isInspecting = useInteractionStore((s) => s.isInspecting);
  const showFoundModal = useInteractionStore((s) => s.showFoundModal);
  const outcome = useSurvivalStore((s) => s.outcome);
  const dateStage = useDateStore((s) => s.stage);

  if (
    gamePhase !== 'playing' ||
    isInspecting ||
    showFoundModal ||
    dateStage !== 'inactive' ||
    outcome === 'out_of_patience'
  ) {
    return null;
  }

  return (
    <div className="key-ribbon" aria-live="polite">
      {!pointerLocked && (
        <button
          type="button"
          className="look-chip"
          onClick={() => requestGamePointerLock(true)}
        >
          CLICK VIEW TO LOOK
        </button>
      )}
      <span><kbd>WASD</kbd> Move</span>
      <span><kbd>Shift</kbd> Sprint</span>
      <span><kbd>Space</kbd> Squint</span>
      <span><kbd>E</kbd> Grab</span>
      <span><kbd>F</kbd> Inspect</span>
      <span><kbd>ESC</kbd> Pause</span>
    </div>
  );
}
