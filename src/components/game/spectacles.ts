export type EquippableSpectacleId = 'none' | 'old_spectacles' | 'actual_spectacles';

export interface SpectacleProfile {
  id: EquippableSpectacleId;
  hotkey: '1' | '2' | '3';
  shortLabel: string;
  tagline: string;

  /** Distance (m) closer than which near-blur begins */
  focalNear: number;
  /** Transition width (m) for near blur */
  nearRange: number;
  /** Distance (m) beyond which myopia distance blur begins */
  focalFar: number;
  /** Transition width (m) over which distance blur reaches full strength */
  farRange: number;

  /** Max near blur factor (0..1) */
  nearBlur: number;
  /** Max far blur factor (0..1) */
  farBlur: number;
  /** 0 = sharp, 0.5 = half-res moderate blur, 1.0 = thick quarter-res severe myopia blur */
  blurSeverity: number;

  /** Subtle edge chromatic aberration for off-prescription lenses */
  aberration: number;
  /** Procedural diagonal glass scratches (0..1) */
  scratchStrength: number;
  /** Subtle round glasses-rim edge overlay (0..1) */
  lensRimStrength: number;
  /** Subtle lens color tint */
  tintColor: [number, number, number];
  tintStrength: number;
  /** Soft peripheral rim vignette (0..1) */
  vignetteStrength: number;
}

/**
 * Optical profiles driving the depth-aware myopia shader.
 * Tuned so bare eyes genuinely feel blind beyond arm's reach,
 * the old backup pair is an unmistakable mid-range upgrade with scratches,
 * and your actual spectacles snap the entire bedroom crystal clear.
 */
export const SPECTACLE_PROFILES: Record<EquippableSpectacleId, SpectacleProfile> = {
  none: {
    id: 'none',
    hotkey: '1',
    shortLabel: 'No Glasses',
    tagline: 'Blurry beyond arm’s reach',
    focalNear: 0.0,
    nearRange: 0.1,
    // Keeps close-up Inspect Mode (0.34m) sharp while melting everything beyond ~1.4m!
    focalFar: 0.44,
    farRange: 1.55,
    nearBlur: 0.0,
    farBlur: 1.0,
    blurSeverity: 1.0,
    aberration: 0.0018,
    scratchStrength: 0.0,
    lensRimStrength: 0.0,
    tintColor: [1.0, 0.96, 0.9],
    tintStrength: 0.06,
    vignetteStrength: 0.28,
  },

  old_spectacles: {
    id: 'old_spectacles',
    hotkey: '2',
    shortLabel: 'Old Pair',
    tagline: 'Clearer mid-range, scratched & vintage tint',
    focalNear: 0.2,
    nearRange: 0.18,
    focalFar: 1.9,
    farRange: 3.4,
    nearBlur: 0.2,
    farBlur: 0.72,
    blurSeverity: 0.46,
    aberration: 0.0042,
    scratchStrength: 0.85,
    lensRimStrength: 0.28,
    tintColor: [0.99, 0.93, 0.78],
    tintStrength: 0.16,
    vignetteStrength: 0.36,
  },

  actual_spectacles: {
    id: 'actual_spectacles',
    hotkey: '3',
    shortLabel: 'Your Glasses',
    tagline: 'Crystal clear',
    focalNear: 0.0,
    nearRange: 0.1,
    focalFar: 120.0,
    farRange: 10.0,
    nearBlur: 0.0,
    farBlur: 0.0,
    blurSeverity: 0.0,
    aberration: 0.0,
    scratchStrength: 0.0,
    lensRimStrength: 0.0,
    tintColor: [0.96, 0.99, 1.0],
    tintStrength: 0.0,
    vignetteStrength: 0.04,
  },
};

export const SPECTACLE_ORDER: EquippableSpectacleId[] = [
  'none',
  'old_spectacles',
  'actual_spectacles',
];
