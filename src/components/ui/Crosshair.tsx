import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useFurnitureStore } from '../../store/furnitureStore';
import { useDateStore } from '../../store/dateStore';

/**
 * Clean, label-free center reticle:
 * - Normal: crisp dot + ring
 * - Pointing at pickupable object: warm amber expanded circle
 * - Pointing at interactive door/drawer/pillow/lid: soft diamond outline
 * - Holding an object: subtle dashed aiming ring
 */
export function Crosshair() {
  const gamePhase = useGameStore((s) => s.gamePhase);
  const targetedItemId = useInteractionStore((s) => s.targetedItemId);
  const heldItemId = useInteractionStore((s) => s.heldItemId);
  const isInspecting = useInteractionStore((s) => s.isInspecting);
  const showFoundModal = useInteractionStore((s) => s.showFoundModal);
  const targetedFixtureId = useFurnitureStore((s) => s.targetedFixtureId);
  const dateStage = useDateStore((s) => s.stage);

  if (gamePhase !== 'playing' || isInspecting || showFoundModal || dateStage !== 'inactive') return null;

  const isItem = Boolean(targetedItemId && !heldItemId);
  const isFixture = Boolean(targetedFixtureId && !heldItemId && !isItem);
  const isHolding = Boolean(heldItemId);

  return (
    <div
      className={`crosshair ${isItem ? 'crosshair--active' : ''} ${isFixture ? 'crosshair--fixture' : ''} ${isHolding ? 'crosshair--holding' : ''}`}
      aria-hidden="true"
    >
      <span className="crosshair-ring" />
      <span className="crosshair-dot" />
    </div>
  );
}
