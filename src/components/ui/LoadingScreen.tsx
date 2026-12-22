import { useEffect, useState } from 'react';
import { useGameStore } from '../../store/gameStore';

const LOADING_NOTES = [
  'CALIBRATING -4.00 MYOPIA…',
  'HIDING YOUR SPECTACLES…',
  'WAKING UP YOUR BROTHER…',
  'PREHEATING THE STOVE…',
];

/**
 * Editorial Optometry loading curtain that stays up cleanly until Three.js,
 * Rapier WASM physics, and the bedroom finish their first rendered frames.
 */
export function LoadingScreen() {
  const sceneReady = useGameStore((s) => s.sceneReady);
  const [hidden, setHidden] = useState(false);
  const [fading, setFading] = useState(false);
  const [noteIdx, setNoteIdx] = useState(0);

  useEffect(() => {
    const ticker = window.setInterval(() => {
      setNoteIdx((i) => (i + 1) % LOADING_NOTES.length);
    }, 680);
    return () => window.clearInterval(ticker);
  }, []);

  useEffect(() => {
    if (!sceneReady) return;
    setFading(true);
    const doneTimer = window.setTimeout(() => setHidden(true), 420);
    return () => window.clearTimeout(doneTimer);
  }, [sceneReady]);

  // Safety timeout so loading never traps users on slow headless drivers
  useEffect(() => {
    const safety = window.setTimeout(() => {
      useGameStore.getState().markSceneReady();
    }, 6000);
    return () => window.clearTimeout(safety);
  }, []);

  if (hidden) return null;

  return (
    <div
      className={`loading-curtain ${fading ? 'loading-curtain--fade' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading Blind Search"
    >
      <div className="loading-card">
        <div className="loading-lens" aria-hidden="true">
          <span className="loading-lens-ring" />
          <span className="loading-lens-eye">E</span>
        </div>
        <h1 className="loading-title">BLIND SEARCH</h1>
        <p className="loading-note">{LOADING_NOTES[noteIdx]}</p>
        <div className="loading-bar" aria-hidden="true">
          <div className="loading-bar-fill" />
        </div>
      </div>
    </div>
  );
}
