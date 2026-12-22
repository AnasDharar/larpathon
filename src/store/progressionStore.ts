import { create } from 'zustand';
import type { LevelNumber } from './gameStore';

export type RankGrade = 'S' | 'A' | 'B' | 'C';

export interface BadgeDef {
  id: string;
  title: string;
  note: string;
}

export const BADGE_CATALOG: BadgeDef[] = [
  { id: 'first_find', title: '20/20 Club', note: 'Found your actual glasses' },
  { id: 'speed_demon', title: 'Speed Demon', note: 'Cleared a level in under 0:50' },
  { id: 'zero_chaos', title: 'Velvet Hands', note: 'Won with 0 bumps & 0 throws' },
  { id: 'task_helper', title: 'Good Kid', note: 'Finished 3 urgent tasks' },
  { id: 'gremlin_slayer', title: 'Bonk Champ', note: 'Bonked your brother 3 times' },
  { id: 'smooth_date', title: 'Soulmate', note: 'Scored 80+ ♥ on the Date' },
  { id: 'blind_hero', title: 'Blind Legend', note: '80+ ♥ Date with NO glasses!' },
  { id: 'disaster_date', title: 'Plastic Cactus', note: 'Got ghosted at 0 ♥' },
];

const PROG_KEY = 'blind_search_progression_v1';

interface SavedProgression {
  unlockedBadges: string[];
  bestRanks: Partial<Record<LevelNumber, RankGrade>>;
  totalWins: number;
  totalTasksDone: number;
  totalBonks: number;
  bestDateAttachment: number;
}

const RANK_ORDER: Record<RankGrade, number> = { S: 4, A: 3, B: 2, C: 1 };

export function computeRunRank(
  elapsedSec: number,
  patience: number,
  chaos: number,
): RankGrade {
  if (elapsedSec <= 50 && patience >= 75 && chaos <= 2) return 'S';
  if (elapsedSec <= 95 && patience >= 50) return 'A';
  if (patience >= 25) return 'B';
  return 'C';
}

function loadProg(): SavedProgression {
  try {
    const raw = window.localStorage.getItem(PROG_KEY);
    if (!raw) {
      return {
        unlockedBadges: [],
        bestRanks: {},
        totalWins: 0,
        totalTasksDone: 0,
        totalBonks: 0,
        bestDateAttachment: 0,
      };
    }
    const p = JSON.parse(raw) as Partial<SavedProgression>;
    return {
      unlockedBadges: Array.isArray(p.unlockedBadges) ? p.unlockedBadges : [],
      bestRanks: p.bestRanks ?? {},
      totalWins: typeof p.totalWins === 'number' ? p.totalWins : 0,
      totalTasksDone: typeof p.totalTasksDone === 'number' ? p.totalTasksDone : 0,
      totalBonks: typeof p.totalBonks === 'number' ? p.totalBonks : 0,
      bestDateAttachment: typeof p.bestDateAttachment === 'number' ? p.bestDateAttachment : 0,
    };
  } catch {
    return {
      unlockedBadges: [],
      bestRanks: {},
      totalWins: 0,
      totalTasksDone: 0,
      totalBonks: 0,
      bestDateAttachment: 0,
    };
  }
}

function saveProg(s: SavedProgression): void {
  try {
    window.localStorage.setItem(PROG_KEY, JSON.stringify(s));
  } catch {
    // ignore storage errors
  }
}

interface ProgressionState extends SavedProgression {
  lastRank: RankGrade | null;
  recentBadge: BadgeDef | null;
  clearRecentBadge: () => void;
  recordSearchWin: (level: LevelNumber, elapsedSec: number, patience: number, chaos: number) => void;
  recordTaskDone: () => void;
  recordBonk: () => void;
  recordDateResult: (attachment: number, visionId: string) => void;
}

