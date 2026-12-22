import { useGameStore } from '../../../store/gameStore';
import { useInteractionStore } from '../../../store/interactionStore';
import { useSurvivalStore } from '../../../store/survivalStore';
import { useVisionStore } from '../../../store/visionStore';
import { useTaskStore } from '../../../store/taskStore';
import { useAIStore } from '../../../store/aiStore';
import { SLOT_MAP } from '../hidingSlots';
import {
  getLegalBrotherEvents,
  getLegalDirectorEvents,
  validateAIDecision,
} from './guardrails';
import {
  getLocalBrotherReaction,
  getLocalDirectorLine,
  getLocalMomHint,
} from './scriptedBank';
import type {
  AIDecision,
  AIRequestPayload,
  AllowedAIEvent,
  BrotherTrigger,
  DirectorTrigger,
  GameSnapshot,
} from './types';

const AI_ENDPOINT = import.meta.env.VITE_AI_ENDPOINT as string | undefined;
const AI_TIMEOUT_MS = 2500;

/**
 * Builds a sanitized, rule-safe snapshot of current game state.
 * Never includes exact XYZ coordinates or secret container IDs.
 */
export function buildGameSnapshot(): GameSnapshot {
  const game = useGameStore.getState();
  const interaction = useInteractionStore.getState();
  const survival = useSurvivalStore.getState();
  const vision = useVisionStore.getState();
  const task = useTaskStore.getState();
  const ai = useAIStore.getState();

  const placedActual = interaction.scenario.find((p) => p.itemId === 'actual_spectacles');
  const slot = placedActual ? SLOT_MAP[placedActual.slotId] : undefined;

  let actualRoom: GameSnapshot['actualRoom'] = 'bedroom';
  if (
    slot?.zone === 'bathroom' ||
    slot?.zone === 'hallway' ||
    slot?.zone === 'kitchen' ||
    slot?.zone === 'living' ||
    slot?.zone === 'yard'
  ) {
    actualRoom = slot.zone;
  }

  return {
    level: game.currentLevel,
    elapsedTime: Math.round(survival.elapsedTime),
    patience: Math.round(survival.patience),
    throwsCount: survival.throwsCount,
    inspectedCount: interaction.inspectedIds.length,
    searchedZones: [...interaction.searchedZones],
    actualRoom,
    actualIsHidden: Boolean(slot?.tags.includes('hidden')),
    equippedSpectacles: vision.equippedId,
    hasOldSpectacles: vision.unlockedIds.includes('old_spectacles'),
    actualHeldOrUnlocked:
      interaction.heldItemId === 'actual_spectacles' ||
      vision.unlockedIds.includes('actual_spectacles'),
    activeTaskId: task.activeTask?.id ?? null,
    recentEvents: [...ai.recentEvents],
  };
}

/**
 * Calls optional external AI proxy endpoint (`VITE_AI_ENDPOINT`) with a strict timeout.
 * Validates output through `guardrails.ts` and falls back instantaneously to the
 * deterministic local scripted bank when offline, unconfigured, or rejected.
 */
async function queryHybridAI(
  payload: AIRequestPayload,
  expectedSpeaker: AIDecision['speaker'],
  fallback: AIDecision,
): Promise<AIDecision> {
  const aiStore = useAIStore.getState();

  if (!AI_ENDPOINT) {
    aiStore.setMode('local');
    aiStore.setLastSource('local');
    return fallback;
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const res = await fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`AI HTTP ${res.status}`);
    }

    const data: unknown = await res.json();
    const validated = validateAIDecision(
      data,
      expectedSpeaker,
      payload.allowedEvents,
      payload.snapshot,
      fallback,
    );

    aiStore.setMode(validated.source === 'ai' ? 'connected' : 'fallback');
    aiStore.setLastSource(validated.source);
    return validated;
  } catch {
    aiStore.setMode('fallback');
    aiStore.setLastSource('local');
    return fallback;
  } finally {
    window.clearTimeout(timer);
  }
}

export const familyAIEngine = {
  async requestMomHint(): Promise<AIDecision> {
    const snapshot = buildGameSnapshot();
    const fallback = getLocalMomHint(snapshot);
    const allowedEvents: AllowedAIEvent[] = ['none'];

    return queryHybridAI(
      { role: 'mom_hint', trigger: 'player_asked', snapshot, allowedEvents },
      'MOM',
      fallback,
    );
  },

  async requestBrotherReaction(trigger: BrotherTrigger): Promise<AIDecision> {
    const snapshot = buildGameSnapshot();
    const fallback = getLocalBrotherReaction(snapshot, trigger);
    const allowedEvents = getLegalBrotherEvents(snapshot);

    return queryHybridAI(
      { role: 'brother_reaction', trigger, snapshot, allowedEvents },
      'BROTHER',
      fallback,
    );
  },

  async requestScenarioDirectorLine(trigger: DirectorTrigger): Promise<AIDecision> {
    const snapshot = buildGameSnapshot();
    const fallback = getLocalDirectorLine(snapshot, trigger);
    const allowedEvents = getLegalDirectorEvents(snapshot);

    return queryHybridAI(
      { role: 'scenario_director', trigger, snapshot, allowedEvents },
      'MOM',
      fallback,
    );
  },
};
