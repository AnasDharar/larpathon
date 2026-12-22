import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useSurvivalStore } from '../../store/survivalStore';
import { useTaskStore } from '../../store/taskStore';
import { useAIStore } from '../../store/aiStore';
import { useDateStore } from '../../store/dateStore';

function formatClock(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Tactile non-slop HUD:
 * - Top-left: crisp dark flip-clock stopwatch, yellow mini sticky tabs, perforated date ticket,
 *   and taped urgent-task sticky note!
 * - Top-right: segmented retro VU meter bars for Patience & Focus + crimson aggression stamp.
 * - Center-top: comic captioned dialogue strips for Mom, Brother, and You!
 */
export function SurvivalHud() {
  const gamePhase = useGameStore((s) => s.gamePhase);
  const currentLevel = useGameStore((s) => s.currentLevel);
  const showFoundModal = useInteractionStore((s) => s.showFoundModal);
  const elapsedTime = useSurvivalStore((s) => s.elapsedTime);
  const bestTime = useSurvivalStore((s) => s.bestTimes[currentLevel]);
  const patience = useSurvivalStore((s) => s.patience);
  const focus = useSurvivalStore((s) => s.focus);
  const isSquinting = useSurvivalStore((s) => s.isSquinting);
  const outcome = useSurvivalStore((s) => s.outcome);
  const muted = useSurvivalStore((s) => s.muted);
  const callout = useSurvivalStore((s) => s.callout);
  const clearCallout = useSurvivalStore((s) => s.clearCallout);
  const activeTask = useTaskStore((s) => s.activeTask);
  const hintCooldown = useTaskStore((s) => s.hintCooldown);
  const aiMode = useAIStore((s) => s.mode);
  const brotherAggression = useSurvivalStore((s) => s.brotherAggression);
  const dateStage = useDateStore((s) => s.stage);
  const dateCountdown = useDateStore((s) => s.dateCountdown);

  useEffect(() => {
    if (!callout) return;
    const id = callout.id;
    const timer = window.setTimeout(() => clearCallout(id), 4400);
    return () => window.clearTimeout(timer);
  }, [callout, clearCallout]);

  if (gamePhase !== 'playing' || showFoundModal || outcome === 'out_of_patience' || dateStage !== 'inactive') {
    return null;
  }

  const lowPatience = patience <= 30;
  const patienceSegs = Math.ceil(patience / 10);
  const focusSegs = Math.ceil(focus / 10);

  return (
    <>
      <div className={`squint-bars ${isSquinting ? 'squint-bars--active' : ''}`} aria-hidden="true" />

      {/* Top-left: Mechanical Stopwatch + Quick Key Tabs + Date Ticket + Sticky Task */}
      <div className="hud-left-stack">
        <div className="flip-clock" aria-label="Elapsed time">
          <span className="flip-clock-time">
            {outcome === 'won' ? 'DONE' : formatClock(elapsedTime)}
          </span>
          {bestTime !== undefined && (
            <span className="flip-clock-pb">PB {formatClock(bestTime)}</span>
          )}
          <span className={`flip-clock-mute ${muted ? 'flip-clock-mute--on' : ''}`}>
            {muted ? 'OFF' : 'SFX'} [M]
          </span>
        </div>

        <div className="hud-tabs-row">
          <div className="hud-tab">
            <kbd>H</kbd>
            <span>{hintCooldown > 0 ? `${hintCooldown}s` : 'Mom'}</span>
            <em className="hud-tab-tag">{aiMode === 'connected' ? 'AI' : 'LOC'}</em>
          </div>
          <div className="hud-tab">
            <kbd>P</kbd>
            <span>Phone</span>
          </div>
        </div>

        {currentLevel === 4 && (
          <div className="date-ticket-stub" role="status">
            <span className="ticket-kicker">DATE AT</span>
            <strong>{formatClock(dateCountdown)}</strong>
            <span className="ticket-go"><kbd>G</kbd> GO</span>
          </div>
        )}

        {activeTask && (
          <div className="sticky-task" role="alert">
            <div className="sticky-tape" aria-hidden="true" />
            <div className="sticky-kicker">URGENT · MOM</div>
            <div className="sticky-title">{activeTask.title}</div>
            <div className="sticky-meter">
              <div
                className="sticky-meter-fill"
                style={{
                  width: `${Math.max(0, Math.min(100, (activeTask.timeLeft / activeTask.duration) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Top-right: Retro Segmented VU Meter Panel */}
      <div className="vu-panel" aria-label="Status">
        <div className="vu-row">
          <span className="vu-label">
            <span>PATIENCE</span>
            <strong>{Math.round(patience)}</strong>
          </span>
          <div className="vu-segs" aria-hidden="true">
            {Array.from({ length: 10 }).map((_, i) => (
              <span
                key={i}
                className={`vu-seg ${i < patienceSegs ? (lowPatience ? 'vu-seg--red' : 'vu-seg--green') : ''}`}
              />
            ))}
          </div>
        </div>

        <div className="vu-row">
          <span className="vu-label">
            <span>FOCUS <kbd>Space</kbd></span>
            <strong>{Math.round(focus)}</strong>
          </span>
          <div className="vu-segs" aria-hidden="true">
            {Array.from({ length: 10 }).map((_, i) => (
              <span
                key={i}
                className={`vu-seg ${i < focusSegs ? (isSquinting ? 'vu-seg--teal' : 'vu-seg--amber') : ''}`}
              />
            ))}
          </div>
        </div>

        {brotherAggression > 0 && (
          <div className="vu-bro-stamp" role="status">
            BROTHER:{' '}
            {brotherAggression === 1
              ? 'ANNOYED'
              : brotherAggression === 2
                ? 'MENACE'
                : 'FULL GREMLIN'}
          </div>
        )}
      </div>

      {/* Comic Caption Strip Callout */}
      {callout && (
        <div key={callout.id} className={`comic-callout comic-callout--${callout.speaker.toLowerCase()}`} role="status">
          <span className="comic-speaker">{callout.speaker}</span>
          <span className="comic-text">{callout.text}</span>
        </div>
      )}
    </>
  );
}
