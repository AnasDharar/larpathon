import { ITEM_CATALOG } from './itemCatalog';
import type { LevelNumber } from '../../store/gameStore';

export type BedroomZone =
  | 'bed'
  | 'nightstand'
  | 'desk'
  | 'chair'
  | 'wardrobe'
  | 'bookshelf'
  | 'bench'
  | 'rug'
  | 'hallway'
  | 'bathroom'
  | 'kitchen'
  | 'living'
  | 'yard';

export interface HidingSlot {
  id: string;
  label: string;
  zone: BedroomZone;
  /** Exact surface contact coordinate [x, surfaceY, z] */
  surfacePosition: [number, number, number];
  rotationY: number;
  tags: ('obvious' | 'sneaky' | 'high' | 'low' | 'flat' | 'hidden')[];
  /** Level availability */
  minLevel?: LevelNumber;
  /** Whether the brother AI (Phase 5+) is allowed to place/relocate items here */
  brotherAllowed: boolean;
  /** If set, item stays tucked away until this fixture is open/moved */
  requiredFixtureId?: string;
  /** If set, item becomes accessible once ANY listed fixture is open */
  requiredAnyFixtureIds?: string[];
}

export function isSlotRevealed(
  slot: HidingSlot | undefined,
  openFixtures: Record<string, boolean>,
): boolean {
  if (!slot) return true;
  if (slot.requiredFixtureId && !openFixtures[slot.requiredFixtureId]) {
    return false;
  }
  if (slot.requiredAnyFixtureIds && slot.requiredAnyFixtureIds.length > 0) {
    return slot.requiredAnyFixtureIds.some((id) => Boolean(openFixtures[id]));
  }
  return true;
}

