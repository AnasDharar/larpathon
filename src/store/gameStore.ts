import { create } from 'zustand';

export type GamePhase = 'start' | 'playing' | 'paused';
export type LevelNumber = 1 | 2 | 3 | 4;

interface GameState {
  gamePhase: GamePhase;
  currentLevel: LevelNumber;
  pointerLocked: boolean;
  pointerLockHint: string | null;
  showCeiling: boolean;
  sceneReady: boolean;
  canvasElement: HTMLCanvasElement | null;

  setLevel: (level: LevelNumber) => void;
  setCanvasElement: (el: HTMLCanvasElement | null) => void;
  markSceneReady: () => void;
  setPointerLocked: (locked: boolean) => void;
  setPointerLockHint: (hint: string | null) => void;
  enterPlaying: () => void;
  pauseGame: () => void;
  returnToStart: () => void;
  toggleCeiling: () => void;
  setShowCeiling: (show: boolean) => void;
}

export const useGameStore = create<GameState>((set) => ({
  gamePhase: 'start',
  currentLevel: 2,
  pointerLocked: false,
  pointerLockHint: null,
  showCeiling: true,
  sceneReady: false,
  canvasElement: null,

  setLevel: (level) => set({ currentLevel: level }),
  setCanvasElement: (el) => set({ canvasElement: el }),
  markSceneReady: () => set({ sceneReady: true }),
  setPointerLocked: (locked) =>
    set((state) => ({
      pointerLocked: locked,
      pointerLockHint: locked ? null : state.pointerLockHint,
      gamePhase: locked
        ? 'playing'
        : state.gamePhase === 'playing'
          ? 'paused'
          : state.gamePhase,
    })),
  setPointerLockHint: (hint) => set({ pointerLockHint: hint }),
  enterPlaying: () => set({ gamePhase: 'playing', pointerLockHint: null }),
  pauseGame: () => set({ gamePhase: 'paused' }),
  returnToStart: () => set({ gamePhase: 'start', pointerLocked: false, pointerLockHint: null }),
  toggleCeiling: () => set((state) => ({ showCeiling: !state.showCeiling })),
  setShowCeiling: (show) => set({ showCeiling: show }),
}));
