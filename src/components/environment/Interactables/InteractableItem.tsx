import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  CuboidCollider,
  RigidBody,
  type RapierCollider,
  type RapierRigidBody,
} from '@react-three/rapier';
import type { ItemDefinition } from '../../game/itemCatalog';
import { isSlotRevealed, SLOT_MAP, type BedroomZone } from '../../game/hidingSlots';
import { useFurnitureStore } from '../../../store/furnitureStore';
import { useInteractionStore } from '../../../store/interactionStore';
import { useVisionStore } from '../../../store/visionStore';
import {
  registerInteractable,
  unregisterInteractable,
} from '../../player/interactionRegistry';
import { ItemMesh } from './ItemMeshes';

interface InteractableItemProps {
  definition: ItemDefinition;
  slotId: string;
  zone: BedroomZone;
  position: [number, number, number];
  rotation: [number, number, number];
}

/**
 * Dynamic physics-enabled interactable object wrapper.
 * Supports hidden container slots (drawers, wardrobe, bench, under pillows):
 * - While un-revealed inside a closed container, stays hidden & physics-disabled.
 * - Once revealed (until picked up), stays safely resting at the slot so drawer walls never eject it.
 * - Once picked up and dropped/thrown, becomes a full dynamic Rapier body!
 */
export function InteractableItem({
  definition,
  slotId,
  zone,
  position,
  rotation,
}: InteractableItemProps) {
  const bodyRef = useRef<RapierRigidBody>(null);
  const colliderRef = useRef<RapierCollider>(null);
  const visualGroupRef = useRef<THREE.Group>(null);
  const hasBeenPickedUpRef = useRef(false);

  const slot = SLOT_MAP[slotId];
  const isContainerSlot = Boolean(slot?.requiredFixtureId || slot?.requiredAnyFixtureIds);
  const isRevealed = useFurnitureStore((s) => isSlotRevealed(slot, s.openFixtures));
  const isTargeted = useInteractionStore((s) => s.targetedItemId === definition.id);
  const isHeld = useInteractionStore((s) => s.heldItemId === definition.id);
  const isStowedOrWorn = useVisionStore((s) =>
    definition.id === 'old_spectacles' || definition.id === 'actual_spectacles'
      ? s.equippedId === definition.id || s.unlockedIds.includes(definition.id)
      : false,
  );

  if (isHeld) {
    hasBeenPickedUpRef.current = true;
  }

  useEffect(() => {
    const body = bodyRef.current;
    const collider = colliderRef.current;
    const visualGroup = visualGroupRef.current;
    if (!body || !collider || !visualGroup) return;

    registerInteractable({
      itemId: definition.id,
      body,
      collider,
      visualGroup,
      zone,
      spawnPosition: position,
      spawnRotation: rotation,
    });

    // Keep container-slot items safely frozen in place until picked up
    if (isContainerSlot && !hasBeenPickedUpRef.current) {
      collider.setEnabled(false);
      body.setEnabled(false);
    }

    return () => {
      unregisterInteractable(definition.id);
    };
  }, [definition.id, zone, position, rotation, isContainerSlot]);

  const showMesh = !isHeld && !isStowedOrWorn && (isRevealed || hasBeenPickedUpRef.current);
  const [hx, hy, hz] = definition.colliderHalfExtents;

  return (
    <RigidBody
      ref={bodyRef}
      name={`item_${definition.id}`}
      type="dynamic"
      position={position}
      rotation={rotation}
      colliders={false}
      mass={definition.mass}
      linearDamping={0.65}
      angularDamping={1.2}
      restitution={0.28}
      friction={0.85}
    >
      <CuboidCollider ref={colliderRef} args={[hx, hy, hz]} />

      <group
        ref={visualGroupRef}
        visible={showMesh}
        userData={{ interactableId: definition.id }}
      >
        <ItemMesh modelId={definition.modelId} />

        {/* Subtle warm focus halo only when targeted (never spoils item identity) */}
        {isTargeted && showMesh && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -hy + 0.004, 0]}>
            <ringGeometry args={[Math.max(hx, hz) * 1.15, Math.max(hx, hz) * 1.42, 20]} />
            <meshBasicMaterial color="#FFE19C" transparent opacity={0.78} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>
    </RigidBody>
  );
}
