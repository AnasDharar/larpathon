import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePhoneStore } from '../../store/phoneStore';
import { useGameStore } from '../../store/gameStore';
import { useDateStore } from '../../store/dateStore';
import { useVisionStore } from '../../store/visionStore';

function formatTimer(seconds: number): string {
  const c = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(c / 60);
  const s = c % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Stylized low-poly smartphone with a dynamic CanvasTexture screen.
 * - Held at normal distance (`!isClose`): dim, dark, illegible screen glow.
 * - Brought close (`F` / Right Click): crisp, bright live screen with texts,
 *   vision status, missed calls from Mom, and Level 4 Go-to-Date button cue!
 */
export function SmartphoneMesh() {
  const isClose = usePhoneStore((s) => s.isClose);

  const { canvas, ctx, texture, frameMat, screenMat } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const context = c.getContext('2d')!;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;

    const fMat = new THREE.MeshStandardMaterial({
      color: '#2A2D34',
      roughness: 0.35,
      metalness: 0.65,
    });
    const sMat = new THREE.MeshBasicMaterial({
      map: tex,
      color: '#FFFFFF',
    });

    return { canvas: c, ctx: context, texture: tex, frameMat: fMat, screenMat: sMat };
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
      frameMat.dispose();
      screenMat.dispose();
    };
  }, [texture, frameMat, screenMat]);

  useFrame(() => {
    const close = usePhoneStore.getState().isClose;
    const level = useGameStore.getState().currentLevel;
    const dateCountdown = useDateStore.getState().dateCountdown;
    const equipped = useVisionStore.getState().equippedId;

    // When NOT brought close to your face, screen stays intentionally dim/unreadable!
    if (!close) {
      ctx.fillStyle = '#181C24';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Faint blurry notification glow only
      ctx.fillStyle = 'rgba(205, 165, 120, 0.16)';
      ctx.fillRect(28, 120, 200, 74);
      ctx.fillStyle = 'rgba(130, 170, 205, 0.14)';
      ctx.fillRect(28, 224, 200, 62);
      screenMat.color.set('#6E7480');
      texture.needsUpdate = true;
      return;
    }

    // Crisp bright live screen when brought close!
    screenMat.color.set('#FFFFFF');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#FFF6E8');
    grad.addColorStop(1, '#F2DFC6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    // Status bar
    ctx.fillStyle = '#2C2119';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('8:58', 18, 34);
    ctx.fillText('82%', 196, 34);

    // Big clock / Date countdown
    ctx.textAlign = 'center';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillStyle = level === 4 ? '#B8472F' : '#2C2119';
    ctx.fillText(level === 4 ? formatTimer(dateCountdown) : '08:58', 128, 102);

    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#6A5342';
    ctx.fillText(level === 4 ? 'DATE STARTS IN' : 'GOOD MORNING', 128, 126);

    // Maya message card
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(16, 152, 224, 108);
    ctx.strokeStyle = '#E0B99E';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 152, 224, 108);
    ctx.fillStyle = '#C95443';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Maya ♥', 28, 178);
    ctx.fillStyle = '#2C2119';
    ctx.font = '15px sans-serif';
    ctx.fillText("I'm at Brew & Bloom!", 28, 206);
    ctx.fillText("Don't be late pls!!", 28, 228);
    ctx.fillStyle = '#857060';
    ctx.font = '12px sans-serif';
    ctx.fillText('Just now', 28, 248);

    // Missed calls card
    ctx.fillStyle = '#FFF0EB';
    ctx.fillRect(16, 276, 224, 60);
    ctx.fillStyle = '#A83C28';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Mom (4 missed calls)', 28, 304);
    ctx.fillStyle = '#6A5342';
    ctx.font = '13px sans-serif';
    ctx.fillText('Check your glasses!', 28, 324);

    // Current vision badge
    ctx.fillStyle = '#E8EFE6';
    ctx.fillRect(16, 352, 224, 46);
    ctx.fillStyle = '#365848';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    const vText =
      equipped === 'actual_spectacles'
        ? 'Vision: CRYSTAL CLEAR'
        : equipped === 'old_spectacles'
          ? 'Vision: OLD SCRATCHED'
          : 'Vision: BLURRY (NO GLASSES)';
    ctx.fillText(vText, 128, 381);

    // Level 4 Go-to-Date action banner!
    if (level === 4) {
      ctx.fillStyle = '#C96C4B';
      ctx.fillRect(16, 418, 224, 68);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('[G] GO TO DATE NOW', 128, 450);
      ctx.font = '12px sans-serif';
      ctx.fillText('(Ride in current vision!)', 128, 472);
    } else {
      ctx.fillStyle = '#6A5342';
      ctx.font = '13px sans-serif';
      ctx.fillText('[F] Lower  ·  [P] Stow', 128, 458);
    }

    ctx.textAlign = 'left';
    texture.needsUpdate = true;
  });

  return (
    <group scale={isClose ? 1.05 : 1.0}>
      {/* Rounded metallic body */}
      <mesh material={frameMat} castShadow>
        <boxGeometry args={[0.088, 0.172, 0.011]} />
      </mesh>
      {/* Screen plane facing +Z (toward camera) */}
      <mesh position={[0, 0, 0.006]} material={screenMat}>
        <planeGeometry args={[0.078, 0.16]} />
      </mesh>
      {/* Tiny top notch */}
      <mesh position={[0, 0.073, 0.0065]} material={frameMat}>
        <boxGeometry args={[0.022, 0.007, 0.002]} />
      </mesh>
    </group>
  );
}
