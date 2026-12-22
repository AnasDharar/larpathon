import * as THREE from 'three';
import { PALETTE } from '../game/GameConfig';

/**
 * Shared reusable materials for the stylized low-poly bedroom.
 * Reusing materials keeps shader compilations and state switches low on integrated GPUs.
 */
function std(
  color: string,
  options: {
    roughness?: number;
    metalness?: number;
    flatShading?: boolean;
    emissive?: string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
  } = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.85,
    metalness: options.metalness ?? 0.0,
    flatShading: options.flatShading ?? true,
    emissive: options.emissive ? new THREE.Color(options.emissive) : undefined,
    emissiveIntensity: options.emissiveIntensity ?? 0,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    side: options.side ?? THREE.FrontSide,
  });
}

let cachedMaterials: ReturnType<typeof createSharedMaterials> | null = null;

function createSharedMaterials() {
  return {
    // Architecture
    wallUpper: std(PALETTE.wallUpper, { roughness: 0.94, flatShading: false }),
    wallLower: std(PALETTE.wallLower, { roughness: 0.92, flatShading: false }),
    trimCream: std(PALETTE.trimCream, { roughness: 0.78 }),
    woodTrim: std(PALETTE.woodTrim, { roughness: 0.72 }),
    ceiling: std(PALETTE.ceiling, { roughness: 0.96, flatShading: false }),
    ceilingBeam: std(PALETTE.ceilingBeam, { roughness: 0.78 }),
    doorWood: std(PALETTE.doorWood, { roughness: 0.68 }),
    doorPanel: std(PALETTE.doorPanel, { roughness: 0.72 }),
    glass: new THREE.MeshStandardMaterial({
      color: '#EAF6FC',
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),

    // Woods
    walnut: std(PALETTE.walnut, { roughness: 0.66 }),
    walnutLight: std(PALETTE.walnutLight, { roughness: 0.7 }),
    oak: std(PALETTE.oak, { roughness: 0.68 }),
    oakLight: std(PALETTE.oakLight, { roughness: 0.72 }),
    paintedCream: std(PALETTE.paintedCream, { roughness: 0.74 }),

    // Metals
    brass: std(PALETTE.brass, { roughness: 0.34, metalness: 0.78 }),
    brassDark: std(PALETTE.brassDark, { roughness: 0.42, metalness: 0.72 }),
    ironDark: std(PALETTE.ironDark, { roughness: 0.52, metalness: 0.6 }),

    // Textiles
    duvetTeal: std(PALETTE.duvetTeal, { roughness: 0.92, flatShading: true }),
    duvetTrim: std(PALETTE.duvetTrim, { roughness: 0.94, flatShading: true }),
    throwTerracotta: std(PALETTE.throwTerracotta, { roughness: 0.94, flatShading: true }),
    pillowCream: std(PALETTE.pillowCream, { roughness: 0.92, flatShading: true }),
    pillowMustard: std(PALETTE.pillowMustard, { roughness: 0.9, flatShading: true }),
    curtainMustard: std(PALETTE.curtainMustard, {
      roughness: 0.92,
      flatShading: true,
      side: THREE.DoubleSide,
    }),
    curtainSage: std(PALETTE.curtainSage, {
      roughness: 0.92,
      flatShading: true,
      side: THREE.DoubleSide,
    }),
    sageCushion: std(PALETTE.sageCushion, { roughness: 0.9, flatShading: true }),
    rugBase: std(PALETTE.rugBase, { roughness: 0.97, flatShading: false }),
    rugStripe: std(PALETTE.rugStripe, { roughness: 0.97, flatShading: false }),
    rugAccent: std(PALETTE.rugAccent, { roughness: 0.97, flatShading: false }),
    rugGold: std(PALETTE.rugGold, { roughness: 0.97, flatShading: false }),

    // Ceramics, lighting & plants
    terracottaPot: std(PALETTE.terracottaPot, { roughness: 0.88 }),
    plantDeep: std(PALETTE.plantDeep, { roughness: 0.76, side: THREE.DoubleSide }),
    plantMid: std(PALETTE.plantMid, { roughness: 0.74, side: THREE.DoubleSide }),
    plantBright: std(PALETTE.plantBright, { roughness: 0.72, side: THREE.DoubleSide }),
    soil: std(PALETTE.soil, { roughness: 0.98 }),
    lampShade: std(PALETTE.lampShade, {
      roughness: 0.8,
      emissive: PALETTE.lampGlow,
      emissiveIntensity: 0.42,
      side: THREE.DoubleSide,
    }),
    bulbGlow: new THREE.MeshBasicMaterial({ color: '#FFF4CE' }),
    ceramicCream: std(PALETTE.ceramicCream, { roughness: 0.42, flatShading: true }),
    ceramicBlue: std(PALETTE.ceramicBlue, { roughness: 0.44, flatShading: true }),
    ceramicOchre: std(PALETTE.ceramicOchre, { roughness: 0.48, flatShading: true }),
    paper: std(PALETTE.pillowCream, { roughness: 0.95, flatShading: false }),
    cork: std('#C49767', { roughness: 0.96, flatShading: false }),
    pendantShade: std('#D97F4E', { roughness: 0.56, flatShading: true, side: THREE.DoubleSide }),
    slipperNavy: std('#4F677A', { roughness: 0.95, flatShading: true }),
    clockDial: std('#FAF5EB', { roughness: 0.7, flatShading: false }),
    clockHand: std('#3A312A', { roughness: 0.5, flatShading: false }),
    clockSecond: std('#C95F42', { roughness: 0.45, flatShading: false }),
    books: PALETTE.books.map((c) => std(c, { roughness: 0.82 })),
  };
}

export function getSharedMaterials() {
  if (!cachedMaterials) {
    cachedMaterials = createSharedMaterials();
  }
  return cachedMaterials;
}

/**
 * Generates a canvas texture for the wooden plank floor or subtle rug weave.
 * Zero external asset downloads needed!
 */
export function createClockDialTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#FAF5EB';
  ctx.beginPath();
  ctx.arc(cx, cy, cx, 0, Math.PI * 2);
  ctx.fill();

  // Soft warm inner ring
  ctx.strokeStyle = '#E4D8C4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, cx - 18, 0, Math.PI * 2);
  ctx.stroke();

  // Tick marks
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const isMajor = i % 3 === 0;
    const rOuter = cx - 22;
    const rInner = isMajor ? cx - 46 : cx - 35;
    ctx.strokeStyle = isMajor ? '#3E332B' : '#8A7866';
    ctx.lineWidth = isMajor ? 6 : 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * rInner, cy + Math.sin(angle) * rInner);
    ctx.lineTo(cx + Math.cos(angle) * rOuter, cy + Math.sin(angle) * rOuter);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createSkyGradientTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#7FB8DD');
  grad.addColorStop(0.48, '#B8DCF0');
  grad.addColorStop(0.82, '#F7E7CA');
  grad.addColorStop(1.0, '#FBEFD9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