function persistAndEmit(
  get: () => ProgressionState,
  set: (partial: Partial<ProgressionState>) => void,
  next: SavedProgression,
  candidateIds: string[],
  lastRank?: RankGrade,
) {
  let unlocked = [...next.unlockedBadges];
  let newlyUnlocked: BadgeDef | null = null;
  for (const id of candidateIds) {
    if (!unlocked.includes(id)) {
      unlocked.push(id);
      newlyUnlocked = BADGE_CATALOG.find((b) => b.id === id) ?? newlyUnlocked;
    }
  }
  const merged: SavedProgression = { ...next, unlockedBadges: unlocked };
  saveProg(merged);
  set({
    ...merged,
    ...(lastRank ? { lastRank } : {}),
    ...(newlyUnlocked ? { recentBadge: newlyUnlocked } : { recentBadge: get().recentBadge }),
  });
}

const initial: SavedProgression =
  typeof window !== 'undefined'
    ? loadProg()
    : {
        unlockedBadges: [],
        bestRanks: {},
        totalWins: 0,
        totalTasksDone: 0,
        totalBonks: 0,
        bestDateAttachment: 0,
      };

export const useProgressionStore = create<ProgressionState>((set, get) => ({
  ...initial,
  lastRank: null,
  recentBadge: null,

  clearRecentBadge: () => set({ recentBadge: null }),

  recordSearchWin: (level, elapsedSec, patience, chaos) => {
    const s = get();
    const rank = computeRunRank(elapsedSec, patience, chaos);
    const prevRank = s.bestRanks[level];
    const bestRanks =
      !prevRank || RANK_ORDER[rank] > RANK_ORDER[prevRank]
        ? { ...s.bestRanks, [level]: rank }
        : s.bestRanks;

    const candidates: string[] = ['first_find'];
    if (elapsedSec < 50) candidates.push('speed_demon');
    if (chaos === 0) candidates.push('zero_chaos');

    persistAndEmit(
      get,
      set,
      {
        unlockedBadges: s.unlockedBadges,
        bestRanks,
        totalWins: s.totalWins + 1,
        totalTasksDone: s.totalTasksDone,
        totalBonks: s.totalBonks,
        bestDateAttachment: s.bestDateAttachment,
      },
      candidates,
      rank,
    );
  },

  recordTaskDone: () => {
    const s = get();
    const totalTasksDone = s.totalTasksDone + 1;
    persistAndEmit(
      get,
      set,
      {
        unlockedBadges: s.unlockedBadges,
        bestRanks: s.bestRanks,
        totalWins: s.totalWins,
        totalTasksDone,
        totalBonks: s.totalBonks,
        bestDateAttachment: s.bestDateAttachment,
      },
      totalTasksDone >= 3 ? ['task_helper'] : [],
    );
  },

  recordBonk: () => {
    const s = get();
    const totalBonks = s.totalBonks + 1;
    persistAndEmit(
      get,
      set,
      {
        unlockedBadges: s.unlockedBadges,
        bestRanks: s.bestRanks,
        totalWins: s.totalWins,
        totalTasksDone: s.totalTasksDone,
        totalBonks,
        bestDateAttachment: s.bestDateAttachment,
      },
      totalBonks >= 3 ? ['gremlin_slayer'] : [],
    );
  },

  recordDateResult: (attachment, visionId) => {
    const s = get();
    const candidates: string[] = [];
    if (attachment >= 80) candidates.push('smooth_date');
    if (attachment >= 80 && visionId === 'none') candidates.push('blind_hero');
    if (attachment <= 0) candidates.push('disaster_date');

    persistAndEmit(
      get,
      set,
      {
        unlockedBadges: s.unlockedBadges,
        bestRanks: s.bestRanks,
        totalWins: s.totalWins,
        totalTasksDone: s.totalTasksDone,
        totalBonks: s.totalBonks,
        bestDateAttachment: Math.max(s.bestDateAttachment, Math.round(attachment)),
      },
      candidates,
    );
  },
}));
