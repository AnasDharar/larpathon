import type { BedroomZone } from '../hidingSlots';
import type { LevelNumber } from '../../../store/gameStore';
import type { EquippableSpectacleId } from '../spectacles';

export type AISpeaker = 'MOM' | 'BROTHER';

export type AllowedAIEvent =
  | 'none'
  | 'taunt'
  | 'relocate_decoy'
  | 'relocate_actual'
  | 'assign_tap'
  | 'assign_stove';

export type BrotherTrigger = 'nearby' | 'mischief' | 'decoy_mistake';

export type DirectorTrigger = 'task_tap' | 'task_stove' | 'low_time' | 'throw_prop';

/**
 * Sanitized read-only game state snapshot passed to the AI Family Behaviour Engine.
 * Deliberately excludes exact coordinates and exact container slot IDs so AI
 * cannot accidentally reveal the exact solution or invent unreachable locations.
 */
export interface GameSnapshot {
  level: LevelNumber;
  elapsedTime: number;
  patience: number;
  throwsCount: number;
  inspectedCount: number;
  searchedZones: BedroomZone[];
  /** General room zone of actual spectacles (never exact slot or coordinates) */
  actualRoom: 'bedroom' | 'hallway' | 'bathroom' | 'kitchen' | 'living' | 'yard';
  /** Whether actual spectacles are tucked inside a drawer/wardrobe/cabinet/under pillow */
  actualIsHidden: boolean;
  equippedSpectacles: EquippableSpectacleId;
  hasOldSpectacles: boolean;
  actualHeldOrUnlocked: boolean;
  activeTaskId: 'turn_off_tap' | 'turn_off_stove' | null;
  recentEvents: string[];
}

export interface AIDecision {
  speaker: AISpeaker;
  line: string;
  suggestedEvent: AllowedAIEvent;
  source: 'ai' | 'local';
}

export interface AIRequestPayload {
  role: 'mom_hint' | 'brother_reaction' | 'scenario_director';
  trigger: string;
  snapshot: GameSnapshot;
  allowedEvents: AllowedAIEvent[];
}
