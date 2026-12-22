import { useState } from 'react';
import { useGameStore, type LevelNumber } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useSurvivalStore } from '../../store/survivalStore';
import { STORY_BEATS, useCutsceneStore } from '../../store/cutsceneStore';
import { requestGamePointerLock } from './pointerLockHelper';

const LEVEL_CARDS: { level: LevelNumber; rx: string; title: string; note: string }[] = [
  { level: 1, rx: '-2.00', title: 'Bedroom', note: 'Warm-up search' },
  { level: 2, rx: '-4.00', title: 'Whole House', note: 'Hall · Bath · Yard' },
  { level: 3, rx: '-6.00', title: 'Heavy Blur', note: 'Tough prescription' },
  { level: 4, rx: '-10.0', title: 'Date in 2:00', note: 'Find or wing it' },
];

function formatBest(seconds: number | undefined): string | null {
  if (seconds === undefined) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Asymmetric editorial title screen pinned to the left so the live sunlit 3D bedroom
 * breathes on the right! Features a Snellen eye-chart backdrop, interactive BLIND blur-to-focus
 * title gag on hover, and perforated optometry prescription (Rx) level slips.
 */
export function StartScreen() {
  const gamePhase = useGameStore((s) => s.gamePhase);
  const currentLevel = useGameStore((s) => s.currentLevel);
  const pointerLockHint = useGameStore((s) => s.pointerLockHint);
  const reshuffleScenario = useInteractionStore((s) => s.reshuffleScenario);
  const bestTimes = useSurvivalStore((s) => s.bestTimes);
  const activeCutscene = useCutsceneStore((s) => s.activeCutscene);
  const [focusPeek, setFocusPeek] = useState(false);

  if (gamePhase !== 'start' || activeCutscene) return null;

  const selectLevel = (lvl: LevelNumber) => {
    if (lvl === currentLevel) return;
    reshuffleScenario(lvl);
  };

  const handleStart = () => {
    useCutsceneStore
      .getState()
      .playCutscene('wake_up', STORY_BEATS.wakeUp(), 'default', () => {
        // Enter gameplay directly instead of dumping the user onto the Pause/Resume clipboard!
        useGameStore.getState().enterPlaying();
        requestGamePointerLock(true);
      });
  };

  return (
    <div className="title-stage" role="dialog" aria-label="Start Blind Search">
      {/* Giant faint Snellen Eye Chart watermark behind the left column */}
      <div className="snellen-bg" aria-hidden="true">
        <span className="snellen-r1">E</span>
        <span className="snellen-r2">F P</span>
        <span className="snellen-r3">T O Z</span>
        <span className="snellen-r4">L P E D</span>
        <span className="snellen-r5">P E C F D</span>
        <span className="snellen-r6">E D F C Z P</span>
      </div>

      {/* Main flex wrapper keeps the poster centered vertically without ever colliding with the key bar */}
      <div className="title-main">
        {/* Left-anchored editorial poster panel — leaves the live 3D room visible! */}
        <section className={`title-sheet ${focusPeek ? 'title-sheet--focused' : ''}`}>
          <div className="rx-header-strip">
            <span>OPTOMETRY FILE · NO. 04</span>
            <span className="rx-stamp-mini">NO GLASSES</span>
          </div>

          <h1 className="hero-title" aria-label="BLIND SEARCH">
            <span className={`hero-blind ${focusPeek ? 'hero-blind--sharp' : ''}`}>BLIND</span>
            <span className="hero-search">SEARCH</span>
          </h1>

          <p className="hero-tagline">
            <mark>You can&apos;t see. You can&apos;t remember.</mark>{' '}
            And your brother isn&apos;t helping.
          </p>

          {/* Horizontal perforated Rx prescription level slips */}
          <div className="rx-label-row">
            <span>SELECT PRESCRIPTION</span>
            <span className="rx-rule" />
            <span>OD / SPH</span>
          </div>

          <div className="rx-list" role="group" aria-label="Select Level">
            {LEVEL_CARDS.map((item) => {
              const best = formatBest(bestTimes[item.level]);
              const active = currentLevel === item.level;
              return (
                <button
                  key={item.level}
                  type="button"
                  className={`rx-slip ${active ? 'rx-slip--active' : ''} ${item.level === 4 ? 'rx-slip--date' : ''}`}
                  onClick={() => selectLevel(item.level)}
                >
                  <span className="rx-diopter">{item.rx}</span>
                  <span className="rx-info">
                    <strong>{item.title}</strong>
                    <small>{item.note}</small>
                  </span>
                  {best ? (
                    <span className="rx-best">PB {best}</span>
                  ) : (
                    <span className="rx-lv">LV{item.level}</span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="cta-press"
            onClick={handleStart}
            onMouseEnter={() => setFocusPeek(true)}
            onMouseLeave={() => setFocusPeek(false)}
            onFocus={() => setFocusPeek(true)}
            onBlur={() => setFocusPeek(false)}
          >
            <span>START EXPLORING</span>
            <span className="cta-arrow" aria-hidden="true">→</span>
          </button>

          {pointerLockHint && <p className="hint-warn">{pointerLockHint}</p>}
        </section>
      </div>

      {/* Bottom bare monospaced key strip in normal flex flow (never overlaps poster!) */}
      <footer className="title-keys" aria-label="Controls">
        <span><kbd>WASD</kbd> Move</span>
        <span><kbd>Shift</kbd> Sprint</span>
        <span><kbd>Space</kbd> Squint</span>
        <span><kbd>E</kbd> Grab / Open</span>
        <span><kbd>F</kbd> Inspect</span>
        <span><kbd>P</kbd> Phone</span>
        <span><kbd>H</kbd> Mom</span>
        <span><kbd>LMB</kbd> Throw</span>
      </footer>
    </div>
  );
}
