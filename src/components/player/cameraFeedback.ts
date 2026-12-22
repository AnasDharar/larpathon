/**
 * High-frequency mutable micro camera feedback & hand action bus.
 * Updated strictly inside frame loops with zero React re-renders.
 */
export type HandActionKind = 'grab' | 'throw' | 'bonk';

export const cameraFeedback = {
  shakeIntensity: 0,
  shakeTimer: 0,
  shakeDuration: 0.25,
  pitchKick: 0,
  rollKick: 0,
  hitStopTimer: 0,

  handAction: null as HandActionKind | null,
  handActionTimer: 0,
  handActionDuration: 0.28,

  offsetX: 0,
  offsetY: 0,
  rotPitch: 0,
  rotRoll: 0,
};

export function triggerShake(intensity: number, duration = 0.24): void {
  cameraFeedback.shakeIntensity = Math.max(cameraFeedback.shakeIntensity, intensity);
  cameraFeedback.shakeDuration = Math.max(duration, 0.08);
  cameraFeedback.shakeTimer = Math.max(cameraFeedback.shakeTimer, duration);
}

export function triggerRecoil(pitchKick: number, rollKick = 0): void {
  cameraFeedback.pitchKick = Math.max(-0.18, Math.min(0.18, cameraFeedback.pitchKick + pitchKick));
  cameraFeedback.rollKick = Math.max(-0.12, Math.min(0.12, cameraFeedback.rollKick + rollKick));
}

export function triggerHitStop(seconds: number): void {
  cameraFeedback.hitStopTimer = Math.max(cameraFeedback.hitStopTimer, Math.min(0.08, seconds));
}

export function triggerHandAction(kind: HandActionKind): void {
  cameraFeedback.handAction = kind;
  cameraFeedback.handActionDuration = kind === 'bonk' ? 0.3 : kind === 'throw' ? 0.28 : 0.22;
  cameraFeedback.handActionTimer = cameraFeedback.handActionDuration;
}

export function tickCameraFeedback(dt: number): void {
  if (cameraFeedback.hitStopTimer > 0) {
    cameraFeedback.hitStopTimer = Math.max(0, cameraFeedback.hitStopTimer - dt);
  }

  if (cameraFeedback.shakeTimer > 0) {
    cameraFeedback.shakeTimer = Math.max(0, cameraFeedback.shakeTimer - dt);
    const falloff = cameraFeedback.shakeTimer / cameraFeedback.shakeDuration;
    const amp = cameraFeedback.shakeIntensity * falloff;
    cameraFeedback.offsetX = (Math.random() - 0.5) * 2 * amp;
    cameraFeedback.offsetY = (Math.random() - 0.5) * 2 * amp;
    if (cameraFeedback.shakeTimer <= 0) {
      cameraFeedback.shakeIntensity = 0;
      cameraFeedback.offsetX = 0;
      cameraFeedback.offsetY = 0;
    }
  } else {
    cameraFeedback.offsetX = 0;
    cameraFeedback.offsetY = 0;
  }

  const decay = Math.exp(-13 * dt);
  cameraFeedback.pitchKick *= decay;
  cameraFeedback.rollKick *= decay;
  cameraFeedback.rotPitch = cameraFeedback.pitchKick;
  cameraFeedback.rotRoll = cameraFeedback.rollKick;

  if (cameraFeedback.handActionTimer > 0) {
    cameraFeedback.handActionTimer = Math.max(0, cameraFeedback.handActionTimer - dt);
    if (cameraFeedback.handActionTimer <= 0) {
      cameraFeedback.handAction = null;
    }
  }
}
