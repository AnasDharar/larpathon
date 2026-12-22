export const ROOM_CONFIG = {
  width: 8.0, // X axis: -4.0 to +4.0
  depth: 7.0, // Z axis: -3.5 to +3.5
  height: 3.2, // Y axis: 0.0 to 3.2
  wallThickness: 0.22,
  halfWidth: 4.0,
  halfDepth: 3.5,

  // Window centered slightly east on the North wall (Z = -3.5)
  window: {
    centerX: 0.35,
    width: 2.3,
    bottomY: 1.0,
    topY: 2.55,
  },

  // Main entrance door on the South wall (Z = +3.5)
  door: {
    centerX: 1.65,
    width: 1.05,
    height: 2.25,
  },
} as const;

export const PLAYER_CONFIG = {
  walkSpeed: 3.5, // m/s
  sprintSpeed: 5.5, // m/s
  acceleration: 14.0, // snappy start
  deceleration: 18.0, // crisp stop without sluggishness
  gravity: 22.0, // m/s²
  maxFallSpeed: 18.0, // m/s

  // Capsule collider geometry (total height = 2*halfHeight + 2*radius = 1.75m)
  capsuleHalfHeight: 0.575,
  capsuleRadius: 0.3,
  // Floor to center of capsule when standing
  get capsuleCenterY(): number {
    return this.capsuleHalfHeight + this.capsuleRadius;
  },
  // Eye height above floor
  eyeHeight: 1.65,
  // Eye offset relative to capsule center
  get eyeOffsetY(): number {
    return this.eyeHeight - this.capsuleCenterY;
  },

  // Kinematic character controller parameters
  skinOffset: 0.02,
  maxSlopeClimbAngle: (35 * Math.PI) / 180,
  autoStepMaxHeight: 0.08,
  autoStepMinWidth: 0.16,
  snapToGroundDistance: 0.15,

  // Spawn inside the bedroom near the south-east side, looking NW toward bed & sunlit window
  spawnPosition: [1.35, 0.875, 2.05] as [number, number, number],
  spawnYaw: 0.54, // radians (positive = turn left toward -X, -Z)
  spawnPitch: -0.05,

  // Safe unobstructed randomized spawn points (zero overlap with furniture!)
  bedroomSpawns: [
    { pos: [1.35, 0.875, 2.05] as [number, number, number], yaw: 0.54 },
    { pos: [2.15, 0.875, -0.35] as [number, number, number], yaw: 1.45 },
    { pos: [-0.35, 0.875, 1.85] as [number, number, number], yaw: -0.45 },
    { pos: [-0.2, 0.875, -2.1] as [number, number, number], yaw: 2.85 },
    { pos: [2.15, 0.875, 1.9] as [number, number, number], yaw: 0.9 },
  ],
  houseSpawns: [
    { pos: [1.35, 0.875, 2.05] as [number, number, number], yaw: 0.54 },
    { pos: [2.15, 0.875, -0.35] as [number, number, number], yaw: 1.45 },
    { pos: [1.65, 0.875, 5.15] as [number, number, number], yaw: 0.0 },
    { pos: [0.85, 0.875, 8.85] as [number, number, number], yaw: 1.85 },
    { pos: [3.9, 0.875, 11.2] as [number, number, number], yaw: 0.35 },
    { pos: [-1.45, 0.875, 5.35] as [number, number, number], yaw: 2.4 },
  ],
} as const;

export function pickRandomSpawn(level: number): { pos: [number, number, number]; yaw: number } {
  const pool = level >= 2 ? PLAYER_CONFIG.houseSpawns : PLAYER_CONFIG.bedroomSpawns;
  return pool[Math.floor(Math.random() * pool.length)];
}

export const CAMERA_CONFIG = {
  fov: 62,
  near: 0.08,
  far: 80,
  mouseSensitivity: 0.0021,
  minPitch: -1.38, // ~ -79 deg (prevents flipping)
  maxPitch: 1.38, // ~ +79 deg
} as const;

export const PALETTE = {
  // Architecture
  wallUpper: '#F2E7D3',
  wallLower: '#C8CFC0',
  trimCream: '#EFE6D6',
  woodTrim: '#A47850',
  ceiling: '#FAF4EA',
  ceilingBeam: '#8C623D',
  doorWood: '#B57B4C',
  doorPanel: '#C98E5C',

  // Flooring
  floorPlanks: ['#C69261', '#BA8554', '#CE9B6B', '#BE8958', '#C38E5D'],

  // Metals
  brass: '#C9A255',
  brassDark: '#9A7835',
  ironDark: '#3A3633',

  // Furniture woods
  walnut: '#754D34',
  walnutLight: '#8E6245',
  oak: '#B98555',
  oakLight: '#CFA06E',
  paintedCream: '#EDE3D2',

  // Textiles & cozy accents
  duvetTeal: '#4C7B85',
  duvetTrim: '#F3ECE0',
  throwTerracotta: '#C96C4B',
  pillowCream: '#F7F1E6',
  pillowMustard: '#DDA94B',
  curtainMustard: '#D8A85C',
  curtainSage: '#8FA08A',
  sageCushion: '#7A927D',
  rugBase: '#DFD2BC',
  rugStripe: '#B86A4E',
  rugAccent: '#5D7D82',
  rugGold: '#D6A858',

  // Props & plants
  terracottaPot: '#C46F4B',
  plantDeep: '#4B7249',
  plantMid: '#638C58',
  plantBright: '#7FA666',
  soil: '#4D3729',
  lampShade: '#F6E3BC',
  lampGlow: '#FFE6B3',
  ceramicCream: '#F2ECE1',
  ceramicBlue: '#638996',
  ceramicOchre: '#D9A04C',
  books: [
    '#B85B45',
    '#4D757E',
    '#D49F4A',
    '#6B8562',
    '#8E5B6B',
    '#E2D3BA',
    '#526685',
    '#C77B4A',
  ],

  // Exterior garden backdrop
  skyTop: '#9ECAE6',
  skyHorizon: '#F9E7C8',
  sunGlow: '#FFF4CE',
  hillFar: '#99B886',
  hillNear: '#7CA365',
  treeFoliage: '#628F51',
  cloud: '#FFFBF2',
} as const;
