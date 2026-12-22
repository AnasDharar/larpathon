import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';

/**
 * Bare monospaced key strip while holding an object (zero hover labels on reticle).
 */
export function InteractionPrompt() {
  const gamePhase = useGameStore((s) => s.gamePhase);
  const heldItemId = useInteractionStore((s) => s.heldItemId);
  const isInspecting = useInteractionStore((s) => s.isInspecting);
  const showFoundModal = useInteractionStore((s) => s.showFoundModal);

  if (gamePhase !== 'playing' || showFoundModal || isInspecting || !heldItemId) {
    return null;
  }

  return (
    <div className="held-strip" aria-live="polite">
      <span><kbd>F</kbd> / <kbd>RMB</kbd> Inspect</span>
      <span><kbd>LMB</kbd> Throw</span>
      <span><kbd>Q</kbd> Drop</span>
    </div>
  );
}
