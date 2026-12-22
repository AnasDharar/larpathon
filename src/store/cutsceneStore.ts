import { create } from 'zustand';
import { soundEngine } from '../components/game/soundEngine';
import { cutsceneAudio } from '../components/story/cutsceneAudio';

export type CutsceneId = 'wake_up' | 'date_departure' | 'cafe_arrival' | 'date_ending';

export interface CutsceneBeat {
  speaker: 'YOU' | 'MOM' | 'BROTHER' | 'MAYA';
  text: string;
  /** Minimum fallback duration if audio is muted or blocked */
  durationSec: number;
}

export const CUTSCENE_TITLES: Record<CutsceneId, { act: string; location: string }> = {
  wake_up: { act: 'ACT I · 08:58 AM', location: 'Your Bedroom' },
  date_departure: { act: 'ACT II · RUNNING LATE', location: 'Front Porch' },
  cafe_arrival: { act: 'ACT III · JUST IN TIME?', location: 'Brew & Bloom Café' },
  date_ending: { act: 'EPILOGUE', location: 'The Verdict' },
};

interface CutsceneState {
  activeCutscene: CutsceneId | null;
  beats: CutsceneBeat[];
  beatIndex: number;
  beatStartedAt: number;
  beatExpectedMs: number;
  /** Increments on every beat/cut so overlay can play a crisp cross-fade pulse */
  cutKey: number;
  variant: 'default' | 'clean' | 'bumpy' | 'good' | 'mid' | 'bad';
  onComplete: (() => void) | null;

  playCutscene: (
    id: CutsceneId,
    beats: CutsceneBeat[],
    variant: CutsceneState['variant'],
    onComplete: () => void,
  ) => void;
  advanceBeat: () => void;
  skipCutscene: () => void;
}

let beatHoldTimer: number | null = null;
let fallbackTimer: number | null = null;

function clearTimers() {
  if (beatHoldTimer !== null) {
    window.clearTimeout(beatHoldTimer);
    beatHoldTimer = null;
  }
  if (fallbackTimer !== null) {
    window.clearTimeout(fallbackTimer);
    fallbackTimer = null;
  }
}

function playBeatAudio(
  id: CutsceneId,
  beat: CutsceneBeat,
  beatIndex: number,
  variant: CutsceneState['variant'],
  onAutoAdvance: () => void,
) {
  clearTimers();
  cutsceneAudio.playBeatCue(id, beatIndex, variant);

  const fallbackMs = Math.max(3200, beat.durationSec * 1000);
  const startedAt = performance.now();

  const played = soundEngine.playVoiceLine(beat.text, () => {
    // Give a natural cinematic breath after the voice finishes before cutting!
    clearTimers();
    const elapsed = performance.now() - startedAt;
    const minWait = Math.max(480, 2200 - elapsed);
    beatHoldTimer = window.setTimeout(onAutoAdvance, minWait);
  });

  // Safety fallback if muted, autoplay blocked, or clip fails
  fallbackTimer = window.setTimeout(onAutoAdvance, played ? fallbackMs + 2800 : fallbackMs);
  return { startedAt, expectedMs: fallbackMs };
}

export const useCutsceneStore = create<CutsceneState>((set, get) => ({
  activeCutscene: null,
  beats: [],
  beatIndex: 0,
  beatStartedAt: 0,
  beatExpectedMs: 4200,
  cutKey: 0,
  variant: 'default',
  onComplete: null,

  playCutscene: (id, beats, variant, onComplete) => {
    soundEngine.unlock();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    if (!beats[0]) {
      onComplete?.();
      return;
    }

    const timing = playBeatAudio(id, beats[0], 0, variant, () => {
      if (get().activeCutscene === id && get().beatIndex === 0) {
        get().advanceBeat();
      }
    });

    set((s) => ({
      activeCutscene: id,
      beats,
      beatIndex: 0,
      beatStartedAt: timing.startedAt,
      beatExpectedMs: timing.expectedMs,
      cutKey: s.cutKey + 1,
      variant,
      onComplete,
    }));
  },

  advanceBeat: () => {
    const { activeCutscene, beatIndex, beats, variant, onComplete } = get();
    if (!activeCutscene) return;
    const nextIdx = beatIndex + 1;
    if (nextIdx >= beats.length) {
      clearTimers();
      soundEngine.stopVoice();
      cutsceneAudio.stopAll();
      set({ activeCutscene: null, beats: [], beatIndex: 0, onComplete: null });
      onComplete?.();
      return;
    }

    const timing = playBeatAudio(activeCutscene, beats[nextIdx], nextIdx, variant, () => {
      if (get().activeCutscene === activeCutscene && get().beatIndex === nextIdx) {
        get().advanceBeat();
      }
    });

    set((s) => ({
      beatIndex: nextIdx,
      beatStartedAt: timing.startedAt,
      beatExpectedMs: timing.expectedMs,
      cutKey: s.cutKey + 1,
    }));
  },

  skipCutscene: () => {
    const { onComplete } = get();
    clearTimers();
    soundEngine.stopVoice();
    cutsceneAudio.stopAll();
    set({ activeCutscene: null, beats: [], beatIndex: 0, onComplete: null });
    onComplete?.();
  },
}));

/** Pre-authored storymode beat builders */
export const STORY_BEATS = {
  wakeUp: (): CutsceneBeat[] => [
    { speaker: 'YOU', text: 'Ugh… five more minutes… wait a second. Where are my glasses?!', durationSec: 4.8 },
    { speaker: 'BROTHER', text: 'Morning, zero-eyes! Good luck finding them before everyone leaves!', durationSec: 4.5 },
    { speaker: 'MOM', text: 'Wake up already! Do NOT tell me you misplaced them again!', durationSec: 4.4 },
  ],
  dateDeparture: (): CutsceneBeat[] => [
    { speaker: 'MAYA', text: "Hey! I'm waiting outside Brew and Bloom—don't be late!", durationSec: 4.1 },
    { speaker: 'YOU', text: 'Okay… no turning back. Just steer straight and pray I miss the cars!', durationSec: 4.6 },
  ],
  cafeArrival: (bumpy: boolean): CutsceneBeat[] => [
    {
      speaker: 'MAYA',
      text: bumpy
        ? 'Whoa… why is there a traffic cone stuck to your scooter wheel?!'
        : 'Ooh, right on time! Come on in, I saved us the window table!',
      durationSec: 4.4,
    },
    { speaker: 'YOU', text: 'Totally meant to do that. It’s a bold fashion statement!', durationSec: 4.0 },
  ],
  dateEnding: (tier: 'good' | 'mid' | 'bad'): CutsceneBeat[] => {
    if (tier === 'good') {
      return [
        { speaker: 'MAYA', text: "Honestly? That was the best date I've had all year! Same time tomorrow?", durationSec: 4.8 },
        { speaker: 'YOU', text: "Yes! And next time I'm bringing THREE backup pairs of glasses!", durationSec: 4.4 },
      ];
    }
    if (tier === 'mid') {
      return [
        { speaker: 'MAYA', text: "You're a complete disaster… and somehow really funny. Text me later?", durationSec: 4.7 },
        { speaker: 'YOU', text: 'Deal! Just read the text out loud for me next time!', durationSec: 4.0 },
      ];
    }
    return [
      { speaker: 'MAYA', text: 'So… I suddenly remembered I have to water my plastic cactus. Bye!', durationSec: 4.6 },
      { speaker: 'YOU', text: "Wait—we didn't even get dessert! Ugh… did my brother plan this?", durationSec: 4.6 },
    ];
  },
};