export const BEDROOM_HIDING_SLOTS: HidingSlot[] = [
  // --- Bedroom open spots ---
  {
    id: 'nightstand_lamp_edge',
    label: 'North bedside table',
    zone: 'nightstand',
    surfacePosition: [-3.54, 0.612, -2.79],
    rotationY: 0.35,
    tags: ['obvious', 'flat'],
    brotherAllowed: true,
  },
  {
    id: 'nightstand_clock_edge',
    label: 'South bedside table',
    zone: 'nightstand',
    surfacePosition: [-3.56, 0.612, -0.45],
    rotationY: -0.42,
    tags: ['obvious', 'flat'],
    brotherAllowed: true,
  },
  {
    id: 'bed_center_duvet',
    label: 'On top of the bed',
    zone: 'bed',
    surfacePosition: [-2.38, 0.66, -1.96],
    rotationY: 0.68,
    tags: ['obvious', 'flat'],
    brotherAllowed: true,
  },
  {
    id: 'bed_foot_corner',
    label: 'Foot of the bed',
    zone: 'bed',
    surfacePosition: [-2.05, 0.66, -1.16],
    rotationY: -0.52,
    tags: ['sneaky', 'flat'],
    brotherAllowed: true,
  },
  {
    id: 'desk_front_left',
    label: 'Study desk near notebook',
    zone: 'desk',
    surfacePosition: [-3.38, 0.79, 1.98],
    rotationY: 1.15,
    tags: ['obvious', 'flat'],
    brotherAllowed: true,
  },
  {
    id: 'desk_front_center',
    label: 'Study desk center',
    zone: 'desk',
    surfacePosition: [-3.31, 0.79, 1.46],
    rotationY: 0.25,
    tags: ['obvious', 'flat'],
    brotherAllowed: true,
  },
  {
    id: 'desk_front_right',
    label: 'Study desk north corner',
    zone: 'desk',
    surfacePosition: [-3.4, 0.79, 0.96],
    rotationY: -0.35,
    tags: ['flat'],
    brotherAllowed: true,
  },
  {
    id: 'chair_seat',
    label: 'On the desk chair',
    zone: 'chair',
    surfacePosition: [-2.42, 0.512, 1.5],
    rotationY: 0.95,
    tags: ['sneaky', 'low', 'flat'],
    brotherAllowed: true,
  },
  {
    id: 'shelf_2_right',
    label: 'Lower bookshelf',
    zone: 'bookshelf',
    surfacePosition: [3.68, 0.643, 1.48],
    rotationY: -1.45,
    tags: ['sneaky', 'low'],
    brotherAllowed: true,
  },
  {
    id: 'shelf_3_left',
    label: 'Middle bookshelf',
    zone: 'bookshelf',
    surfacePosition: [3.68, 1.103, 1.46],
    rotationY: -1.68,
    tags: ['sneaky', 'flat'],
    brotherAllowed: true,
  },
  {
    id: 'shelf_4_center',
    label: 'Upper bookshelf',
    zone: 'bookshelf',
    surfacePosition: [3.68, 1.563, 1.48],
    rotationY: -1.9,
    tags: ['high', 'sneaky'],
    brotherAllowed: true,
  },
  {
    id: 'shelf_4_side',
    label: 'Upper bookshelf edge',
    zone: 'bookshelf',
    surfacePosition: [3.68, 1.563, 1.72],
    rotationY: -1.3,
    tags: ['high', 'sneaky'],
    brotherAllowed: true,
  },
  {
    id: 'rug_center_west',
    label: 'On the area rug',
    zone: 'rug',
    surfacePosition: [-0.25, 0.015, -0.68],
    rotationY: 0.72,
    tags: ['low', 'sneaky'],
    brotherAllowed: true,
  },
  {
    id: 'rug_south_center',
    label: 'South edge of the rug',
    zone: 'rug',
    surfacePosition: [0.95, 0.015, 0.62],
    rotationY: -0.45,
    tags: ['low'],
    brotherAllowed: false,
  },

  // --- Bedroom hidden container spots ---
  {
    id: 'under_pillow_north',
    label: 'Under the north pillow',
    zone: 'bed',
    surfacePosition: [-3.64, 0.66, -2.05],
    rotationY: 0.42,
    tags: ['sneaky', 'hidden', 'flat'],
    brotherAllowed: true,
    requiredFixtureId: 'pillow_north',
  },
  {
    id: 'under_pillow_south',
    label: 'Under the south pillow',
    zone: 'bed',
    surfacePosition: [-3.64, 0.66, -1.25],
    rotationY: -0.35,
    tags: ['sneaky', 'hidden', 'flat'],
    brotherAllowed: true,
    requiredFixtureId: 'pillow_south',
  },
  {
    id: 'nightstand_lamp_drawer',
    label: 'North nightstand drawer',
    zone: 'nightstand',
    surfacePosition: [-3.32, 0.343, -2.96],
    rotationY: 0.28,
    tags: ['sneaky', 'hidden', 'flat'],
    brotherAllowed: true,
    requiredFixtureId: 'nightstand_lamp_drawer',
  },
  {
    id: 'nightstand_clock_drawer',
    label: 'South nightstand drawer',
    zone: 'nightstand',
    surfacePosition: [-3.32, 0.343, -0.34],
    rotationY: -0.5,
    tags: ['sneaky', 'hidden', 'flat'],
    brotherAllowed: true,
    requiredFixtureId: 'nightstand_clock_drawer',
  },
  {
    id: 'desk_top_drawer',
    label: 'Top study desk drawer',
    zone: 'desk',
    surfacePosition: [-3.22, 0.462, 1.02],
    rotationY: 0.9,
    tags: ['sneaky', 'hidden', 'flat'],
    brotherAllowed: true,
    requiredFixtureId: 'desk_drawer_top',
  },
  {
    id: 'wardrobe_shelf_inside',
    label: 'Inside the wardrobe',
    zone: 'wardrobe',
    surfacePosition: [3.5, 0.742, -1.72],
    rotationY: -1.45,
    tags: ['sneaky', 'hidden', 'flat'],
    brotherAllowed: true,
    requiredAnyFixtureIds: ['wardrobe_door_left', 'wardrobe_door_right'],
  },
  {
    id: 'bench_inside',
    label: 'Inside the storage bench',
    zone: 'bench',
    surfacePosition: [-0.72, 0.17, 3.12],
    rotationY: 2.6,
    tags: ['sneaky', 'hidden', 'low'],
    brotherAllowed: true,
    requiredFixtureId: 'bench_lid',
  },

  // --- Level 2: Hallway & Bathroom spots ---
  {
    id: 'hallway_console_top',
    label: 'Hallway console table',
    zone: 'hallway',
    surfacePosition: [3.14, 0.82, 4.98],
    rotationY: -1.2,
    tags: ['obvious', 'flat'],
    minLevel: 2,
    brotherAllowed: true,
  },
  {
    id: 'bathroom_sink_ledge',
    label: 'Bathroom sink counter',
    zone: 'bathroom',
    surfacePosition: [-1.18, 0.86, 4.18],
    rotationY: 0.35,
    tags: ['obvious', 'flat'],
    minLevel: 2,
    brotherAllowed: true,
  },
  {
    id: 'bathroom_shower_shelf',
    label: 'Bathroom shower shelf',
    zone: 'bathroom',
    surfacePosition: [-3.04, 1.26, 3.94],
    rotationY: 0.25,
    tags: ['sneaky', 'flat'],
    minLevel: 2,
    brotherAllowed: true,
  },
  {
    id: 'bathroom_mirror_cabinet',
    label: 'Inside bathroom mirror cabinet',
    zone: 'bathroom',
    surfacePosition: [-1.55, 1.44, 3.9],
    rotationY: 0.15,
    tags: ['sneaky', 'hidden', 'flat'],
    minLevel: 2,
    brotherAllowed: true,
    requiredFixtureId: 'bathroom_mirror_door',
  },
  {
    id: 'bathroom_toilet_tank',
    label: 'Behind the toilet tank',
    zone: 'bathroom',
    surfacePosition: [-3.34, 0.84, 6.22],
    rotationY: 1.45,
    tags: ['sneaky', 'flat'],
    minLevel: 2,
    brotherAllowed: true,
  },

  // --- Level 2 Expanded House: Kitchen, Living Hall & Outside Yard ---
  {
    id: 'kitchen_counter_top',
    label: 'Kitchen countertop',
    zone: 'kitchen',
    surfacePosition: [-2.72, 0.9, 10.65],
    rotationY: 0.4,
    tags: ['obvious', 'flat'],
    minLevel: 2,
    brotherAllowed: true,
  },
  {
    id: 'kitchen_dining_table',
    label: 'Kitchen dining table',
    zone: 'kitchen',
    surfacePosition: [-0.62, 0.78, 10.55],
    rotationY: -0.6,
    tags: ['obvious', 'flat'],
    minLevel: 2,
    brotherAllowed: true,
  },
  {
    id: 'living_sofa_seat',
    label: 'Living room sofa',
    zone: 'living',
    surfacePosition: [2.88, 0.46, 9.2],
    rotationY: 1.25,
    tags: ['sneaky', 'flat'],
    minLevel: 2,
    brotherAllowed: true,
  },
  {
    id: 'living_coffee_table',
    label: 'Living room coffee table',
    zone: 'living',
    surfacePosition: [3.95, 0.44, 9.45],
    rotationY: 0.3,
    tags: ['obvious', 'flat'],
    minLevel: 2,
    brotherAllowed: true,
  },
  {
    id: 'yard_bench',
    label: 'Outside garden bench',
    zone: 'yard',
    surfacePosition: [-1.4, 0.26, 14.52],
    rotationY: 0.55,
    tags: ['sneaky', 'low', 'flat'],
    minLevel: 2,
    brotherAllowed: true,
  },
  {
    id: 'yard_patio_table',
    label: 'Outside patio table',
    zone: 'yard',
    surfacePosition: [3.95, 0.72, 14.6],
    rotationY: -0.9,
    tags: ['obvious', 'flat'],
    minLevel: 2,
    brotherAllowed: true,
  },
];

