import type { AIDecision, AllowedAIEvent, GameSnapshot } from './types';

const MAX_LINE_LENGTH = 138;

// Forbidden exact slot/coordinate leaks so AI hints stay playful & non-spoiling
const LEAK_PATTERNS = [
  /\b\d+\.\d+\s*,\s*-?\d+\.\d+/, // decimal coordinate pairs
  /slot[_ -]?id/i,
  /under_pillow_(north|south)/i,
  /nightstand_(lamp|clock)_drawer/i,
  /desk_top_drawer/i,
  /wardrobe_shelf_inside/i,
  /bathroom_mirror_cabinet/i,
  /bathroom_shower_shelf/i,
  /bathroom_toilet_tank/i,
  /hallway_console_top/i,
];

/**
 * Authoritative deterministic validator for AI decisions.
 * Rejects any unsafe event, exact slot leak, or malformed text and falls back
 * cleanly so gameplay rules remain 100% intact at all times.
 */
export function validateAIDecision(
  raw: unknown,
  expectedSpeaker: AIDecision['speaker'],
  allowedEvents: AllowedAIEvent[],
  snapshot: GameSnapshot,
  fallback: AIDecision,
): AIDecision {
  if (!raw || typeof raw !== 'object') return fallback;

  const candidate = raw as Partial<AIDecision>;
  const rawLine = typeof candidate.line === 'string' ? candidate.line.trim() : '';

  if (!rawLine || rawLine.length > MAX_LINE_LENGTH) {
    return fallback;
  }

  for (const pat of LEAK_PATTERNS) {
    if (pat.test(rawLine)) {
      return fallback;
    }
  }

  const rawEvent = (candidate.suggestedEvent ?? 'none') as AllowedAIEvent;
  let safeEvent: AllowedAIEvent = allowedEvents.includes(rawEvent) ? rawEvent : 'none';

  // Enforce strict domain invariants regardless of what AI suggests
  if (safeEvent === 'relocate_actual' && snapshot.actualHeldOrUnlocked) {
    safeEvent = 'relocate_decoy';
  }
  if ((safeEvent === 'assign_tap' || safeEvent === 'assign_stove') && snapshot.level < 2) {
    safeEvent = 'none';
  }
  if ((safeEvent === 'assign_tap' || safeEvent === 'assign_stove') && snapshot.activeTaskId !== null) {
    safeEvent = 'none';
  }

  return {
    speaker: expectedSpeaker,
    line: rawLine,
    suggestedEvent: safeEvent,
    source: 'ai',
  };
}

/**
 * Returns the exact set of events legally permitted for the current snapshot.
 */
export function getLegalBrotherEvents(snapshot: GameSnapshot): AllowedAIEvent[] {
  const events: AllowedAIEvent[] = ['none', 'taunt', 'relocate_decoy'];
  if (!snapshot.actualHeldOrUnlocked && !snapshot.actualIsHidden) {
    events.push('relocate_actual');
  }
  return events;
}

export function getLegalDirectorEvents(snapshot: GameSnapshot): AllowedAIEvent[] {
  if (snapshot.level < 2 || snapshot.activeTaskId !== null) {
    return ['none'];
  }
  return ['none', 'assign_tap', 'assign_stove'];
}
