import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useSurvivalStore } from '../../store/survivalStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useDateStore } from '../../store/dateStore';
import { useCutsceneStore } from '../../store/cutsceneStore';
import { requestGamePointerLock } from './pointerLockHelper';

/**
 * Tactile walnut-clipboard Pause Slip with hard offset ink shadows,
 * metallic top clip, lined controls, and crisp press buttons.
 */
export function PauseOverlay() {
  const gamePhase = useGameStore((s) => s.gamePhase);
  const pointerLockHint = useGameStore((s) => s.pointerLockHint);
  const returnToStart = useGameStore((s) => s.returnToStart);
  const showFoundModal = useInteractionStore((s) => s.showFoundModal);
  const reshuffleScenario = useInteractionStore((s) => s.reshuffleScenario);
  const outcome = useSurvivalStore((s) => s.outcome);
  const muted = useSurvivalStore((s) => s.muted);
  const toggleMute = useSurvivalStore((s) => s.toggleMute);
  const mouseSensitivity = useSettingsStore((s) => s.mouseSensitivity);
  const blurScale = useSettingsStore((s) => s.blurScale);
  const setMouseSensitivity = useSettingsStore((s) => s.setMouseSensitivity);
  const setBlurScale = useSettingsStore((s) => s.setBlurScale);

  const isFailed = outcome === 'out_of_patience';
  const dateStage = useDateStore((s) => s.stage);
  const activeCutscene = useCutsceneStore((s) => s.activeCutscene);
  if (gamePhase !== 'paused' || showFoundModal || isFailed || dateStage !== 'inactive' || activeCutscene) {
    return null;
  }

  const handleRestart = () => {
    reshuffleScenario();
    requestGamePointerLock();
  };

  return (
    <div className="overlay overlay--ink" role="dialog" aria-label="Game Paused">
      <div className="clipboard-sheet">
        <div className="binder-clip" aria-hidden="true" />
        <div className="sheet-kicker">
          <span>POINTER UNLOCKED</span>
          <span className="rubber-stamp">PAUSED</span>
        </div>

        <h2 className="sheet-title">HOLD ON.</h2>
        <p className="sheet-sub">Tune your optics or jump straight back into the search.</p>

        <div className="ruled-settings">
          <label className="ruled-row">
            <span className="ruled-label">
              <span>Mouse Sensitivity</span>
              <strong>{mouseSensitivity.toFixed(1)}×</strong>
            </span>
            <input
              type="range"
              min="0.4"
              max="2.0"
              step="0.1"
              value={mouseSensitivity}
              onChange={(e) => setMouseSensitivity(parseFloat(e.target.value))}
            />
          </label>

          <label className="ruled-row">
            <span className="ruled-label">
              <span>Blur Intensity</span>
              <strong>{Math.round(blurScale * 100)}%</strong>
            </span>
            <input
              type="range"
              min="0.5"
              max="1.35"
              step="0.05"
              value={blurScale}
              onChange={(e) => setBlurScale(parseFloat(e.target.value))}
            />
          </label>

          <div className="ruled-row ruled-row--inline">
            <span className="ruled-label">Sound &amp; Voices</span>
            <button
              type="button"
              className={`toggle-stamp ${muted ? 'toggle-stamp--off' : ''}`}
              onClick={toggleMute}
            >
              {muted ? 'MUTED' : 'ON'}
            </button>
          </div>
        </div>

        <div className="sheet-actions">
          <button type="button" className="cta-press" onClick={() => requestGamePointerLock()}>
            <span>RESUME SEARCH</span>
            <span className="cta-arrow" aria-hidden="true">→</span>
          </button>
          <div className="sheet-action-split">
            <button type="button" className="ink-btn" onClick={handleRestart}>
              SHUFFLE
            </button>
            <button type="button" className="ink-btn ink-btn--ghost" onClick={returnToStart}>
              LEVELS
            </button>
          </div>
        </div>

        {pointerLockHint && <p className="hint-warn">{pointerLockHint}</p>}
      </div>
    </div>
  );
}
