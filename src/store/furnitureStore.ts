import { create } from 'zustand';

/**
 * Tracks open/moved state for interactive bedroom furniture fixtures:
 * - Wardrobe doors (`wardrobe_door_left`, `wardrobe_door_right`)
 * - Nightstand drawers (`nightstand_lamp_drawer`, `nightstand_clock_drawer`)
 * - Study desk drawers (`desk_drawer_top`, `desk_drawer_bottom`)
 * - Movable bed pillows (`pillow_north`, `pillow_south`, `pillow_accent`)
 * - Storage bench hinged lid (`bench_lid`)
 */
interface FurnitureState {
  openFixtures: Record<string, boolean>;
  targetedFixtureId: string | null;

  toggleFixture: (id: string) => boolean;
  isFixtureOpen: (id: string) => boolean;
  setTargetedFixtureId: (id: string | null) => void;
  resetFurniture: () => void;
}

export const useFurnitureStore = create<FurnitureState>((set, get) => ({
  openFixtures: {},
  targetedFixtureId: null,

  toggleFixture: (id) => {
    const next = !get().openFixtures[id];
    set((state) => ({
      openFixtures: { ...state.openFixtures, [id]: next },
    }));
    return next;
  },

  isFixtureOpen: (id) => Boolean(get().openFixtures[id]),

  setTargetedFixtureId: (id) =>
    set((state) => (state.targetedFixtureId === id ? state : { targetedFixtureId: id })),

  resetFurniture: () => set({ openFixtures: {}, targetedFixtureId: null }),
}));
