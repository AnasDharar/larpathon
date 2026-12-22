import { create } from 'zustand';
import { soundEngine } from '../components/game/soundEngine';
import { STORY_BEATS, useCutsceneStore } from './cutsceneStore';
import { useProgressionStore } from './progressionStore';
import { useVisionStore } from './visionStore';

export const dateRuntimeFeedback = {
  mayaBounce: 0,
  mayaShake: 0,
  warningLane: null as number | null,
};

export type DateStage = 'inactive' | 'bike' | 'menu' | 'eating' | 'verdict';

export interface MenuOption {
  id: string;
  label: string;
  subtitle: string;
  isCorrect: boolean;
  mayaReply: string;
  penalty: number;
}

export const MENU_ROUNDS: { prompt: string; options: MenuOption[] }[] = [
  {
    prompt: "Maya: \"I'd love something sweet, cold, and comforting to drink!\"",
    options: [
      {
        id: 'matcha',
        label: 'Iced Honey Matcha',
        subtitle: 'Sweet, chilled, creamy',
        isCorrect: true,
        mayaReply: '"Aww, iced honey matcha! You actually know me so well!"',
        penalty: 0,
      },
      {
        id: 'onion',
        label: 'Raw Onion Espresso',
        subtitle: 'Bold & unforgettable',
        isCorrect: false,
        mayaReply: '"WAIT… did you just order me ONION espresso?!"',
        penalty: -24,
      },
      {
        id: 'vinegar',
        label: 'Warm Pickle Tonic',
        subtitle: 'Tangy house special',
        isCorrect: false,
        mayaReply: '"Uh… is this a prank? My eyes are watering!"',
        penalty: -22,
      },
      {
        id: 'lava',
        label: 'Chili Pepper Latte',
        subtitle: 'Extremely spicy!',
        isCorrect: false,
        mayaReply: '"OH NO, my tongue is literally on fire!!"',
        penalty: -20,
      },
    ],
  },
  {
    prompt: "Maya: \"And for food—something classic Italian, definitely NOT fishy!\"",
    options: [
      {
        id: 'sardine',
        label: 'Sardine Jelly Toast',
        subtitle: 'Extra fishy',
        isCorrect: false,
        mayaReply: '"Oh… oh god, it smells like a harbor in here!"',
        penalty: -26,
      },
      {
        id: 'pasta',
        label: 'Truffle Cream Pasta',
        subtitle: 'Warm classic Italian',
        isCorrect: true,
        mayaReply: '"Yum!! Truffle pasta is literally my favorite dish!"',
        penalty: 0,
      },
      {
        id: 'biscuit',
        label: 'Crunchy Dog Biscuit',
        subtitle: 'Mystery café item',
        isCorrect: false,
        mayaReply: '"Excuse me… why is there a bone-shaped biscuit on my plate?"',
        penalty: -28,
      },
      {
        id: 'garlic',
        label: 'Garlic Ice Cream',
        subtitle: 'Bold dessert',
        isCorrect: false,
        mayaReply: '"Welp, guess we’re keeping a 6-foot radius tonight!"',
        penalty: -18,
      },
    ],
  },
];

interface DateState {
  stage: DateStage;
  /** 2:00 countdown before the date in Level 4! */
  dateCountdown: number;
  attachment: number; // Starts at 100!
  bikeTimeLeft: number;
  bikeBumps: number;
  menuRound: number;
  bitesDone: number;
  lastReaction: string | null;
  lastDelta: number | null;
  feedbackTag: { text: string; tone: 'good' | 'bad'; id: number } | null;
  hitFlashId: number;
  leaningCloser: boolean;

  setDateCountdown: (s: number) => void;
  startDate: () => void;
  exitDate: () => void;
  setBikeTimeLeft: (s: number) => void;
  hitObstacle: (reason: string, penalty: number) => void;
  finishBikeRide: () => void;
  chooseMenuOption: (opt: MenuOption) => void;
  takeBite: (quality: 'perfect' | 'sloppy' | 'disaster') => void;
  setLeaningCloser: (leaning: boolean) => void;
  resetDateCountdown: () => void;
}

