import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useVisionStore } from '../../store/visionStore';
import { SPECTACLE_ORDER, SPECTACLE_PROFILES } from '../game/spectacles';

/**
 * Tactile bottom-right Trial Lens Tray.
 * Pops the active slot upward with bold ink border & tiny spectacle silhouette icons!
 */
export function GlassesSwitcher() {
  const gamePhase = useGameStore((s) => s.gamePhase);
  const showFoundModal = useInteractionStore((s) => s.showFoundModal);
  const equippedId = useVisionStore((s) => s.equippedId);
  const unlockedIds = useVisionStore((s) => s.unlockedIds);

  if (gamePhase !== 'playing' || showFoundModal || unlockedIds.length <= 1) {
    return null;
  }

  return (
    <div className="lens-tray" role="group" aria-label="Equipped spectacles">
      {SPECTACLE_ORDER.filter((id) => unlockedIds.includes(id)).map((id) => {
        const profile = SPECTACLE_PROFILES[id];
        const active = id === equippedId;
        return (
          <div
            key={id}
            className={`lens-slot ${active ? 'lens-slot--active' : ''}`}
          >
            <kbd>{profile.hotkey}</kbd>
            <svg viewBox="0 0 36 14" className="lens-icon" aria-hidden="true">
              {id === 'none' ? (
                <>
                  <circle cx="10" cy="7" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeDasharray="2.4 2" />
                  <circle cx="26" cy="7" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeDasharray="2.4 2" />
                </>
              ) : id === 'old_spectacles' ? (
                <>
                  <circle cx="10" cy="7" r="4.8" fill="none" stroke="currentColor" strokeWidth="2" />
                  <circle cx="26" cy="7" r="4.8" fill="none" stroke="currentColor" strokeWidth="2" />
                  <path d="M14.8 7 H21.2" stroke="currentColor" strokeWidth="2" />
                  <path d="M8 4 L12 10" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
                </>
              ) : (
                <>
                  <rect x="3" y="2.5" width="12" height="9" rx="2.2" fill="none" stroke="currentColor" strokeWidth="2.2" />
                  <rect x="21" y="2.5" width="12" height="9" rx="2.2" fill="none" stroke="currentColor" strokeWidth="2.2" />
                  <path d="M15 6.5 H21" stroke="currentColor" strokeWidth="2.2" />
                </>
              )}
            </svg>
            <span>{profile.shortLabel}</span>
          </div>
        );
      })}
    </div>
  );
}
