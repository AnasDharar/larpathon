import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useSurvivalStore } from '../../store/survivalStore';
import { useVisionStore } from '../../store/visionStore';
import { useFurnitureStore } from '../../store/furnitureStore';
import { useAIStore } from '../../store/aiStore';
import { playerRuntimeState } from '../player/playerState';
import { registerFixture, unregisterFixture } from '../player/fixtureRegistry';
import { BEDROOM_HIDING_SLOTS, isSlotRevealed, SLOT_MAP } from '../game/hidingSlots';
import { ITEM_MAP } from '../game/itemCatalog';
import { getInteractable } from '../player/interactionRegistry';
import { familyAIEngine } from '../game/ai/familyAIEngine';
import { soundEngine } from '../game/soundEngine';

// Wider patrol route spanning Hallway → Living Hall → Kitchen!
const PATROL_WAYPOINTS: THREE.Vector3[] = [
  new THREE.Vector3(1.65, 0, 5.15), // Hallway center
  new THREE.Vector3(0.45, 0, 5.15), // Outside bathroom doorway
  new THREE.Vector3(1.65, 0, 8.2), // Living/kitchen entry
  new THREE.Vector3(0.8, 0, 10.6), // Near kitchen dining table
  new THREE.Vector3(4.2, 0, 10.8), // Living hall around coffee table
  new THREE.Vector3(1.65, 0, 11.4), // Near front door
];

type BrotherMode = 'passive' | 'mischievous';

/**
 * Shared trigger so hitting/bonking the brother immediately plays his comedic
 * knockback/hop stun animation and pauses mischief briefly!
 */
export const brotherBonkSignal = {
  pendingBonk: false,
};

/**
 * Stylized low-poly mischievous younger brother NPC ("The Menace").
 * - Patrols Hallway, Living Hall, and Kitchen.
 * - Can be bonked (`E` / Left Click up close) for a funny momentary stun—
 *   AT A COST: Mom cuts Patience (-12) and Brother's aggression escalates
 *   (`Chill → Annoyed → Menace → Full Gremlin`), making him faster & more chaotic!
 */
