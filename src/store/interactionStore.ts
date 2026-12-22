import { create } from 'zustand';
import {
  generateBedroomScenario,
  type BedroomZone,
  type PlacedScenarioItem,
} from '../components/game/hidingSlots';
import { useVisionStore } from './visionStore';
import { useSurvivalStore } from './survivalStore';
import { useFurnitureStore } from './furnitureStore';
import { useTaskStore } from './taskStore';
import { useAIStore } from './aiStore';
import { useGameStore, type LevelNumber } from './gameStore';
import { soundEngine } from '../components/game/soundEngine';
import { familyAIEngine } from '../components/game/ai/familyAIEngine';
import { resetAllPushables } from '../components/player/pushableRegistry';
import { ITEM_MAP } from '../components/game/itemCatalog';

interface InteractionState {
  scenario: PlacedScenarioItem[];
  shuffleVersion: number;

  targetedItemId: string | null;
  heldItemId: string | null;
  isInspecting: boolean;

  inspectedIds: string[];
  discoveredSpectacleIds: string[];
  searchedZones: BedroomZone[];

  foundActualSpectacles: boolean;
  showFoundModal: boolean;
  toastMessage: string | null;

  setTargetedItemId: (id: string | null) => void;
  setHeldItemId: (id: string | null) => void;
  setIsInspecting: (inspecting: boolean) => void;
  markItemInspected: (id: string) => void;
  recordSearchedZone: (zone: BedroomZone) => void;
  dismissFoundModal: () => void;
  setToastMessage: (msg: string | null) => void;
  reshuffleScenario: (levelOverride?: LevelNumber) => void;
}

export const useInteractionStore = create<InteractionState>((set) => ({
  scenario: generateBedroomScenario(useGameStore.getState().currentLevel),
  shuffleVersion: 0,

  targetedItemId: null,
  heldItemId: null,
  isInspecting: false,

  inspectedIds: [],
  discoveredSpectacleIds: [],
  searchedZones: [],

  foundActualSpectacles: false,
  showFoundModal: false,
  toastMessage: null,

  setTargetedItemId: (id) =>
    set((state) => (state.targetedItemId === id ? state : { targetedItemId: id })),

  setHeldItemId: (id) =>
    set((state) => ({
      heldItemId: id,
      isInspecting: id ? state.isInspecting : false,
      targetedItemId: id ? null : state.targetedItemId,
    })),

  setIsInspecting: (inspecting) =>
    set((state) => (state.isInspecting === inspecting ? state : { isInspecting: inspecting })),

  markItemInspected: (id) =>
    set((state) => {
      const inspectedIds = state.inspectedIds.includes(id)
        ? state.inspectedIds
        : [...state.inspectedIds, id];

      const isOld = id === 'old_spectacles';
      const isActual = id === 'actual_spectacles';

      const discoveredSpectacleIds =
        (isOld || isActual) && !state.discoveredSpectacleIds.includes(id)
          ? [...state.discoveredSpectacleIds, id]
          : state.discoveredSpectacleIds;

      const isFirstInspect = !state.inspectedIds.includes(id);
      const def = ITEM_MAP[id];
      const survival = useSurvivalStore.getState();

      let toastMessage = state.toastMessage;
      let nextHeldItemId = state.heldItemId;
      let nextIsInspecting = state.isInspecting;

      if (isOld && !state.discoveredSpectacleIds.includes(id)) {
        useVisionStore.getState().unlockSpectacle('old_spectacles');
        survival.adjustPatience(12);
        survival.showCallout(
          'MOM',
          'Found your old scratched pair? Better than bumping into furniture.',
        );
        soundEngine.playEquip(false);
        toastMessage = 'Old backup pair added! Press [2] to wear.';
      } else if (isActual && !state.discoveredSpectacleIds.includes(id)) {
        const vision = useVisionStore.getState();
        vision.unlockSpectacle('actual_spectacles');
        vision.equipSpectacle('actual_spectacles');
        // Remove worn spectacles from hand immediately!
        if (state.heldItemId === 'actual_spectacles') {
          nextHeldItemId = null;
          nextIsInspecting = false;
        }
        survival.recordWin(useGameStore.getState().currentLevel);
        survival.showCallout('YOU', 'Finally! Wait—did I really just walk past these twice?');
        soundEngine.playEquip(true);
      } else if (isFirstInspect && def?.category === 'decoy') {
        soundEngine.playDecoyBonk();
        useAIStore.getState().recordEvent('inspected_decoy');
        if (state.inspectedIds.length < 3) {
          void familyAIEngine.requestBrotherReaction('decoy_mistake').then((d) => {
            if (useSurvivalStore.getState().outcome === 'active') {
              useSurvivalStore.getState().showCallout('BROTHER', d.line);
            }
          });
        }
      }

      return {
        heldItemId: nextHeldItemId,
        isInspecting: nextIsInspecting,
        inspectedIds,
        discoveredSpectacleIds,
        foundActualSpectacles: state.foundActualSpectacles || isActual,
        showFoundModal: isActual && !state.foundActualSpectacles ? true : state.showFoundModal,
        toastMessage,
      };
    }),

  recordSearchedZone: (zone) =>
    set((state) =>
      state.searchedZones.includes(zone)
        ? state
        : { searchedZones: [...state.searchedZones, zone] },
    ),

  dismissFoundModal: () => set({ showFoundModal: false }),

  setToastMessage: (msg) => set({ toastMessage: msg }),

  reshuffleScenario: (levelOverride) => {
    const level = levelOverride ?? useGameStore.getState().currentLevel;
    useGameStore.getState().setLevel(level);
    useVisionStore.getState().resetVision();
    useSurvivalStore.getState().resetRun();
    useFurnitureStore.getState().resetFurniture();
    useTaskStore.getState().resetTasks();
    resetAllPushables();

    // Difficulty presets for Levels 3 & 4
    if (level === 3) {
      useSurvivalStore.setState({ brotherAggression: 1 });
    } else if (level === 4) {
      useSurvivalStore.setState({ brotherAggression: 2, patience: 85 });
    }

    const levelMsgs: Record<LevelNumber, string> = {
      1: 'Level 1: The Bedroom (-2)',
      2: 'Level 2: Whole House (-4)',
      3: 'Level 3: Worse Prescription (-6) — Brother is annoyed!',
      4: 'Level 4: Ultimate Betrayal (-10) — Watch out!',
    };

    set((state) => ({
      scenario: generateBedroomScenario(level),
      shuffleVersion: state.shuffleVersion + 1,
      targetedItemId: null,
      heldItemId: null,
      isInspecting: false,
      inspectedIds: [],
      discoveredSpectacleIds: [],
      searchedZones: [],
      foundActualSpectacles: false,
      showFoundModal: false,
      toastMessage: levelMsgs[level],
    }));
  },
}));
