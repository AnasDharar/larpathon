import type { RapierCollider } from '@react-three/rapier';
import { PLAYER_CONFIG } from '../game/GameConfig';

/**
 * Shared high-frequency mutable player telemetry.
 * Updated inside the frame loop with zero React re-renders.
 * Serves as the extension point for future systems (spectacles blur, raycast interaction,
 * footsteps, NPC awareness, and head-bob).
 */
export interface PlayerRuntimeState {
  yaw: number;
  pitch: number;
  x: number;
  y: number;
  z: number;
  speed: number;
  isMoving: boolean;
  isSprinting: boolean;
  isGrounded: boolean;
  /** Registered player capsule collider so raycasts cleanly ignore self */
  collider: RapierCollider | null;
}

export const playerRuntimeState: PlayerRuntimeState = {
  yaw: PLAYER_CONFIG.spawnYaw,
  pitch: PLAYER_CONFIG.spawnPitch,
  x: PLAYER_CONFIG.spawnPosition[0],
  y: PLAYER_CONFIG.spawnPosition[1],
  z: PLAYER_CONFIG.spawnPosition[2],
  speed: 0,
  isMoving: false,
  isSprinting: false,
  isGrounded: true,
  collider: null,
};

export function resetPlayerRuntimeState(): void {
  playerRuntimeState.yaw = PLAYER_CONFIG.spawnYaw;
  playerRuntimeState.pitch = PLAYER_CONFIG.spawnPitch;
  playerRuntimeState.x = PLAYER_CONFIG.spawnPosition[0];
  playerRuntimeState.y = PLAYER_CONFIG.spawnPosition[1];
  playerRuntimeState.z = PLAYER_CONFIG.spawnPosition[2];
  playerRuntimeState.speed = 0;
  playerRuntimeState.isMoving = false;
  playerRuntimeState.isSprinting = false;
  playerRuntimeState.isGrounded = true;
}
