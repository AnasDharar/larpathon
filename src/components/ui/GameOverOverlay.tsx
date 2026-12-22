import { useEffect } from 'react';
import { useInteractionStore } from '../../store/interactionStore';
import { useSurvivalStore } from '../../store/survivalStore';
import { requestGamePointerLock } from './pointerLockHelper';

function formatClock(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Red-striped Final Notice Slip when family patience hits zero.
 */
export function GameOverOverlay() {
  const outcome = useSurvivalStore((s) => s.outcome);
  const elapsedTime = useSurvivalStore((s) => s.elapsedTime);
  const throwsCount = useSurvivalStore((s) => s.throwsCount);
  const bumpsCount = useSurvivalStore((s) => s.bumpsCount);
  const inspectedCount = useInteractionStore((s) => s.inspectedIds.length);
  const reshuffleScenario = useInteractionStore((s) => s.reshuffleScenario);

  const isLost = outcome === 'out_of_patience';

  useEffect(() => {
    if (isLost && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [isLost]);

  if (!isLost) return null;

  const handleRetry = () => {
    reshuffleScenario();
    requestGamePointerLock();
  };

  return (
    <div className="overlay overlay--ink" role="dialog" aria-label="Search Failed">
      <div className="clipboard-sheet clipboard-sheet--alert">
        <div className="sheet-kicker">
          <span>FINAL NOTICE · HOUSEHOLD</span>
          <span className="rubber-stamp">GROUNDED</span>
        </div>
        <h2 className="sheet-title">MOM LOST IT.</h2>
        <p className="sheet-sub">
          Between the flying mugs, toppled lamps, and your brother, the morning is officially cancelled.
        </p>

        <div className="ledger-grid">
          <div className="ledger-cell">
            <span>TIME</span>
            <strong>{formatClock(elapsedTime)}</strong>
          </div>
          <div className="ledger-cell">
            <span>CHECKED</span>
            <strong>{inspectedCount}</strong>
          </div>
          <div className="ledger-cell">
            <span>CHAOS</span>
            <strong>{bumpsCount + throwsCount}</strong>
          </div>
        </div>

        <button type="button" className="cta-press" onClick={handleRetry}>
          <span>TRY AGAIN</span>
          <span className="cta-arrow" aria-hidden="true">↺</span>
        </button>
      </div>
    </div>
  );
}
