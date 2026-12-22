import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import { ITEM_MAP } from '../game/itemCatalog';
import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useFurnitureStore } from '../../store/furnitureStore';
import { useSurvivalStore } from '../../store/survivalStore';
import { useTaskStore } from '../../store/taskStore';
import { useAIStore } from '../../store/aiStore';
import { familyAIEngine } from '../game/ai/familyAIEngine';
import { soundEngine } from '../game/soundEngine';
import { ItemMesh } from '../environment/Interactables/ItemMeshes';
import {
  getAllInteractables,
  getInteractable,
  inspectInputState,
} from './interactionRegistry';
import { getAllFixtures, getFixture } from './fixtureRegistry';
import { brotherBonkSignal } from '../npc/BrotherNPC';
import { isPlayerNearMother } from '../npc/MotherNPC';
import { spawnImpactBurst } from '../game/ImpactParticles';
import { useProgressionStore } from '../../store/progressionStore';
import { triggerHandAction, triggerHitStop, triggerRecoil, triggerShake } from './cameraFeedback';
import { playerRuntimeState } from './playerState';

const INTERACT_RANGE = 1.55; // Arm's-reach pickup for items
const FIXTURE_RANGE = 1.95; // Comfortable reach for swinging doors/drawers/lids
const RELEASE_DISTANCE = 0.56;
const CARRY_OFFSET = new THREE.Vector3(0.28, -0.2, -0.56);
const INSPECT_OFFSET = new THREE.Vector3(0, -0.02, -0.34);

/**
 * Unified first-person interaction system:
 * - Targets both visible dynamic items (arm's-reach) AND interactive furniture fixtures
 *   (wardrobe doors, nightstand/desk drawers, bed pillows, storage bench lid).
 * - Held items are completely detached from Rapier physics and rendered in camera space.
 */
