import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { CAMERA_CONFIG, PLAYER_CONFIG } from './GameConfig';
import { GameScene } from './GameScene';
import { useGameStore } from '../../store/gameStore';

/**
 * Top-level Three.js / React Three Fiber canvas wrapper.
 * Tuned for smooth performance on integrated laptop GPUs.
 */
export function GameCanvas() {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.5]}
      camera={{
        fov: CAMERA_CONFIG.fov,
        near: CAMERA_CONFIG.near,
        far: CAMERA_CONFIG.far,
        position: [
          PLAYER_CONFIG.spawnPosition[0],
          PLAYER_CONFIG.spawnPosition[1] + PLAYER_CONFIG.eyeOffsetY,
          PLAYER_CONFIG.spawnPosition[2],
        ],
      }}
      gl={{
        antialias: true,
        powerPreference: 'default',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      onCreated={() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            useGameStore.getState().markSceneReady();
          });
        });
      }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <Suspense fallback={null}>
        <GameScene />
      </Suspense>
    </Canvas>
  );
}
