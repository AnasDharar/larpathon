import type * as THREE from 'three';
import type { RapierCollider, RapierRigidBody } from '@react-three/rapier';
import type { BedroomZone } from '../game/hidingSlots';

export interface RegisteredInteractable {
  itemId: string;
  body: RapierRigidBody;
  collider: RapierCollider;
  visualGroup: THREE.Group;
  zone: BedroomZone;
  spawnPosition: [number, number, number];
  spawnRotation: [number, number, number];
}

/**
 * Lightweight frame-loop registry of live dynamic interactables.
 * Lets InteractionSystem raycast and manipulate physics bodies at 60+ fps
 * with zero React re-renders.
 */
const interactables = new Map<string, RegisteredInteractable>();
const interactableColliderHandles = new Set<number>();

export function registerInteractable(entry: RegisteredInteractable): void {
  const prev = interactables.get(entry.itemId);
  if (prev) {
    interactableColliderHandles.delete(prev.collider.handle);
  }
  interactables.set(entry.itemId, entry);
  interactableColliderHandles.add(entry.collider.handle);
}

export function unregisterInteractable(itemId: string): void {
  const prev = interactables.get(itemId);
  if (prev) {
    interactableColliderHandles.delete(prev.collider.handle);
  }
  interactables.delete(itemId);
}

export function isInteractableColliderHandle(handle: number): boolean {
  return interactableColliderHandles.has(handle);
}

export function getInteractable(itemId: string): RegisteredInteractable | undefined {
  return interactables.get(itemId);
}

export function getAllInteractables(): RegisteredInteractable[] {
  return Array.from(interactables.values());
}

/**
 * Mutable inspect-rotation delta driven by CameraController when isInspecting=true
 * and consumed by InteractionSystem in the frame loop.
 */
export const inspectInputState = {
  deltaX: 0,
  deltaY: 0,
};
