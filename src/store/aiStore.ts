import { create } from 'zustand';

export type AIEngineMode = 'local' | 'connected' | 'fallback';

interface AIState {
  mode: AIEngineMode;
  recentEvents: string[];
  lastSource: 'ai' | 'local';

  setMode: (mode: AIEngineMode) => void;
  setLastSource: (source: 'ai' | 'local') => void;
  recordEvent: (event: string) => void;
  clearEvents: () => void;
}

export const useAIStore = create<AIState>((set) => ({
  mode: import.meta.env.VITE_AI_ENDPOINT ? 'connected' : 'local',
  recentEvents: [],
  lastSource: 'local',

  setMode: (mode) => set({ mode }),
  setLastSource: (lastSource) => set({ lastSource }),

  recordEvent: (event) =>
    set((state) => ({
      recentEvents: [...state.recentEvents.slice(-5), event],
    })),

  clearEvents: () => set({ recentEvents: [] }),
}));
