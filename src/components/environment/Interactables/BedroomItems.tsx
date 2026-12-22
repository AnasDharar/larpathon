import { ITEM_MAP } from '../../game/itemCatalog';
import { useInteractionStore } from '../../../store/interactionStore';
import { InteractableItem } from './InteractableItem';

/**
 * Spawns all active scenario items (actual spectacles, old backup pair,
 * spectacle-shaped decoys, and throwable props) onto curated bedroom hiding slots.
 * Re-keys on `shuffleVersion` so reshuffling cleanly resets every RigidBody.
 */
export function BedroomItems() {
  const scenario = useInteractionStore((s) => s.scenario);
  const shuffleVersion = useInteractionStore((s) => s.shuffleVersion);

  return (
    <group name="bedroom_interactables">
      {scenario.map((placed) => {
        const def = ITEM_MAP[placed.itemId];
        if (!def) return null;
        return (
          <InteractableItem
            key={`${shuffleVersion}-${placed.itemId}`}
            definition={def}
            slotId={placed.slotId}
            zone={placed.zone}
            position={placed.position}
            rotation={placed.rotation}
          />
        );
      })}
    </group>
  );
}
