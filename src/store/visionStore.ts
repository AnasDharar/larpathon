import { create } from 'zustand';
import type { EquippableSpectacleId } from '../components/game/spectacles';

interface VisionState {
  equippedId: EquippableSpectacleId;
  unlockedIds: EquippableSpectacleId[];
  /** Temporary clarity boost (0..1) reserved for Phase 4 Focus mechanic */
  focusStrength: number;

  unlockSpectacle: (id: EquippableSpectacleId) => void;
  equipSpectacle: (id: EquippableSpectacleId) => void;
  setFocusStrength: (strength: number) => void;
  resetVision: () => void;
}

export const useVisionStore = create<VisionState>((set) => ({
  equippedId: 'none',
  unlockedIds: ['none'],
  focusStrength: 0,

  unlockSpectacle: (id) =>
    set((state) =>
      state.unlockedIds.includes(id)
        ? state
        : { unlockedIds: [...state.unlockedIds, id] },
    ),

  equipSpectacle: (id) =>
    set((state) =>
      state.unlockedIds.includes(id) ? { equippedId: id } : state,
    ),

  setFocusStrength: (strength) =>
    set({ focusStrength: Math.max(0, Math.min(1, strength)) }),

  resetVision: () =>
    set({
      equippedId: 'none',
      unlockedIds: ['none'],
      focusStrength: 0,
    }),
}));
