import { useEffect, useRef, useState } from 'react';
import { MENU_ROUNDS, useDateStore, dateRuntimeFeedback } from '../../store/dateStore';
import { useVisionStore } from '../../store/visionStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useCutsceneStore } from '../../store/cutsceneStore';
import { requestGamePointerLock } from '../ui/pointerLockHelper';

/**
 * Tactile Blind Date HUD:
 * - Ticket-style Attachment Points meter (100 → 0 ♥)
 * - Road-sign steer bar during Bike Ride
 * - Real Brew & Bloom printed Café Menu card (blurs realistically without glasses!)
 * - Fork-timing Gauge with hatched green zone
 * - Folded Café Receipt Verdict modal (explicit pointer-events: auto!)
 */
export function DateHud() {
  const stage = useDateStore((s) => s.stage);
  const attachment = useDateStore((s) => s.attachment);
  const bikeTimeLeft = useDateStore((s) => s.bikeTimeLeft);
  const menuRound = useDateStore((s) => s.menuRound);
  const bitesDone = useDateStore((s) => s.bitesDone);
  const lastReaction = useDateStore((s) => s.lastReaction);
  const lastDelta = useDateStore((s) => s.lastDelta);
  const feedbackTag = useDateStore((s) => s.feedbackTag);
  const hitFlashId = useDateStore((s) => s.hitFlashId);
  const leaningCloser = useDateStore((s) => s.leaningCloser);
  const [warnLane, setWarnLane] = useState<number | null>(null);
  const chooseMenuOption = useDateStore((s) => s.chooseMenuOption);
  const takeBite = useDateStore((s) => s.takeBite);
  const startDate = useDateStore((s) => s.startDate);
  const exitDate = useDateStore((s) => s.exitDate);
  const resetDateCountdown = useDateStore((s) => s.resetDateCountdown);
  const setLeaningCloser = useDateStore((s) => s.setLeaningCloser);

  const equippedId = useVisionStore((s) => s.equippedId);
  const reshuffleScenario = useInteractionStore((s) => s.reshuffleScenario);
  const activeCutscene = useCutsceneStore((s) => s.activeCutscene);

  const [forkPos, setForkPos] = useState(50);
  const dirRef = useRef(1);

  useEffect(() => {
    if (stage !== 'eating') return;
    let raf = 0;
    let last = performance.now();
    let val = 50;

    const speed = equippedId === 'actual_spectacles' ? 68 : equippedId === 'old_spectacles' ? 92 : 124;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      val += dirRef.current * speed * dt;
      if (val >= 96) {
        val = 96;
        dirRef.current = -1;
      } else if (val <= 4) {
        val = 4;
        dirRef.current = 1;
      }
      setForkPos(val);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, equippedId]);

  const handleBite = () => {
    const dist = Math.abs(forkPos - 50);
    const perfectBand = equippedId === 'actual_spectacles' ? 18 : equippedId === 'old_spectacles' ? 13 : 9;
    const sloppyBand = equippedId === 'actual_spectacles' ? 32 : 24;
    if (dist <= perfectBand) takeBite('perfect');
    else if (dist <= sloppyBand) takeBite('sloppy');
    else takeBite('disaster');
  };

  useEffect(() => {
    if (stage !== 'eating') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleBite();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (stage !== 'bike') {
      setWarnLane(null);
      return;
    }
    const id = window.setInterval(() => {
      const next = dateRuntimeFeedback.warningLane;
      setWarnLane((prev) => (prev === next ? prev : next));
    }, 100);
    return () => window.clearInterval(id);
  }, [stage]);

  if (stage === 'inactive' || activeCutscene) return null;

  const visionLabel =
    equippedId === 'actual_spectacles'
      ? 'YOUR GLASSES · CLEAR'
      : equippedId === 'old_spectacles'
        ? 'OLD PAIR · SCRATCHED'
        : 'NO GLASSES · HARD MODE';

  const attColor = attachment >= 65 ? '#4C755C' : attachment >= 35 ? '#D89C3A' : '#C83E2B';
  const menuBlurred = equippedId === 'none' && !leaningCloser;

  const getVerdict = () => {
    if (attachment >= 80)
      return { stamp: 'SOULMATE', title: 'BEST DATE EVER', body: 'Pure charm. She already wants a second date tomorrow!' };
    if (attachment >= 45)
      return { stamp: 'MAYBE?', title: 'WEIRDLY CHARMING', body: 'Chaotic, messy, unforgettable. She laughed the entire way home.' };
    if (attachment > 0)
      return { stamp: 'DISASTER', title: 'BARELY SURVIVED', body: 'She texted her group chat before dessert, but hey—you stayed.' };
    return { stamp: 'GHOSTED', title: 'CHECK, PLEASE', body: 'She suddenly remembered her plastic cactus needed watering.' };
  };

  const verdict = getVerdict();

  return (
    <div className="date-hud-layer">
      {/* Brief red/amber impact edge flash on collisions, wrong orders, or sloppy bites */}
      {hitFlashId > 0 && <div key={hitFlashId} className="date-hit-flash" aria-hidden="true" />}

      {/* Top flex group keeps scorecard + reaction banner neatly stacked */}
      <div className="date-top-stack">
        <div className="att-scorecard">
          <div className="att-top">
            <span>♥ ATTACHMENT</span>
            <strong>{Math.round(attachment)} / 100</strong>
          </div>
          <div className="att-bar">
            <div className="att-bar-fill" style={{ width: `${attachment}%`, background: attColor }} />
          </div>
          <div className="att-vision">{visionLabel}</div>
        </div>

        {warnLane !== null && stage === 'bike' && (
          <div className="bike-warn-pill" role="alert">
            ▲ CAR AHEAD — {warnLane < 0 ? 'MOVE RIGHT →' : warnLane > 0 ? '← MOVE LEFT' : 'SWERVE!'}
          </div>
        )}

        {lastReaction && stage !== 'verdict' && (
          <div className="date-callout">
            {feedbackTag && (
              <span
                key={feedbackTag.id}
                className={`date-sticker ${feedbackTag.tone === 'good' ? 'date-sticker--good' : 'date-sticker--bad'}`}
              >
                {feedbackTag.text}
              </span>
            )}
            <span>{lastReaction}</span>
            {lastDelta !== null && <strong className="date-callout-delta">{lastDelta} ♥</strong>}
          </div>
        )}
      </div>

      {/* Bottom stage panel stays in normal flow so it never overlaps the top scorecard! */}
      {stage === 'bike' && (
        <div className="road-sign-pill">
          <strong>BREW &amp; BLOOM · {Math.ceil(bikeTimeLeft)}s</strong>
          <span>
            <kbd>A</kbd>/<kbd>D</kbd> or <kbd>←</kbd>/<kbd>→</kbd> TO STEER
          </span>
        </div>
      )}

      {stage === 'menu' && (
        <div className="cafe-menu-card">
          <div className="cafe-menu-head">
            <span>BREW &amp; BLOOM</span>
            <small>TABLE 04 · ROUND {menuRound + 1}/2</small>
          </div>
          <p className="cafe-menu-prompt">{MENU_ROUNDS[menuRound].prompt}</p>
          <div className={`cafe-menu-grid ${menuBlurred ? 'cafe-menu-grid--blurry' : ''}`}>
            {MENU_ROUNDS[menuRound].options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="cafe-menu-item"
                onClick={() => chooseMenuOption(opt)}
              >
                <strong>{opt.label}</strong>
                <span>{opt.subtitle}</span>
              </button>
            ))}
          </div>
          {equippedId === 'none' && (
            <button
              type="button"
              className="ink-btn ink-btn--ghost cafe-squint-btn"
              onMouseDown={() => setLeaningCloser(true)}
              onMouseUp={() => setLeaningCloser(false)}
              onMouseLeave={() => setLeaningCloser(false)}
            >
              HOLD TO LEAN CLOSER [SPACE]
            </button>
          )}
        </div>
      )}

      {stage === 'eating' && (
        <div className="cafe-menu-card cafe-eat-card">
          <div className="cafe-menu-head">
            <span>PASTA CHECK</span>
            <small>BITE {bitesDone + 1} / 3</small>
          </div>
          <p className="cafe-menu-prompt">
            Tap <kbd>Space</kbd> when the fork hits the green zone!
          </p>
          <div className="eat-gauge">
            <div className="eat-zone" />
            <div className="eat-needle" style={{ left: `${forkPos}%` }} />
          </div>
          <button type="button" className="cta-press" onClick={handleBite}>
            <span>TAKE BITE</span>
            <span className="cta-arrow" aria-hidden="true">→</span>
          </button>
        </div>
      )}

      {/* Final Verdict — Folded Café Receipt (explicit pointer-events: auto!) */}
      {stage === 'verdict' && (
        <div className="overlay overlay--ink verdict-overlay" role="dialog" aria-label="Date Verdict">
          <div className="receipt-card">
            <div className="receipt-brand">
              <strong>BREW &amp; BLOOM</strong>
              <span>ORDER #042 · TABLE 04</span>
            </div>
            <div className="receipt-rule" />
            <div className="receipt-stamp-row">
              <span className={`rubber-stamp ${attachment >= 80 ? 'rubber-stamp--sage' : attachment >= 45 ? 'rubber-stamp--amber' : ''}`}>
                {verdict.stamp}
              </span>
            </div>
            <h2 className="receipt-title">{verdict.title}</h2>
            <p className="receipt-body">{verdict.body}</p>
            <div className="receipt-rule" />
            <div className="receipt-lines">
              <div><span>ATTACHMENT</span><strong>{Math.round(attachment)} / 100 ♥</strong></div>
              <div>
                <span>OPTICS</span>
                <strong>
                  {equippedId === 'actual_spectacles'
                    ? 'CLEAR'
                    : equippedId === 'old_spectacles'
                      ? 'OLD PAIR'
                      : 'BLIND'}
                </strong>
              </div>
              <div><span>TOTAL TIP</span><strong>{attachment >= 80 ? '2ND DATE' : 'HOPE'}</strong></div>
            </div>
            <div className="receipt-rule" />
            <div className="sheet-actions">
              <button type="button" className="cta-press" onClick={startDate}>
                <span>RETRY DATE</span>
                <span className="cta-arrow" aria-hidden="true">↺</span>
              </button>
              <button
                type="button"
                className="ink-btn ink-btn--ghost"
                onClick={() => {
                  resetDateCountdown();
                  exitDate();
                  reshuffleScenario();
                  requestGamePointerLock();
                }}
              >
                BACK TO HOUSE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