export function InteractionSystem() {
  const { camera, gl } = useThree();
  const { world, rapier } = useRapier();

  const heldItemId = useInteractionStore((s) => s.heldItemId);
  const heldDef = heldItemId ? ITEM_MAP[heldItemId] : null;
  const heldMeshRef = useRef<THREE.Group>(null);

  const raycasterRef = useRef(new THREE.Raycaster());
  const centerNdcRef = useRef(new THREE.Vector2(0, 0));
  const forwardRef = useRef(new THREE.Vector3());
  const toItemRef = useRef(new THREE.Vector3());
  const itemWorldPosRef = useRef(new THREE.Vector3());
  const localPosRef = useRef(new THREE.Vector3().copy(CARRY_OFFSET));
  const localInspectQuatRef = useRef(new THREE.Quaternion());
  const carryQuatRef = useRef(
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0.18, -0.35, 0)),
  );
  const localDisplayQuatRef = useRef(new THREE.Quaternion());
  const deltaQuatRef = useRef(new THREE.Quaternion());
  const worldPosOutRef = useRef(new THREE.Vector3());
  const xAxisRef = useRef(new THREE.Vector3(1, 0, 0));
  const yAxisRef = useRef(new THREE.Vector3(0, 1, 0));

  const releaseHeld = (isThrow: boolean) => {
    const store = useInteractionStore.getState();
    const heldId = store.heldItemId;
    if (!heldId) return;

    const entry = getInteractable(heldId);
    const def = ITEM_MAP[heldId];
    store.setIsInspecting(false);
    store.setHeldItemId(null);

    if (!entry || !def) return;

    camera.getWorldDirection(forwardRef.current).normalize();

    const ray = new rapier.Ray(
      { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      { x: forwardRef.current.x, y: forwardRef.current.y, z: forwardRef.current.z },
    );
    const hit = world.castRay(
      ray,
      RELEASE_DISTANCE + 0.14,
      true,
      rapier.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      entry.collider,
      undefined,
      (col) => col !== playerRuntimeState.collider && col !== entry.collider,
    );
    const safeDist = hit ? Math.max(0.24, hit.timeOfImpact - 0.14) : RELEASE_DISTANCE;

    const releaseX = camera.position.x + forwardRef.current.x * safeDist;
    const releaseY = camera.position.y + forwardRef.current.y * safeDist - 0.04;
    const releaseZ = camera.position.z + forwardRef.current.z * safeDist;

    const releaseQuat = deltaQuatRef.current
      .copy(camera.quaternion)
      .multiply(localDisplayQuatRef.current);

    entry.body.setTranslation({ x: releaseX, y: releaseY, z: releaseZ }, true);
    entry.body.setRotation(
      { x: releaseQuat.x, y: releaseQuat.y, z: releaseQuat.z, w: releaseQuat.w },
      true,
    );
    entry.collider.setEnabled(true);
    entry.body.setEnabled(true);

    if (isThrow) {
      soundEngine.playThrow();
      triggerHandAction('throw');
      triggerRecoil(0.032, (Math.random() > 0.5 ? 1 : -1) * 0.015);
      const survival = useSurvivalStore.getState();
      survival.recordThrow();
      const caughtByMom = isPlayerNearMother(5.6);
      const penalty = (def.category === 'prop' ? -7 : def.category === 'decoy' ? -4 : -2) + (caughtByMom ? -6 : 0);
      survival.adjustPatience(penalty);
      useAIStore.getState().recordEvent(`threw_${def.category}`);
      if (caughtByMom && survival.outcome === 'active') {
        survival.showCallout('MOM', 'HEY! I literally JUST saw you throw that!!');
      } else if (def.category === 'prop' && survival.outcome === 'active') {
        void familyAIEngine.requestScenarioDirectorLine('throw_prop').then((d) => {
          if (useSurvivalStore.getState().outcome === 'active') {
            useSurvivalStore.getState().showCallout('MOM', d.line);
          }
        });
      } else if (def.category === 'decoy' && survival.outcome === 'active') {
        void familyAIEngine.requestBrotherReaction('decoy_mistake').then((d) => {
          if (useSurvivalStore.getState().outcome === 'active') {
            useSurvivalStore.getState().showCallout('BROTHER', d.line);
          }
        });
      }

      const speed = 7.8 * def.throwMultiplier;
      entry.body.setLinvel(
        {
          x: forwardRef.current.x * speed,
          y: forwardRef.current.y * speed + 1.85,
          z: forwardRef.current.z * speed,
        },
        true,
      );
      entry.body.setAngvel(
        {
          x: (Math.random() - 0.5) * 9,
          y: (Math.random() - 0.5) * 9,
          z: (Math.random() - 0.5) * 9,
        },
        true,
      );
    } else {
      soundEngine.playDrop();
      entry.body.setLinvel(
        {
          x: forwardRef.current.x * 1.15,
          y: Math.max(-0.4, forwardRef.current.y * 0.8),
          z: forwardRef.current.z * 1.15,
        },
        true,
      );
      entry.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }

    entry.body.wakeUp();
  };

  const interactEmptyHanded = () => {
    const store = useInteractionStore.getState();
    const furniture = useFurnitureStore.getState();
    if (store.heldItemId) return;

    // 1. Prioritize pickupable item if directly targeted
    if (store.targetedItemId) {
      const entry = getInteractable(store.targetedItemId);
      if (!entry) return;

      entry.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      entry.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      entry.collider.setEnabled(false);
      entry.body.setEnabled(false);

      localPosRef.current.set(0.08, -0.32, -0.78);
      localDisplayQuatRef.current.copy(carryQuatRef.current);
      localInspectQuatRef.current.setFromEuler(new THREE.Euler(0.22, 0.28, 0));
      inspectInputState.deltaX = 0;
      inspectInputState.deltaY = 0;

      soundEngine.playPickup();
      triggerHandAction('grab');
      triggerRecoil(-0.012, 0);
      store.recordSearchedZone(entry.zone);
      store.setHeldItemId(entry.itemId);
      return;
    }

    // 2. Otherwise toggle targeted furniture fixture (door, drawer, pillow, bench lid, task!)
    if (furniture.targetedFixtureId) {
      const fxId = furniture.targetedFixtureId;
      const taskStore = useTaskStore.getState();

      // Bonking your mischievous brother! (Short stun, big consequences!)
      if (fxId === 'brother_npc') {
        soundEngine.playBrotherBonk();
        triggerHandAction('bonk');
        triggerHitStop(0.048);
        triggerShake(0.085, 0.28);
        triggerRecoil(0.048, -0.04);
        const fx = getFixture('brother_npc');
        if (fx) {
          fx.meshGroup.getWorldPosition(worldPosOutRef.current);
          spawnImpactBurst(worldPosOutRef.current.x, 1.45, worldPosOutRef.current.z, '#F2CF66', 11, 2.8);
        }
        brotherBonkSignal.pendingBonk = true;
        useProgressionStore.getState().recordBonk();
        const survival = useSurvivalStore.getState();
        const agg = survival.escalateBrother();
        const caughtByMom = isPlayerNearMother(6.2);
        survival.adjustPatience(caughtByMom ? -18 : -12);
        useAIStore.getState().recordEvent(`bonked_brother_lvl_${agg}`);

        if (survival.outcome === 'active') {
          if (caughtByMom) {
            survival.showCallout(
              'MOM',
              'STOP hitting your brother! I am standing RIGHT here!',
            );
          } else if (agg === 1) {
            survival.showCallout(
              'BROTHER',
              "OW! Okay, now it's PERSONAL. Good luck finding them now!",
            );
          } else if (agg === 2) {
            survival.showCallout(
              'MOM',
              'STOP hitting your brother! He’s grinning and heading for the kitchen!',
            );
          } else {
            survival.showCallout(
              'BROTHER',
              'FULL GREMLIN MODE! You asked for this, zero-eyes!!',
            );
          }
        }
        return;
      }

      // Urgent household task fixtures!
      if (fxId === 'bathroom_faucet' || fxId === 'stove_switch') {
        triggerHandAction('grab');
        if (taskStore.activeTask?.targetFixtureId === fxId) {
          taskStore.completeActiveTask();
          useProgressionStore.getState().recordTaskDone();
          useSurvivalStore.getState().adjustPatience(14);
          useSurvivalStore
            .getState()
            .showCallout(
              'MOM',
              fxId === 'bathroom_faucet'
                ? 'Thank you! Now please find those glasses!'
                : 'Good catch! Crisis averted—keep looking!',
            );
          soundEngine.playEquip(false);
        } else {
          soundEngine.playDrop();
        }
        return;
      }

      // Level 1 keeps the bedroom door latched so the search stays tight inside the bedroom
      if (fxId === 'bedroom_door' && useGameStore.getState().currentLevel === 1) {
        soundEngine.playDrop();
        useInteractionStore
          .getState()
          .setToastMessage('Door latched in Level 1. Try Level 2 for the Hallway & Bathroom!');
        return;
      }

      const fx = getFixture(fxId);
      const nowOpen = furniture.toggleFixture(fxId);
      triggerHandAction('grab');
      triggerRecoil(-0.008, 0);
      if (fxId === 'bedroom_door' && nowOpen) {
        useInteractionStore.getState().recordSearchedZone('hallway');
      } else if (fxId === 'bathroom_door' && nowOpen) {
        useInteractionStore.getState().recordSearchedZone('bathroom');
      }
      if (fx) {
        if (fx.soundKind === 'drawer') soundEngine.playDrawerSlide(nowOpen);
        else if (fx.soundKind === 'pillow') soundEngine.playPillowRustle();
        else soundEngine.playWoodCreak(nowOpen);
      }
    }
  };

  const toggleInspect = () => {
    const store = useInteractionStore.getState();
    if (!store.heldItemId) return;

    const next = !store.isInspecting;
    store.setIsInspecting(next);
    inspectInputState.deltaX = 0;
    inspectInputState.deltaY = 0;

    if (next) {
      soundEngine.playInspect();
      localInspectQuatRef.current.setFromEuler(new THREE.Euler(0.22, 0.28, 0));
      store.markItemInspected(store.heldItemId);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (useGameStore.getState().gamePhase !== 'playing') return;

      const store = useInteractionStore.getState();
      if (store.showFoundModal) return;

      switch (e.code) {
        case 'KeyE':
          if (!store.heldItemId) {
            interactEmptyHanded();
          } else if (!store.isInspecting) {
            releaseHeld(false);
          } else {
            store.setIsInspecting(false);
          }
          break;
        case 'KeyQ':
          if (store.heldItemId) {
            releaseHeld(false);
          }
          break;
        case 'KeyF':
          if (store.heldItemId) {
            toggleInspect();
          }
          break;
        default:
          break;
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (useGameStore.getState().gamePhase !== 'playing') return;
      if (document.pointerLockElement !== gl.domElement) return;

      const store = useInteractionStore.getState();
      if (store.showFoundModal) return;

      if (e.button === 0) {
        if (!store.heldItemId) {
          interactEmptyHanded();
        } else if (!store.isInspecting) {
          releaseHeld(true);
        }
      } else if (e.button === 2) {
        if (store.heldItemId) {
          toggleInspect();
        }
      }
    };

    const unsubPause = useGameStore.subscribe((state, prev) => {
      if (prev.gamePhase === 'playing' && state.gamePhase !== 'playing') {
        useInteractionStore.getState().setIsInspecting(false);
        useInteractionStore.getState().setTargetedItemId(null);
        useFurnitureStore.getState().setTargetedFixtureId(null);
        inspectInputState.deltaX = 0;
        inspectInputState.deltaY = 0;
      }
    });

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleMouseDown);

    return () => {
      unsubPause();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleMouseDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, gl, world, rapier]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const store = useInteractionStore.getState();
    const furniture = useFurnitureStore.getState();
    const isPlaying = useGameStore.getState().gamePhase === 'playing';
    const items = getAllInteractables();

    // 1. Out-of-bounds recovery guard for dynamic active items
    for (const entry of items) {
      if (entry.itemId === store.heldItemId) continue;
      if (!entry.body.isEnabled()) continue;
      const t = entry.body.translation();
      if (t.y < -0.8) {
        entry.body.setTranslation(
          {
            x: entry.spawnPosition[0],
            y: entry.spawnPosition[1] + 0.15,
            z: entry.spawnPosition[2],
          },
          true,
        );
        entry.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        entry.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      }
    }

    // 2. Held item rendered strictly in camera-local space
    if (store.heldItemId && heldMeshRef.current) {
      const targetOffset = store.isInspecting ? INSPECT_OFFSET : CARRY_OFFSET;
      const lerpAlpha = 1 - Math.exp(-16 * dt);
      localPosRef.current.lerp(targetOffset, lerpAlpha);

      if (store.isInspecting) {
        const dx = inspectInputState.deltaX;
        const dy = inspectInputState.deltaY;
        inspectInputState.deltaX = 0;
        inspectInputState.deltaY = 0;

        if (dx !== 0 || dy !== 0) {
          const rotSpeed = 0.0085;
          deltaQuatRef.current.setFromAxisAngle(yAxisRef.current, dx * rotSpeed);
          localInspectQuatRef.current.premultiply(deltaQuatRef.current);

          deltaQuatRef.current.setFromAxisAngle(xAxisRef.current, dy * rotSpeed);
          localInspectQuatRef.current.premultiply(deltaQuatRef.current);
          localInspectQuatRef.current.normalize();
        }

        localDisplayQuatRef.current.slerp(localInspectQuatRef.current, lerpAlpha);
      } else {
        localDisplayQuatRef.current.slerp(carryQuatRef.current, lerpAlpha);
      }

      worldPosOutRef.current
        .copy(localPosRef.current)
        .applyQuaternion(camera.quaternion)
        .add(camera.position);

      heldMeshRef.current.position.copy(worldPosOutRef.current);
      heldMeshRef.current.quaternion
        .copy(camera.quaternion)
        .multiply(localDisplayQuatRef.current);

      store.setTargetedItemId(null);
      furniture.setTargetedFixtureId(null);
      return;
    }

    // 3. Target detection for visible items AND interactive furniture fixtures
    if (!isPlaying || store.showFoundModal) {
      store.setTargetedItemId(null);
      furniture.setTargetedFixtureId(null);
      return;
    }

    const raycaster = raycasterRef.current;
    raycaster.near = 0.05;
    raycaster.far = FIXTURE_RANGE;
    raycaster.setFromCamera(centerNdcRef.current, camera);

    const visibleItems = items.filter((e) => e.visualGroup.visible);
    const fixtureList = getAllFixtures();

    // Check visible pickupable items within INTERACT_RANGE
    let candidateItemId: string | null = null;
    let candidateItemDist = Infinity;

    const itemHits = raycaster.intersectObjects(
      visibleItems.map((e) => e.visualGroup),
      true,
    );
    if (itemHits.length > 0 && itemHits[0].distance <= INTERACT_RANGE) {
      let obj: THREE.Object3D | null = itemHits[0].object;
      while (obj) {
        if (obj.userData?.interactableId) {
          candidateItemId = obj.userData.interactableId as string;
          candidateItemDist = itemHits[0].distance;
          break;
        }
        obj = obj.parent;
      }
    }

    // Forgiving cone assist for thin wire glasses within strict arm's reach
    if (!candidateItemId) {
      camera.getWorldDirection(forwardRef.current).normalize();
      let bestScore = 0.985;
      for (const entry of visibleItems) {
        entry.visualGroup.getWorldPosition(itemWorldPosRef.current);
        toItemRef.current.subVectors(itemWorldPosRef.current, camera.position);
        const dist = toItemRef.current.length();
        if (dist > INTERACT_RANGE || dist < 0.12) continue;
        toItemRef.current.divideScalar(dist);
        const dot = toItemRef.current.dot(forwardRef.current);
        if (dot > bestScore) {
          bestScore = dot;
          candidateItemId = entry.itemId;
          candidateItemDist = dist;
        }
      }
    }

    // Check interactive furniture fixtures (doors, drawers, pillows, bench lid)
    let candidateFixtureId: string | null = null;
    let candidateFixtureDist = Infinity;

    const fixtureHits = raycaster.intersectObjects(
      fixtureList.map((f) => f.meshGroup),
      true,
    );
    if (fixtureHits.length > 0 && fixtureHits[0].distance <= FIXTURE_RANGE) {
      let obj: THREE.Object3D | null = fixtureHits[0].object;
      while (obj) {
        if (obj.userData?.fixtureId) {
          candidateFixtureId = obj.userData.fixtureId as string;
          candidateFixtureDist = fixtureHits[0].distance;
          break;
        }
        obj = obj.parent;
      }
    }

    // Choose whichever target is closer (items slightly win inside drawer interiors!)
    if (candidateItemId && candidateItemDist <= candidateFixtureDist + 0.15) {
      store.setTargetedItemId(candidateItemId);
      furniture.setTargetedFixtureId(null);
    } else if (candidateFixtureId) {
      store.setTargetedItemId(null);
      furniture.setTargetedFixtureId(candidateFixtureId);
    } else {
      store.setTargetedItemId(null);
      furniture.setTargetedFixtureId(null);
    }
  });

  if (!heldDef) return null;

  return (
    <group ref={heldMeshRef} name="held_item_view">
      <ItemMesh modelId={heldDef.modelId} />
    </group>
  );
}
