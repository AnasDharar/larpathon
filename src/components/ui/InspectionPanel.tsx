import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useSurvivalStore } from '../../store/survivalStore';
import { useProgressionStore } from '../../store/progressionStore';
import { ITEM_MAP } from '../game/itemCatalog';
import { requestGamePointerLock } from './pointerLockHelper';

function formatElapsed(seconds: number): string {
  const clamped = Math.max(0, Math.round(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Museum evidence tag for close-up inspection + inked Bulletin Card on victory!
 */
export function InspectionPanel() {
  const gamePhase = useGameStore((s) => s.gamePhase);
  const currentLevel = useGameStore((s) => s.currentLevel);
  const heldItemId = useInteractionStore((s) => s.heldItemId);
  const isInspecting = useInteractionStore((s) => s.isInspecting);
  const showFoundModal = useInteractionStore((s) => s.showFoundModal);
  const inspectedCount = useInteractionStore((s) => s.inspectedIds.length);
  const toastMessage = useInteractionStore((s) => s.toastMessage);
  const setToastMessage = useInteractionStore((s) => s.setToastMessage);
  const dismissFoundModal = useInteractionStore((s) => s.dismissFoundModal);
  const reshuffleScenario = useInteractionStore((s) => s.reshuffleScenario);
  const elapsedTime = useSurvivalStore((s) => s.elapsedTime);
  const bestTime = useSurvivalStore((s) => s.bestTimes[currentLevel]);
  const isNewBest = useSurvivalStore((s) => s.isNewBest);
  const patience = useSurvivalStore((s) => s.patience);
  const throwsCount = useSurvivalStore((s) => s.throwsCount);
  const bumpsCount = useSurvivalStore((s) => s.bumpsCount);
  const lastRank = useProgressionStore((s) => s.lastRank);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toastMessage, setToastMessage]);

  useEffect(() => {
    if (showFoundModal && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [showFoundModal]);

  const handlePlayAgain = () => {
    reshuffleScenario();
    requestGamePointerLock();
  };

  const handleKeepExploring = () => {
    dismissFoundModal();
    requestGamePointerLock();
  };

  const heldDef = heldItemId ? ITEM_MAP[heldItemId] : null;

  return (
    <>
      {toastMessage && !showFoundModal && (
        <div className="tape-toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}

      {gamePhase === 'playing' && isInspecting && heldDef && !showFoundModal && (
        <div className="evidence-tag" role="status" aria-live="polite">
          <div className={`evidence-stub evidence-stub--${heldDef.category}`}>
            {heldDef.category === 'actual_spectacles'
              ? 'ACTUAL'
              : heldDef.category === 'old_spectacles'
                ? 'BACKUP'
                : heldDef.category === 'decoy'
                  ? 'DECOY!'
                  : 'PROP'}
          </div>
          <div className="evidence-body">
            <h3 className="evidence-title">{heldDef.displayName}</h3>
            <p className="evidence-note">{heldDef.inspectNote}</p>
            <div className="evidence-keys">
              {heldDef.id === 'old_spectacles' && (
                <span><kbd>2</kbd> Wear</span>
              )}
              <span><kbd>Mouse</kbd> Rotate</span>
              <span><kbd>F</kbd>/<kbd>RMB</kbd> Done</span>
              <span><kbd>Q</kbd> Drop</span>
            </div>
          </div>
        </div>
      )}

      {showFoundModal && (
        <div className="overlay overlay--ink" role="dialog" aria-label="Spectacles Found">
          <div className="clipboard-sheet clipboard-sheet--win">
            <div className="sheet-kicker">
              <span>{isNewBest ? 'PERSONAL RECORD' : 'CASE CLOSED'}</span>
              <span className="rubber-stamp rubber-stamp--sage">
                {isNewBest ? 'NEW PB!' : 'FOUND!'}
              </span>
            </div>
            <div className="win-title-row">
              <h2 className="sheet-title">20/20 AGAIN.</h2>
              {lastRank && (
                <span className={`rank-stamp rank-stamp--${lastRank.toLowerCase()}`}>
                  {lastRank}
                </span>
              )}
            </div>
            <p className="sheet-sub">
              {bestTime !== undefined && !isNewBest
                ? `Best for this level is ${formatElapsed(bestTime)}. Reckon you can shave it down?`
                : 'Half the furniture took a hit, your brother got exposed, and you actually see clearly.'}
            </p>
            <div className="ledger-grid">
              <div className="ledger-cell">
                <span>TIME</span>
                <strong>{formatElapsed(elapsedTime)}</strong>
              </div>
              <div className="ledger-cell">
                <span>BEST</span>
                <strong>
                  {bestTime !== undefined ? formatElapsed(bestTime) : formatElapsed(elapsedTime)}
                </strong>
              </div>
              <div className="ledger-cell">
                <span>PATIENCE</span>
                <strong>{Math.round(patience)}%</strong>
              </div>
              <div className="ledger-cell">
                <span>CHAOS</span>
                <strong>{bumpsCount + throwsCount}</strong>
              </div>
              <div className="ledger-cell">
                <span>CHECKED</span>
                <strong>{inspectedCount}</strong>
              </div>
            </div>
            <div className="sheet-actions">
              <button type="button" className="cta-press" onClick={handlePlayAgain}>
                <span>PLAY AGAIN</span>
                <span className="cta-arrow" aria-hidden="true">↺</span>
              </button>
              <button type="button" className="ink-btn ink-btn--ghost" onClick={handleKeepExploring}>
                KEEP EXPLORING
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