export const SLOT_MAP: Record<string, HidingSlot> = Object.fromEntries(
  BEDROOM_HIDING_SLOTS.map((slot) => [slot.id, slot]),
);

export interface PlacedScenarioItem {
  itemId: string;
  slotId: string;
  zone: BedroomZone;
  position: [number, number, number];
  rotation: [number, number, number];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateBedroomScenario(level: LevelNumber = 2): PlacedScenarioItem[] {
  const usedSlotIds = new Set<string>();
  const placed: PlacedScenarioItem[] = [];

  const eligibleSlots = BEDROOM_HIDING_SLOTS.filter(
    (s) => (s.minLevel ?? 1) <= level,
  );

  // Place fixed open signature props first
  for (const item of ITEM_CATALOG) {
    if (item.canHideInSlot || !item.defaultSlotId) continue;
    const slot = SLOT_MAP[item.defaultSlotId];
    if (!slot) continue;
    usedSlotIds.add(slot.id);
    placed.push({
      itemId: item.id,
      slotId: slot.id,
      zone: slot.zone,
      position: [
        slot.surfacePosition[0],
        slot.surfacePosition[1] + item.restOffsetY,
        slot.surfacePosition[2],
      ],
      rotation: [0, slot.rotationY, 0],
    });
  }

  const unused = eligibleSlots.filter((s) => !usedSlotIds.has(s.id));
  const hiddenPool = shuffle(unused.filter((s) => s.tags.includes('hidden')));
  const openPool = shuffle(unused.filter((s) => !s.tags.includes('hidden')));
  const bathroomPool = shuffle(
    unused.filter(
      (s) =>
        s.zone === 'bathroom' ||
        s.zone === 'hallway' ||
        s.zone === 'kitchen' ||
        s.zone === 'living' ||
        s.zone === 'yard',
    ),
  );

  const hidingItems = ITEM_CATALOG.filter((i) => i.canHideInSlot);
  const actualItem = hidingItems.find((i) => i.category === 'actual_spectacles');
  const oldItem = hidingItems.find((i) => i.category === 'old_spectacles');
  const decoys = shuffle(
    hidingItems.filter((i) => i.category !== 'actual_spectacles' && i.category !== 'old_spectacles'),
  );

  const assign = (item: (typeof ITEM_CATALOG)[number], slot: HidingSlot | undefined) => {
    if (!slot || usedSlotIds.has(slot.id)) return;
    usedSlotIds.add(slot.id);
    placed.push({
      itemId: item.id,
      slotId: slot.id,
      zone: slot.zone,
      position: [
        slot.surfacePosition[0],
        slot.surfacePosition[1] + item.restOffsetY,
        slot.surfacePosition[2],
      ],
      rotation: [0, slot.rotationY, 0],
    });
  };

  if (actualItem) {
    // Levels 2-4 hide actual spectacles across the full house / yard!
    if (level >= 2 && bathroomPool.length > 0) {
      assign(actualItem, bathroomPool.shift());
    } else {
      assign(actualItem, hiddenPool.shift() ?? openPool.shift());
    }
  }

  if (oldItem) {
    const slot = openPool.find((s) => !usedSlotIds.has(s.id)) ?? hiddenPool.shift();
    assign(oldItem, slot);
  }

  decoys.forEach((decoy, idx) => {
    const pool =
      idx === 0 && level >= 2
        ? bathroomPool.filter((s) => !usedSlotIds.has(s.id))
        : idx < 2
          ? hiddenPool.filter((s) => !usedSlotIds.has(s.id))
          : openPool.filter((s) => !usedSlotIds.has(s.id));
    const slot =
      pool[0] ??
      unused.find((s) => !usedSlotIds.has(s.id));
    assign(decoy, slot);
  });

  return placed;
}
