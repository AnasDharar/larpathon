import { useEffect } from 'react';
import { CUTSCENE_TITLES, useCutsceneStore } from '../../store/cutsceneStore';

/**
 * Editorial cinema framing for Storymode cutscenes:
 * - Curved eyelid blink shutters for `wake_up`
 * - Cross-fade cut pulse between camera shots
 * - Compact monospaced act slate + crisp subtitle bar + voice-synced progress line
 */
export function CutsceneOverlay() {
  const activeCutscene = useCutsceneStore((s) => s.activeCutscene);
  const beats = useCutsceneStore((s) => s.beats);
  const beatIndex = useCutsceneStore((s) => s.beatIndex);
  const beatExpectedMs = useCutsceneStore((s) => s.beatExpectedMs);
  const cutKey = useCutsceneStore((s) => s.cutKey);
  const advanceBeat = useCutsceneStore((s) => s.advanceBeat);
  const skipCutscene = useCutsceneStore((s) => s.skipCutscene);

  const currentBeat = beats[beatIndex];

  useEffect(() => {
    if (!activeCutscene) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        advanceBeat();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        skipCutscene();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeCutscene, advanceBeat, skipCutscene]);

  if (!activeCutscene || !currentBeat) return null;

  const meta = CUTSCENE_TITLES[activeCutscene];

  return (
    <div
      className={`cutscene-overlay ${activeCutscene === 'wake_up' ? 'cutscene-overlay--wake' : ''}`}
      onClick={advanceBeat}
      role="dialog"
      aria-label="Story Cutscene"
    >
      <div key={cutKey} className="cutscene-flash" aria-hidden="true" />

      {activeCutscene === 'wake_up' && (
        <>
          <div className="eyelid eyelid--top" aria-hidden="true" />
          <div className="eyelid eyelid--bottom" aria-hidden="true" />
        </>
      )}

      <div className="letterbox letterbox--top">
        <div className="cutscene-title-chip">
          <span className="cutscene-act">{meta.act}</span>
          <span className="cutscene-sep">/</span>
          <span className="cutscene-loc">{meta.location}</span>
        </div>
        <button
          type="button"
          className="cutscene-skip"
          onClick={(e) => {
            e.stopPropagation();
            skipCutscene();
          }}
        >
          SKIP [ESC]
        </button>
      </div>

      <div className="letterbox letterbox--bottom">
        <div key={cutKey} className="cutscene-sub-card">
          <span className={`cutscene-speaker cutscene-speaker--${currentBeat.speaker.toLowerCase()}`}>
            {currentBeat.speaker}
          </span>
          <p className="cutscene-text">{currentBeat.text}</p>
        </div>

        <div className="cutscene-meta">
          <div className="cutscene-dots">
            {beats.map((_, i) => (
              <span
                key={i}
                className={`cutscene-dot ${i < beatIndex ? 'cutscene-dot--done' : ''} ${i === beatIndex ? 'cutscene-dot--active' : ''}`}
              />
            ))}
          </div>
          <div className="cutscene-progress-track" aria-hidden="true">
            <div
              key={cutKey}
              className="cutscene-progress-fill"
              style={{ animationDuration: `${beatExpectedMs}ms` }}
            />
          </div>
          <span className="cutscene-hint">CLICK / SPACE</span>
        </div>
      </div>
    </div>
  );
}
