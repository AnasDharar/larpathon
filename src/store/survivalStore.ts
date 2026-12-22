import { create } from 'zustand';
import { soundEngine } from '../components/game/soundEngine';
import type { LevelNumber } from './gameStore';
import { useProgressionStore } from './progressionStore';

export type RunOutcome = 'active' | 'won' | 'out_of_patience';

export interface FamilyCallout {
  speaker: 'MOM' | 'BROTHER' | 'YOU';
  text: string;
  id: number;
}

const BEST_TIMES_KEY = 'blind_search_best_times_v1';

function loadBestTimes(): Partial<Record<LevelNumber, number>> {
  try {
    const raw = window.localStorage.getItem(BEST_TIMES_KEY);
    return raw ? (JSON.parse(raw) as Partial<Record<LevelNumber, number>>) : {};
  } catch {
    return {};
  }
}

function saveBestTimes(best: Partial<Record<LevelNumber, number>>): void {
  try {
    window.localStorage.setItem(BEST_TIMES_KEY, JSON.stringify(best));
  } catch {
    // ignore storage errors
  }
}

let nextCalloutId = 1;

interface SurvivalState {
  outcome: RunOutcome;
  /** Forward-counting stopwatch elapsed seconds */
  elapsedTime: number;
  /** Best (lowest) completion time per level, persisted in localStorage */
  bestTimes: Partial<Record<LevelNumber, number>>;
  isNewBest: boolean;

  patience: number; // 0..100
  focus: number; // 0..100
  isSquinting: boolean;
  throwsCount: number;
  bumpsCount: number;
  /** 0 = Chill, 1 = Annoyed, 2 = Menace, 3 = Full Gremlin */
  brotherAggression: number;
  brotherBonkCount: number;
  muted: boolean;
  callout: FamilyCallout | null;

  setResources: (elapsedTime: number, patience: number, focus: number, isSquinting: boolean) => void;
  adjustPatience: (delta: number) => void;
  recordThrow: () => void;
  recordBump: () => void;
  escalateBrother: () => number;
  recordWin: (level: LevelNumber) => void;
  setOutcome: (outcome: RunOutcome) => void;
  showCallout: (speaker: FamilyCallout['speaker'], text: string) => void;
  clearCallout: (id?: number) => void;
  toggleMute: () => void;
  resetRun: () => void;
}

export const useSurvivalStore = create<SurvivalState>((set, get) => ({
  outcome: 'active',
  elapsedTime: 0,
  bestTimes: typeof window !== 'undefined' ? loadBestTimes() : {},
  isNewBest: false,

  patience: 100,
  focus: 100,
  isSquinting: false,
  throwsCount: 0,
  bumpsCount: 0,
  brotherAggression: 0,
  brotherBonkCount: 0,
  muted: false,
  callout: null,

  setResources: (elapsedTime, patience, focus, isSquinting) =>
    set({ elapsedTime, patience, focus, isSquinting }),

  adjustPatience: (delta) =>
    set((state) => {
      if (state.outcome !== 'active') return state;
      const next = Math.max(0, Math.min(100, state.patience + delta));
      if (next <= 0) {
        soundEngine.playFail();
        return { patience: 0, outcome: 'out_of_patience' };
      }
      return { patience: next };
    }),

  recordThrow: () => set((state) => ({ throwsCount: state.throwsCount + 1 })),
  recordBump: () => set((state) => ({ bumpsCount: state.bumpsCount + 1 })),

  escalateBrother: () => {
    let nextLevel = 0;
    set((state) => {
      nextLevel = Math.min(3, state.brotherAggression + 1);
      return {
        brotherAggression: nextLevel,
        brotherBonkCount: state.brotherBonkCount + 1,
      };
    });
    return nextLevel;
  },

  recordWin: (level) => {
    const { elapsedTime, bestTimes, patience, throwsCount, bumpsCount } = get();
    const rounded = Math.max(1, Math.round(elapsedTime));
    const prevBest = bestTimes[level];
    const isNewBest = prevBest === undefined || rounded < prevBest;
    const nextBest = isNewBest ? { ...bestTimes, [level]: rounded } : bestTimes;
    if (isNewBest) {
      saveBestTimes(nextBest);
    }
    useProgressionStore.getState().recordSearchWin(level, rounded, patience, throwsCount + bumpsCount);
    set({ outcome: 'won', isSquinting: false, bestTimes: nextBest, isNewBest });
  },

  setOutcome: (outcome) =>
    set((state) => {
      if (state.outcome !== 'active' && outcome !== 'active') return state;
      if (outcome === 'out_of_patience') {
        soundEngine.playFail();
      }
      return { outcome, isSquinting: false };
    }),

  showCallout: (speaker, text) => {
    soundEngine.playVoiceLine(text);
    set({ callout: { speaker, text, id: nextCalloutId++ } });
  },

  clearCallout: (id) =>
    set((state) => {
      if (!state.callout) return state;
      if (id !== undefined && state.callout.id !== id) return state;
      return { callout: null };
    }),

  toggleMute: () =>
    set((state) => {
      const muted = !state.muted;
      soundEngine.setMuted(muted);
      return { muted };
    }),

  resetRun: () => {
    soundEngine.stopAmbient();
    set({
      outcome: 'active',
      elapsedTime: 0,
      isNewBest: false,
      patience: 100,
      focus: 100,
      isSquinting: false,
      throwsCount: 0,
      bumpsCount: 0,
      brotherAggression: 0,
      brotherBonkCount: 0,
      callout: null,
    });
  },
}));
