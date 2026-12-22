import type * as THREE from 'three';

export type FixtureSoundKind = 'door' | 'drawer' | 'pillow' | 'lid';

export interface RegisteredFixture {
  fixtureId: string;
  meshGroup: THREE.Object3D;
  soundKind: FixtureSoundKind;
}

const fixtures = new Map<string, RegisteredFixture>();

export function registerFixture(entry: RegisteredFixture): void {
  fixtures.set(entry.fixtureId, entry);
}

export function unregisterFixture(fixtureId: string): void {
  fixtures.delete(fixtureId);
}

export function getFixture(fixtureId: string): RegisteredFixture | undefined {
  return fixtures.get(fixtureId);
}

export function getAllFixtures(): RegisteredFixture[] {
  return Array.from(fixtures.values());
}
