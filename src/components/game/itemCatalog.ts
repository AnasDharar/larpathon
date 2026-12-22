export type ItemCategory = 'actual_spectacles' | 'old_spectacles' | 'decoy' | 'prop';

export type ItemModelId =
  | 'actual_spectacles'
  | 'old_spectacles'
  | 'decoy_sunglasses'
  | 'decoy_scissors'
  | 'decoy_earbuds'
  | 'decoy_hairband'
  | 'prop_duck'
  | 'prop_rubiks_cube'
  | 'prop_paperback'
  | 'prop_mug';

export interface ItemDefinition {
  id: string;
  modelId: ItemModelId;
  category: ItemCategory;
  /** Shown before inspection when looking at the item */
  fuzzyLabel: string;
  /** Revealed once the player inspects the item */
  displayName: string;
  /** Short comedic/contextual inspection note */
  inspectNote: string;
  /** Approximate collision half-extents [hx, hy, hz] for its dynamic CuboidCollider */
  colliderHalfExtents: [number, number, number];
  /** Vertical spawn offset so resting bottom sits cleanly on the surface */
  restOffsetY: number;
  /** Physical mass feel (kg) */
  mass: number;
  /** Throw speed multiplier */
  throwMultiplier: number;
  /** If true, eligible for random hiding-slot placement */
  canHideInSlot: boolean;
  /** Optional preferred slot id when not randomized */
  defaultSlotId?: string;
}

export const ITEM_CATALOG: ItemDefinition[] = [
  {
    id: 'actual_spectacles',
    modelId: 'actual_spectacles',
    category: 'actual_spectacles',
    fuzzyLabel: 'Looks like glasses?',
    displayName: 'Your Actual Spectacles',
    inspectNote: 'Espresso frames, spotless lenses, zero scratches. Finally—sweet, glorious clarity!',
    colliderHalfExtents: [0.095, 0.032, 0.075],
    restOffsetY: 0.034,
    mass: 0.12,
    throwMultiplier: 0.85,
    canHideInSlot: true,
  },
  {
    id: 'old_spectacles',
    modelId: 'old_spectacles',
    category: 'old_spectacles',
    fuzzyLabel: 'Thin shiny thing?',
    displayName: 'Old Backup Spectacles',
    inspectNote: 'Vintage round brass frames with a diagonal scratch. Press [2] to wear them—way better than bare eyes!',
    colliderHalfExtents: [0.092, 0.032, 0.072],
    restOffsetY: 0.034,
    mass: 0.12,
    throwMultiplier: 0.85,
    canHideInSlot: true,
  },
  {
    id: 'decoy_sunglasses',
    modelId: 'decoy_sunglasses',
    category: 'decoy',
    fuzzyLabel: 'Looks like glasses?',
    displayName: "Brother's Sunglasses",
    inspectNote: 'Obnoxiously dark lenses and bright red rims. Definitely not yours—he probably left these on purpose.',
    colliderHalfExtents: [0.098, 0.034, 0.076],
    restOffsetY: 0.036,
    mass: 0.14,
    throwMultiplier: 1.0,
    canHideInSlot: true,
  },
  {
    id: 'decoy_scissors',
    modelId: 'decoy_scissors',
    category: 'decoy',
    fuzzyLabel: 'Two round loops?',
    displayName: 'Craft Scissors',
    inspectNote: 'From across the room those teal finger loops really looked like spectacles. Almost poked an eye.',
    colliderHalfExtents: [0.06, 0.018, 0.125],
    restOffsetY: 0.02,
    mass: 0.18,
    throwMultiplier: 1.05,
    canHideInSlot: true,
  },
  {
    id: 'decoy_earbuds',
    modelId: 'decoy_earbuds',
    category: 'decoy',
    fuzzyLabel: 'Dark curved frame?',
    displayName: 'Tangled Headphones',
    inspectNote: 'Compact matte headphones folded into an optical illusion. Great bass, terrible prescription.',
    colliderHalfExtents: [0.095, 0.042, 0.09],
    restOffsetY: 0.044,
    mass: 0.22,
    throwMultiplier: 0.95,
    canHideInSlot: true,
  },
  {
    id: 'decoy_hairband',
    modelId: 'decoy_hairband',
    category: 'decoy',
    fuzzyLabel: 'Tortoiseshell arc?',
    displayName: 'Curved Headband',
    inspectNote: 'A suspiciously spectacle-colored headband. Whoever put this near the nightstand has questions to answer.',
    colliderHalfExtents: [0.088, 0.03, 0.088],
    restOffsetY: 0.032,
    mass: 0.1,
    throwMultiplier: 1.05,
    canHideInSlot: true,
  },
  {
    id: 'prop_duck',
    modelId: 'prop_duck',
    category: 'prop',
    fuzzyLabel: 'Small yellow figure',
    displayName: 'Wooden Shelf Duck',
    inspectNote: 'A smug little duck. It knows where your glasses are and refuses to talk.',
    colliderHalfExtents: [0.085, 0.085, 0.085],
    restOffsetY: 0.087,
    mass: 0.28,
    throwMultiplier: 1.15,
    canHideInSlot: false,
    defaultSlotId: 'shelf_4_center',
  },
  {
    id: 'prop_rubiks_cube',
    modelId: 'prop_rubiks_cube',
    category: 'prop',
    fuzzyLabel: 'Colorful box',
    displayName: 'Unsolved Puzzle Cube',
    inspectNote: 'Two stickers were clearly peeled off and swapped. Classic brother engineering.',
    colliderHalfExtents: [0.048, 0.048, 0.048],
    restOffsetY: 0.05,
    mass: 0.16,
    throwMultiplier: 1.2,
    canHideInSlot: false,
    defaultSlotId: 'desk_front_right',
  },
  {
    id: 'prop_paperback',
    modelId: 'prop_paperback',
    category: 'prop',
    fuzzyLabel: 'Small book',
    displayName: 'Overdue Paperback',
    inspectNote: '"101 Ways to Stay Organized." The irony is painful right now.',
    colliderHalfExtents: [0.085, 0.024, 0.115],
    restOffsetY: 0.026,
    mass: 0.34,
    throwMultiplier: 0.9,
    canHideInSlot: false,
    defaultSlotId: 'rug_south_center',
  },
  {
    id: 'prop_mug',
    modelId: 'prop_mug',
    category: 'prop',
    fuzzyLabel: 'Ceramic cup',
    displayName: 'Empty Morning Mug',
    inspectNote: 'Cold coffee ring and zero spectacles inside. Worth checking anyway.',
    colliderHalfExtents: [0.052, 0.058, 0.052],
    restOffsetY: 0.06,
    mass: 0.3,
    throwMultiplier: 1.0,
    canHideInSlot: false,
    defaultSlotId: 'desk_front_left',
  },
];

export const ITEM_MAP: Record<string, ItemDefinition> = Object.fromEntries(
  ITEM_CATALOG.map((item) => [item.id, item]),
);
