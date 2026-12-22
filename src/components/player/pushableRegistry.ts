import type { RapierRigidBody } from '@react-three/rapier';

export type BumpSoundKind = 'wood' | 'metal' | 'ceramic';

export interface PushableBody {
  id: string;
  body: RapierRigidBody;
  radius: number;
  tipOffsetY: number;
  strength: number;
  soundKind: BumpSoundKind;
  spawnPos: [number, number, number];
  spawnRot: [number, number, number];
  lastBumpAt: number;
}

const pushables = new Map<string, PushableBody>();

export function registerPushable(entry: Omit<PushableBody, 'lastBumpAt' | 'spawnPos' | 'spawnRot'>): void {
  const t = entry.body.translation();
  const r = entry.body.rotation();
  pushables.set(entry.id, {
    ...entry,
    spawnPos: [t.x, t.y, t.z],
    spawnRot: [r.x, r.y, r.z],
    lastBumpAt: 0,
  });
}

export function unregisterPushable(id: string): void {
  pushables.delete(id);
}

export function getAllPushables(): PushableBody[] {
  return Array.from(pushables.values());
}

export function isPushableBodyHandle(handle: number): boolean {
  for (const p of pushables.values()) {
    if (p.body.handle === handle) return true;
  }
  return false;
}

/**
 * Restores all knocked/slid dynamic furniture neatly back upright on reshuffle/restart.
 */
export function resetAllPushables(): void {
  for (const p of pushables.values()) {
    p.body.setTranslation(
      { x: p.spawnPos[0], y: p.spawnPos[1], z: p.spawnPos[2] },
      true,
    );
    p.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    p.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    p.lastBumpAt = 0;
  }
}