export function BrotherNPC() {
  const currentLevel = useGameStore((s) => s.currentLevel);
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftBrowRef = useRef<THREE.Mesh>(null);
  const rightBrowRef = useRef<THREE.Mesh>(null);

  const wpIdxRef = useRef(0);
  const waitTimerRef = useRef(1.2);
  const modeRef = useRef<BrotherMode>('passive');
  const tauntCooldownRef = useRef(0);
  const mischiefCooldownRef = useRef(40);
  const stunTimerRef = useRef(0);
  const didRelocateActualRef = useRef(false);
  const posRef = useRef(new THREE.Vector3(1.65, 0, 5.15));
  const targetRef = useRef(new THREE.Vector3(1.65, 0, 5.15));

  const aggression = useSurvivalStore((s) => s.brotherAggression);

  const mats = useMemo(
    () => ({
      hoodie: new THREE.MeshStandardMaterial({ color: '#3F7D85', roughness: 0.85, flatShading: true }),
      hoodiePocket: new THREE.MeshStandardMaterial({ color: '#32666D', roughness: 0.88, flatShading: true }),
      pants: new THREE.MeshStandardMaterial({ color: '#3D4250', roughness: 0.9, flatShading: true }),
      skin: new THREE.MeshStandardMaterial({ color: '#E8B894', roughness: 0.72, flatShading: true }),
      skinAngry: new THREE.MeshStandardMaterial({ color: '#E5967B', roughness: 0.72, flatShading: true }),
      hair: new THREE.MeshStandardMaterial({ color: '#2F2118', roughness: 0.92, flatShading: true }),
      shoe: new THREE.MeshStandardMaterial({ color: '#C95F42', roughness: 0.78, flatShading: true }),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  // Register brother as an interactive target so players can bonk him!
  useEffect(() => {
    if (currentLevel < 2 || !groupRef.current) return;
    registerFixture({
      fixtureId: 'brother_npc',
      meshGroup: groupRef.current,
      soundKind: 'pillow',
    });
    return () => {
      unregisterFixture('brother_npc');
    };
  }, [currentLevel]);

  // Reset mischief state cleanly on reshuffle
  useEffect(() => {
    const unsub = useInteractionStore.subscribe((state, prev) => {
      if (state.shuffleVersion !== prev.shuffleVersion) {
        mischiefCooldownRef.current = 40;
        didRelocateActualRef.current = false;
        tauntCooldownRef.current = 0;
        stunTimerRef.current = 0;
        modeRef.current = 'passive';
        posRef.current.set(1.65, 0, 5.15);
      }
    });
    return unsub;
  }, []);

  useFrame(({ clock }, rawDelta) => {
    if (currentLevel < 2) return;
    const grp = groupRef.current;
    if (!grp) return;

    const dt = Math.min(rawDelta, 0.05);
    const gamePhase = useGameStore.getState().gamePhase;
    const survival = useSurvivalStore.getState();
    const isPlaying = gamePhase === 'playing' && survival.outcome === 'active';

    if (!isPlaying) {
      grp.position.copy(posRef.current);
      return;
    }

    // Consume pending bonk hit!
    if (brotherBonkSignal.pendingBonk) {
      brotherBonkSignal.pendingBonk = false;
      stunTimerRef.current = 4.5;
      mischiefCooldownRef.current = Math.max(mischiefCooldownRef.current, 10);
      modeRef.current = 'mischievous';
    }

    // Stunned dizzy hop/spin reaction right after getting bonked!
    if (stunTimerRef.current > 0) {
      stunTimerRef.current = Math.max(0, stunTimerRef.current - dt);
      const t = stunTimerRef.current;
      grp.position.set(
        posRef.current.x,
        t > 3.9 ? Math.sin(((4.5 - t) / 0.6) * Math.PI) * 0.28 : 0,
        posRef.current.z,
      );
      grp.rotation.y += dt * 10;
      grp.scale.set(1.08, 0.92, 1.08);
      return;
    }
    grp.scale.set(1, 1, 1);

    // Aggression scales speed & mischief frequency!
    const agg = survival.brotherAggression;
    const speedTable = [0.95, 1.38, 1.85, 2.38];
    const cooldownTable = [42, 28, 18, 12];
    const speed = speedTable[agg] ?? 0.95;

    tauntCooldownRef.current = Math.max(0, tauntCooldownRef.current - dt);
    mischiefCooldownRef.current -= dt;

    // Patrol movement
    const wp = PATROL_WAYPOINTS[wpIdxRef.current];
    targetRef.current.copy(wp);
    const dx = targetRef.current.x - posRef.current.x;
    const dz = targetRef.current.z - posRef.current.z;
    const dist = Math.hypot(dx, dz);

    let moving = false;
    if (dist < 0.2) {
      waitTimerRef.current -= dt;
      if (waitTimerRef.current <= 0) {
        wpIdxRef.current = (wpIdxRef.current + 1) % PATROL_WAYPOINTS.length;
        waitTimerRef.current = agg >= 2 ? 0.45 : modeRef.current === 'mischievous' ? 0.8 : 2.0;
      }
    } else {
      moving = true;
      posRef.current.x += (dx / dist) * speed * dt;
      posRef.current.z += (dz / dist) * speed * dt;
      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - grp.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      grp.rotation.y += diff * Math.min(1, dt * 6.5);
    }

    grp.position.set(
      posRef.current.x,
      moving ? Math.abs(Math.sin(clock.getElapsedTime() * (7 + agg * 2))) * 0.04 : 0,
      posRef.current.z,
    );

    if (leftLegRef.current && rightLegRef.current) {
      const swing = moving ? Math.sin(clock.getElapsedTime() * (7 + agg * 2)) * 0.45 : 0;
      leftLegRef.current.rotation.x = swing;
      rightLegRef.current.rotation.x = -swing;
    }

    // Angry slanted eyebrows once you hit him!
    if (leftBrowRef.current && rightBrowRef.current) {
      const tilt = agg > 0 ? 0.22 + agg * 0.14 : 0;
      leftBrowRef.current.rotation.z = -tilt;
      rightBrowRef.current.rotation.z = tilt;
    }

    // Nearby tease
    const pdx = playerRuntimeState.x - posRef.current.x;
    const pdz = playerRuntimeState.z - posRef.current.z;
    const playerDist = Math.hypot(pdx, pdz);
    if (playerDist < 2.25 && tauntCooldownRef.current <= 0) {
      tauntCooldownRef.current = agg >= 2 ? 9 : 14;
      soundEngine.playDecoyBonk();
      void familyAIEngine.requestBrotherReaction('nearby').then((decision) => {
        if (useSurvivalStore.getState().outcome === 'active') {
          useSurvivalStore.getState().showCallout('BROTHER', decision.line);
        }
      });
    }

    // Rule-bounded AI Mischief Event
    if (mischiefCooldownRef.current <= 0) {
      mischiefCooldownRef.current = cooldownTable[agg] ?? 42;
      modeRef.current = 'mischievous';

      void familyAIEngine.requestBrotherReaction('mischief').then((decision) => {
        if (useSurvivalStore.getState().outcome !== 'active') return;
        const interaction = useInteractionStore.getState();
        const vision = useVisionStore.getState();
        const openFixtures = useFurnitureStore.getState().openFixtures;

        const openAllowed = BEDROOM_HIDING_SLOTS.filter(
          (s) =>
            s.brotherAllowed &&
            (s.minLevel ?? 1) <= 2 &&
            !s.requiredFixtureId &&
            !s.requiredAnyFixtureIds &&
            (s.zone === 'bathroom' ||
              s.zone === 'hallway' ||
              s.zone === 'kitchen' ||
              s.zone === 'living' ||
              s.zone === 'yard'),
        );

        if (decision.suggestedEvent === 'relocate_actual' && openAllowed.length > 0) {
          const curPlaced = interaction.scenario.find((p) => p.itemId === 'actual_spectacles');
          const curSlot = curPlaced ? SLOT_MAP[curPlaced.slotId] : undefined;
          const canMoveActual =
            (!didRelocateActualRef.current || agg >= 2) &&
            interaction.heldItemId !== 'actual_spectacles' &&
            !vision.unlockedIds.includes('actual_spectacles') &&
            isSlotRevealed(curSlot, openFixtures);

          if (canMoveActual) {
            const entry = getInteractable('actual_spectacles');
            const def = ITEM_MAP.actual_spectacles;
            if (entry && def) {
              const targetSlot = openAllowed[Math.floor(Math.random() * openAllowed.length)];
              entry.body.setTranslation(
                {
                  x: targetSlot.surfacePosition[0],
                  y: targetSlot.surfacePosition[1] + def.restOffsetY + 0.04,
                  z: targetSlot.surfacePosition[2],
                },
                true,
              );
              entry.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
              entry.body.setEnabled(true);
              entry.collider.setEnabled(true);
              didRelocateActualRef.current = true;
              useAIStore.getState().recordEvent('brother_relocated_actual');
              soundEngine.playWoodCreak(true);
              useSurvivalStore.getState().showCallout('BROTHER', decision.line);
              return;
            }
          }
        }

        if (decision.suggestedEvent === 'relocate_decoy' && openAllowed.length > 0) {
          const decoyId = ['decoy_sunglasses', 'decoy_scissors', 'decoy_earbuds'].find(
            (id) => id !== interaction.heldItemId,
          );
          const curDecoy = decoyId
            ? interaction.scenario.find((p) => p.itemId === decoyId)
            : undefined;
          if (decoyId && curDecoy && isSlotRevealed(SLOT_MAP[curDecoy.slotId], openFixtures)) {
            const entry = getInteractable(decoyId);
            const def = ITEM_MAP[decoyId];
            if (entry && def) {
              const targetSlot = openAllowed[Math.floor(Math.random() * openAllowed.length)];
              entry.body.setTranslation(
                {
                  x: targetSlot.surfacePosition[0],
                  y: targetSlot.surfacePosition[1] + def.restOffsetY + 0.04,
                  z: targetSlot.surfacePosition[2],
                },
                true,
              );
              entry.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
              entry.body.setEnabled(true);
              entry.collider.setEnabled(true);
              useAIStore.getState().recordEvent('brother_moved_decoy');
              soundEngine.playWoodCreak(false);
              useSurvivalStore.getState().showCallout('BROTHER', decision.line);
            }
          }
        }
      });
    }
  });

  if (currentLevel < 2) return null;

  return (
    <group
      ref={groupRef}
      name="brother_npc"
      position={[1.65, 0, 5.15]}
      userData={{ fixtureId: 'brother_npc' }}
    >
      {/* Sneakers & legs */}
      <mesh ref={leftLegRef} position={[-0.1, 0.36, 0]} material={mats.pants} castShadow>
        <boxGeometry args={[0.14, 0.68, 0.16]} />
      </mesh>
      <mesh position={[-0.1, 0.05, 0.04]} material={mats.shoe}>
        <boxGeometry args={[0.15, 0.1, 0.24]} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.1, 0.36, 0]} material={mats.pants} castShadow>
        <boxGeometry args={[0.14, 0.68, 0.16]} />
      </mesh>
      <mesh position={[0.1, 0.05, 0.04]} material={mats.shoe}>
        <boxGeometry args={[0.15, 0.1, 0.24]} />
      </mesh>

      {/* Teal hoodie torso */}
      <mesh position={[0, 0.98, 0]} material={mats.hoodie} castShadow>
        <boxGeometry args={[0.42, 0.56, 0.28]} />
      </mesh>
      <mesh position={[0, 0.84, 0.145]} material={mats.hoodiePocket}>
        <boxGeometry args={[0.28, 0.14, 0.03]} />
      </mesh>

      {/* Arms */}
      <mesh position={[-0.27, 0.96, 0]} rotation={[0, 0, 0.1]} material={mats.hoodie} castShadow>
        <boxGeometry args={[0.12, 0.5, 0.14]} />
      </mesh>
      <mesh position={[0.27, 0.96, 0]} rotation={[0, 0, -0.1]} material={mats.hoodie} castShadow>
        <boxGeometry args={[0.12, 0.5, 0.14]} />
      </mesh>

      {/* Head (flushes slightly red when angry!) */}
      <mesh
        position={[0, 1.44, 0]}
        material={aggression >= 2 ? mats.skinAngry : mats.skin}
        castShadow
      >
        <boxGeometry args={[0.3, 0.32, 0.28]} />
      </mesh>
      {/* Messy low-poly hair */}
      <mesh position={[0, 1.62, -0.02]} material={mats.hair} castShadow>
        <boxGeometry args={[0.34, 0.14, 0.32]} />
      </mesh>
      <mesh position={[-0.08, 1.6, 0.14]} rotation={[0.2, 0, 0.2]} material={mats.hair}>
        <boxGeometry args={[0.14, 0.1, 0.1]} />
      </mesh>
      {/* Expressive eyebrows */}
      <mesh ref={leftBrowRef} position={[-0.07, 1.515, 0.148]} material={mats.hair}>
        <boxGeometry args={[0.07, 0.018, 0.015]} />
      </mesh>
      <mesh ref={rightBrowRef} position={[0.07, 1.515, 0.148]} material={mats.hair}>
        <boxGeometry args={[0.07, 0.018, 0.015]} />
      </mesh>
      {/* Eyes & grin */}
      {[-0.07, 0.07].map((ex, i) => (
        <mesh key={i} position={[ex, 1.46, 0.145]} material={mats.hair}>
          <boxGeometry args={[0.04, 0.045, 0.02]} />
        </mesh>
      ))}
      <mesh position={[0, 1.36, 0.146]} rotation={[0, 0, 0.08]} material={mats.hair}>
        <boxGeometry args={[0.11, 0.022, 0.015]} />
      </mesh>
    </group>
  );
}