export const DATE_COUNTDOWN_SECONDS = 120; // 2:00!

let nextFeedbackId = 1;

export const useDateStore = create<DateState>((set, get) => ({
  stage: 'inactive',
  dateCountdown: DATE_COUNTDOWN_SECONDS,
  attachment: 100,
  bikeTimeLeft: 20,
  bikeBumps: 0,
  menuRound: 0,
  bitesDone: 0,
  lastReaction: null,
  lastDelta: null,
  feedbackTag: null,
  hitFlashId: 0,
  leaningCloser: false,

  setDateCountdown: (s) => set({ dateCountdown: Math.max(0, s) }),

  startDate: () => {
    soundEngine.stopAmbient();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    set({
      stage: 'bike',
      attachment: 100,
      bikeTimeLeft: 20,
      bikeBumps: 0,
      menuRound: 0,
      bitesDone: 0,
      lastReaction: 'Steer with A/D (or ←/→)! Don’t hit cars on the way to Brew & Bloom!',
      lastDelta: null,
      feedbackTag: null,
      leaningCloser: false,
    });
    // Play Storymode departure cutscene (getting on bike!) before the ride starts!
    useCutsceneStore
      .getState()
      .playCutscene('date_departure', STORY_BEATS.dateDeparture(), 'default', () => {
        soundEngine.playHornHonk();
      });
  },

  exitDate: () =>
    set({
      stage: 'inactive',
      lastReaction: null,
      lastDelta: null,
      leaningCloser: false,
    }),

  setBikeTimeLeft: (bikeTimeLeft) => set({ bikeTimeLeft }),

  hitObstacle: (reason, penalty) =>
    set((state) => {
      if (state.stage !== 'bike') return state;
      soundEngine.playHornHonk();
      const next = Math.max(0, state.attachment + penalty);
      if (next <= 0) {
        useProgressionStore
          .getState()
          .recordDateResult(0, useVisionStore.getState().equippedId);
        window.setTimeout(() => {
          if (useDateStore.getState().stage !== 'verdict') return;
          useCutsceneStore
            .getState()
            .playCutscene('date_ending', STORY_BEATS.dateEnding('bad'), 'bad', () => {});
        }, 120);
      }
      return {
        attachment: next,
        bikeBumps: state.bikeBumps + 1,
        lastReaction: reason,
        lastDelta: penalty,
        feedbackTag: { text: penalty <= -12 ? 'CRASH!' : 'BONK!', tone: 'bad', id: nextFeedbackId++ },
        hitFlashId: state.hitFlashId + 1,
        stage: next <= 0 ? 'verdict' : 'bike',
      };
    }),

  finishBikeRide: () => {
    const bumpy = get().bikeBumps > 0;
    soundEngine.playEquip(false);
    set({
      stage: 'menu',
      menuRound: 0,
      lastReaction: bumpy
        ? '"Why is there a traffic cone stuck to your wheel?!"'
        : '"Whoa, smooth arrival! Ready to order?"',
      lastDelta: null,
    });
    // Play Storymode café arrival cutscene right after the bike ride!
    useCutsceneStore
      .getState()
      .playCutscene(
        'cafe_arrival',
        STORY_BEATS.cafeArrival(bumpy),
        bumpy ? 'bumpy' : 'clean',
        () => {},
      );
  },

  chooseMenuOption: (opt) =>
    set((state) => {
      if (state.stage !== 'menu') return state;
      if (opt.isCorrect) {
        soundEngine.playEquip(true);
        dateRuntimeFeedback.mayaBounce = 1.0;
      } else {
        soundEngine.playDecoyBonk();
        dateRuntimeFeedback.mayaShake = 1.0;
      }

      const nextAtt = Math.max(0, state.attachment + opt.penalty);
      const tag = opt.isCorrect
        ? { text: 'NAILED IT!', tone: 'good' as const, id: nextFeedbackId++ }
        : { text: 'YUCK!!', tone: 'bad' as const, id: nextFeedbackId++ };

      if (nextAtt <= 0) {
        useProgressionStore
          .getState()
          .recordDateResult(0, useVisionStore.getState().equippedId);
        window.setTimeout(() => {
          if (useDateStore.getState().stage !== 'verdict') return;
          useCutsceneStore
            .getState()
            .playCutscene('date_ending', STORY_BEATS.dateEnding('bad'), 'bad', () => {});
        }, 120);
        return {
          attachment: 0,
          lastReaction: opt.mayaReply,
          lastDelta: opt.penalty,
          feedbackTag: tag,
          hitFlashId: state.hitFlashId + 1,
          stage: 'verdict',
        };
      }

      const nextRound = state.menuRound + 1;
      if (nextRound >= MENU_ROUNDS.length) {
        return {
          attachment: nextAtt,
          lastReaction: `${opt.mayaReply} Now eat carefully without poking your eye!`,
          lastDelta: opt.penalty || null,
          feedbackTag: tag,
          hitFlashId: opt.isCorrect ? state.hitFlashId : state.hitFlashId + 1,
          stage: 'eating',
          bitesDone: 0,
        };
      }

      return {
        attachment: nextAtt,
        menuRound: nextRound,
        lastReaction: opt.mayaReply,
        lastDelta: opt.penalty || null,
        feedbackTag: tag,
        hitFlashId: opt.isCorrect ? state.hitFlashId : state.hitFlashId + 1,
      };
    }),

  takeBite: (quality) =>
    set((state) => {
      if (state.stage !== 'eating') return state;
      let penalty = 0;
      let reaction = 'Clean bite! Suave and totally under control.';
      let tagText = 'PERFECT!';
      let tagTone: 'good' | 'bad' = 'good';

      if (quality === 'perfect') {
        soundEngine.playEquip(false);
        dateRuntimeFeedback.mayaBounce = 0.85;
      } else if (quality === 'sloppy') {
        soundEngine.playDrop();
        penalty = -12;
        reaction = 'You flicked sauce onto your chin. "Need a napkin… or five?"';
        tagText = 'MESSY!';
        tagTone = 'bad';
        dateRuntimeFeedback.mayaShake = 0.65;
      } else {
        soundEngine.playBrotherBonk();
        penalty = -22;
        reaction = 'You poked your nose with the fork and tipped your water! "OH NO!"';
        tagText = 'OUCH!!';
        tagTone = 'bad';
        dateRuntimeFeedback.mayaShake = 1.0;
      }

      const nextAtt = Math.max(0, state.attachment + penalty);
      const nextBites = state.bitesDone + 1;
      const done = nextAtt <= 0 || nextBites >= 3;

      if (done) {
        useProgressionStore
          .getState()
          .recordDateResult(nextAtt, useVisionStore.getState().equippedId);
        const tier: 'good' | 'mid' | 'bad' =
          nextAtt >= 80 ? 'good' : nextAtt >= 45 ? 'mid' : 'bad';
        window.setTimeout(() => {
          if (useDateStore.getState().stage !== 'verdict') return;
          useCutsceneStore
            .getState()
            .playCutscene('date_ending', STORY_BEATS.dateEnding(tier), tier, () => {});
        }, 120);
      }

      return {
        attachment: nextAtt,
        bitesDone: nextBites,
        lastReaction: reaction,
        lastDelta: penalty || null,
        feedbackTag: { text: tagText, tone: tagTone, id: nextFeedbackId++ },
        hitFlashId: quality === 'perfect' ? state.hitFlashId : state.hitFlashId + 1,
        stage: done ? 'verdict' : 'eating',
      };
    }),

  setLeaningCloser: (leaningCloser) => set({ leaningCloser }),

  resetDateCountdown: () => set({ dateCountdown: DATE_COUNTDOWN_SECONDS }),
}));
