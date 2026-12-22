import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SPECTACLE_PROFILES } from './spectacles';
import { useGameStore } from '../../store/gameStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useVisionStore } from '../../store/visionStore';

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Renders exact linearized view-space distance (in meters) into RGB.
// Avoids WebGL2 DepthTexture driver quirks on integrated Windows/ANGLE GPUs.
const LINEAR_DEPTH_VERT = /* glsl */ `
  varying float vViewDepth;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LINEAR_DEPTH_FRAG = /* glsl */ `
  uniform float uMaxDepth;
  varying float vViewDepth;
  void main() {
    float norm = clamp(vViewDepth / uMaxDepth, 0.0, 1.0);
    gl_FragColor = vec4(norm, norm, norm, 1.0);
  }
`;

const BLUR_FRAG = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec2 uTexelSize;
  uniform vec2 uDirection;
  uniform float uRadius;
  varying vec2 vUv;

  void main() {
    vec2 stepUv = uDirection * uTexelSize * uRadius;
    vec3 sum = texture2D(uTexture, clamp(vUv, 0.001, 0.999)).rgb * 0.22702703;
    sum += texture2D(uTexture, clamp(vUv + stepUv * 1.38461538, 0.001, 0.999)).rgb * 0.31621622;
    sum += texture2D(uTexture, clamp(vUv - stepUv * 1.38461538, 0.001, 0.999)).rgb * 0.31621622;
    sum += texture2D(uTexture, clamp(vUv + stepUv * 3.23076923, 0.001, 0.999)).rgb * 0.07027027;
    sum += texture2D(uTexture, clamp(vUv - stepUv * 3.23076923, 0.001, 0.999)).rgb * 0.07027027;
    gl_FragColor = vec4(sum, 1.0);
  }
`;

const COMPOSITE_FRAG = /* glsl */ `
  uniform sampler2D uColor;
  uniform sampler2D uBlurMid;
  uniform sampler2D uBlurHeavy;
  uniform sampler2D uDepth;
  uniform float uMaxDepth;
  uniform float uFocalNear;
  uniform float uNearRange;
  uniform float uFocalFar;
  uniform float uFarRange;
  uniform float uNearBlur;
  uniform float uFarBlur;
  uniform float uBlurSeverity;
  uniform float uAberration;
  uniform float uScratchStrength;
  uniform float uLensRimStrength;
  uniform vec3 uTintColor;
  uniform float uTintStrength;
  uniform float uVignette;
  uniform float uExposure;
  uniform float uAspect;
  varying vec2 vUv;

  vec3 acesToneMap(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  vec3 linearToSrgb(vec3 c) {
    vec3 lo = c * 12.92;
    vec3 hi = 1.055 * pow(max(c, vec3(0.00001)), vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), c));
  }

  float scratchLine(vec2 p, vec2 a, vec2 b, float thickness) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    float d = length(pa - ba * h);
    return smoothstep(thickness, thickness * 0.15, d);
  }

  void main() {
    vec2 centered = vUv - 0.5;
    vec2 aspectCentered = vec2(centered.x * uAspect, centered.y);
    float edgeDist = length(centered) * 1.414;

    // Exact linear distance in meters from the dedicated linear-depth pass
    float dist = texture2D(uDepth, vUv).r * uMaxDepth;

    // Depth-aware Circle of Confusion (near + far myopia blur)
    float nearCoc = (1.0 - smoothstep(uFocalNear - uNearRange, uFocalNear, dist)) * uNearBlur;
    float farCoc = smoothstep(uFocalFar, uFocalFar + uFarRange, dist) * uFarBlur;
    float baseCoc = clamp(max(nearCoc, farCoc), 0.0, 1.0);
    // Smooth ease-out ramp without pow(0, ...)
    float coc = 1.0 - (1.0 - baseCoc) * (1.0 - baseCoc);

    // Edge-weighted chromatic aberration for wrong/old prescriptions
    float caOffset = uAberration * (0.2 + 0.8 * edgeDist);
    vec2 caDir = vec2(caOffset, 0.0);

    vec3 sharp;
    sharp.r = texture2D(uColor, clamp(vUv + caDir, 0.001, 0.999)).r;
    sharp.g = texture2D(uColor, vUv).g;
    sharp.b = texture2D(uColor, clamp(vUv - caDir, 0.001, 0.999)).b;

    vec3 midBlur;
    midBlur.r = texture2D(uBlurMid, clamp(vUv + caDir * 1.3, 0.001, 0.999)).r;
    midBlur.g = texture2D(uBlurMid, vUv).g;
    midBlur.b = texture2D(uBlurMid, clamp(vUv - caDir * 1.3, 0.001, 0.999)).b;

    vec3 heavyBlur;
    heavyBlur.r = texture2D(uBlurHeavy, clamp(vUv + caDir * 1.8, 0.001, 0.999)).r;
    heavyBlur.g = texture2D(uBlurHeavy, vUv).g;
    heavyBlur.b = texture2D(uBlurHeavy, clamp(vUv - caDir * 1.8, 0.001, 0.999)).b;

    // Blend sharp -> moderate half-res -> thick quarter-res based on coc * blurSeverity
    float effectiveBlur = clamp(coc * uBlurSeverity, 0.0, 1.0);
    vec3 blurColor = effectiveBlur < 0.5
      ? mix(sharp, midBlur, effectiveBlur * 2.0)
      : mix(midBlur, heavyBlur, (effectiveBlur - 0.5) * 2.0);

    // Subtle milky haze when heavily blurred (real myopia loses contrast)
    float haze = smoothstep(0.35, 1.0, effectiveBlur) * 0.1;
    vec3 color = mix(blurColor, vec3(0.95, 0.9, 0.82), haze);

    // Procedural diagonal scratches (Old Backup Pair!)
    if (uScratchStrength > 0.01) {
      vec2 p = aspectCentered;
      float s1 = scratchLine(p, vec2(0.14, 0.28), vec2(0.52, -0.14), 0.0068);
      float s2 = scratchLine(p, vec2(0.22, 0.18), vec2(0.42, -0.02), 0.004);
      float s3 = scratchLine(p, vec2(-0.46, -0.18), vec2(-0.22, 0.08), 0.005);
      float s4 = scratchLine(p, vec2(0.06, -0.04), vec2(0.28, 0.15), 0.0032);
      float scratch = clamp(s1 * 0.78 + s2 * 0.6 + s3 * 0.48 + s4 * 0.42, 0.0, 1.0) * uScratchStrength;
      color = mix(color, color + vec3(0.58, 0.54, 0.45), scratch * 0.58);
    }

    // Subtle round vintage lens-rim shadow when wearing the Old Backup Pair
    if (uLensRimStrength > 0.01) {
      vec2 leftEye = (aspectCentered - vec2(-0.34, 0.0)) / vec2(0.52, 0.56);
      vec2 rightEye = (aspectCentered - vec2(0.34, 0.0)) / vec2(0.52, 0.56);
      float dEye = min(length(leftEye), length(rightEye));
      float rim = smoothstep(0.84, 1.12, dEye) * uLensRimStrength;
      color *= (1.0 - rim * 0.55);
    }

    // Subtle lens tint
    color = mix(color, color * uTintColor, uTintStrength);

    // Soft peripheral vignette
    float vig = smoothstep(0.42, 1.18, edgeDist) * uVignette;
    color *= (1.0 - vig);

    // ACES Filmic tone map + sRGB encode cleanly once
    color = acesToneMap(color * uExposure);
    color = linearToSrgb(color);

    gl_FragColor = vec4(color, 1.0);
  }
`;

const MAX_DEPTH_METERS = 20.0;

interface PipelineResources {
  sceneTarget: THREE.WebGLRenderTarget;
  depthTarget: THREE.WebGLRenderTarget;
  midA: THREE.WebGLRenderTarget;
  midB: THREE.WebGLRenderTarget;
  heavyA: THREE.WebGLRenderTarget;
  heavyB: THREE.WebGLRenderTarget;
  depthMat: THREE.ShaderMaterial;
  blurMat: THREE.ShaderMaterial;
  compositeMat: THREE.ShaderMaterial;
  quadGeo: THREE.PlaneGeometry;
  quadCam: THREE.OrthographicCamera;
  blurScene: THREE.Scene;
  compScene: THREE.Scene;
  farColor: THREE.Color;
}

interface OpticalLerpState {
  focalNear: number;
  nearRange: number;
  focalFar: number;
  farRange: number;
  nearBlur: number;
  farBlur: number;
  blurSeverity: number;
  aberration: number;
  scratchStrength: number;
  lensRimStrength: number;
  tintR: number;
  tintG: number;
  tintB: number;
  tintStrength: number;
  vignetteStrength: number;
}

/**
 * Bulletproof, zero-dependency depth-aware myopia blur pipeline.
 * - Renders linear distance into an UnsignedByte color target (no DepthTexture quirks).
 * - Uses UnsignedByte render targets everywhere for 100% GPU compatibility.
 * - Creates & disposes all GPU resources strictly inside useEffect (React 19 StrictMode safe).
 */
export function MyopiaPostProcess() {
  const { gl, scene, camera, size } = useThree();
  const pipelineRef = useRef<PipelineResources | null>(null);
  const drawSizeRef = useRef(new THREE.Vector2());

  const initial = SPECTACLE_PROFILES[useVisionStore.getState().equippedId];
  const optRef = useRef<OpticalLerpState>({
    focalNear: initial.focalNear,
    nearRange: initial.nearRange,
    focalFar: initial.focalFar,
    farRange: initial.farRange,
    nearBlur: initial.nearBlur,
    farBlur: initial.farBlur,
    blurSeverity: initial.blurSeverity,
    aberration: initial.aberration,
    scratchStrength: initial.scratchStrength,
    lensRimStrength: initial.lensRimStrength,
    tintR: initial.tintColor[0],
    tintG: initial.tintColor[1],
    tintB: initial.tintColor[2],
    tintStrength: initial.tintStrength,
    vignetteStrength: initial.vignetteStrength,
  });

  // Allocate & cleanly dispose pipeline inside useEffect (StrictMode safe!)
  useEffect(() => {
    gl.getDrawingBufferSize(drawSizeRef.current);
    const w = Math.max(4, Math.floor(drawSizeRef.current.x));
    const h = Math.max(4, Math.floor(drawSizeRef.current.y));
    const mw = Math.max(2, Math.floor(w * 0.5));
    const mh = Math.max(2, Math.floor(h * 0.5));
    const qw = Math.max(1, Math.floor(w * 0.25));
    const qh = Math.max(1, Math.floor(h * 0.25));

    const makeRT = (width: number, height: number, depthBuffer: boolean) =>
      new THREE.WebGLRenderTarget(width, height, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        type: THREE.UnsignedByteType,
        depthBuffer,
      });

    const sceneTarget = makeRT(w, h, true);
    const depthTarget = makeRT(Math.max(2, Math.floor(w * 0.5)), Math.max(2, Math.floor(h * 0.5)), true);
    const midA = makeRT(mw, mh, false);
    const midB = makeRT(mw, mh, false);
    const heavyA = makeRT(qw, qh, false);
    const heavyB = makeRT(qw, qh, false);

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const depthMat = new THREE.ShaderMaterial({
      vertexShader: LINEAR_DEPTH_VERT,
      fragmentShader: LINEAR_DEPTH_FRAG,
      uniforms: {
        uMaxDepth: { value: MAX_DEPTH_METERS },
      },
      side: THREE.DoubleSide,
    });

    const blurMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BLUR_FRAG,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTexture: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / mw, 1 / mh) },
        uDirection: { value: new THREE.Vector2(1, 0) },
        uRadius: { value: 1.0 },
      },
    });

    const compositeMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: COMPOSITE_FRAG,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uColor: { value: sceneTarget.texture },
        uBlurMid: { value: midB.texture },
        uBlurHeavy: { value: heavyB.texture },
        uDepth: { value: depthTarget.texture },
        uMaxDepth: { value: MAX_DEPTH_METERS },
        uFocalNear: { value: initial.focalNear },
        uNearRange: { value: initial.nearRange },
        uFocalFar: { value: initial.focalFar },
        uFarRange: { value: initial.farRange },
        uNearBlur: { value: initial.nearBlur },
        uFarBlur: { value: initial.farBlur },
        uBlurSeverity: { value: initial.blurSeverity },
        uAberration: { value: initial.aberration },
        uScratchStrength: { value: initial.scratchStrength },
        uLensRimStrength: { value: initial.lensRimStrength },
        uTintColor: { value: new THREE.Color(...initial.tintColor) },
        uTintStrength: { value: initial.tintStrength },
        uVignette: { value: initial.vignetteStrength },
        uExposure: { value: gl.toneMappingExposure },
        uAspect: { value: w / h },
      },
    });

    const blurScene = new THREE.Scene();
    blurScene.add(new THREE.Mesh(quadGeo, blurMat));

    const compScene = new THREE.Scene();
    compScene.add(new THREE.Mesh(quadGeo, compositeMat));

    const resources: PipelineResources = {
      sceneTarget,
      depthTarget,
      midA,
      midB,
      heavyA,
      heavyB,
      depthMat,
      blurMat,
      compositeMat,
      quadGeo,
      quadCam,
      blurScene,
      compScene,
      farColor: new THREE.Color('#FFFFFF'),
    };
    pipelineRef.current = resources;

    return () => {
      pipelineRef.current = null;
      sceneTarget.dispose();
      depthTarget.dispose();
      midA.dispose();
      midB.dispose();
      heavyA.dispose();
      heavyB.dispose();
      depthMat.dispose();
      blurMat.dispose();
      compositeMat.dispose();
      quadGeo.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl]);

  // Keep render targets synced with drawing buffer size
  useEffect(() => {
    const p = pipelineRef.current;
    if (!p) return;
    gl.getDrawingBufferSize(drawSizeRef.current);
    const w = Math.max(4, Math.floor(drawSizeRef.current.x));
    const h = Math.max(4, Math.floor(drawSizeRef.current.y));
    const mw = Math.max(2, Math.floor(w * 0.5));
    const mh = Math.max(2, Math.floor(h * 0.5));
    const qw = Math.max(1, Math.floor(w * 0.25));
    const qh = Math.max(1, Math.floor(h * 0.25));

    p.sceneTarget.setSize(w, h);
    p.depthTarget.setSize(mw, mh);
    p.midA.setSize(mw, mh);
    p.midB.setSize(mw, mh);
    p.heavyA.setSize(qw, qh);
    p.heavyB.setSize(qw, qh);
    p.compositeMat.uniforms.uAspect.value = w / h;
  }, [gl, size.width, size.height]);

  useFrame((_, rawDelta) => {
    const p = pipelineRef.current;
    if (!p) return;

    const dt = Math.min(rawDelta, 0.05);
    const { equippedId, focusStrength } = useVisionStore.getState();
    const target = SPECTACLE_PROFILES[equippedId];
    const opt = optRef.current;

    // Subtle 16% blur reduction while squinting + Level 3/4 prescription scaling + accessibility slider!
    const currentLevel = useGameStore.getState().currentLevel;
    const blurScale = useSettingsStore.getState().blurScale;
    const levelMult = currentLevel === 4 ? 1.28 : currentLevel === 3 ? 1.14 : 1.0;
    const effectiveScale = equippedId === 'actual_spectacles' ? 0 : blurScale * levelMult;
    const focusBoost = Math.min(1.0, (1 - focusStrength * 0.16) * (effectiveScale || 1));
    const blend = 1 - Math.exp(-8.5 * dt);

    opt.focalNear += (target.focalNear - opt.focalNear) * blend;
    opt.nearRange += (target.nearRange - opt.nearRange) * blend;
    const farDiv = currentLevel === 4 ? 0.72 : currentLevel === 3 ? 0.85 : 1.0;
    const scaledFocalFar =
      equippedId === 'actual_spectacles'
        ? target.focalFar
        : target.focalFar * farDiv + focusStrength * 0.35;
    opt.focalFar += (scaledFocalFar - opt.focalFar) * blend;
    opt.farRange += (target.farRange - opt.farRange) * blend;
    opt.nearBlur += (target.nearBlur * focusBoost - opt.nearBlur) * blend;
    opt.farBlur += (target.farBlur * focusBoost - opt.farBlur) * blend;
    opt.blurSeverity += (Math.min(1, target.blurSeverity * focusBoost) - opt.blurSeverity) * blend;
    opt.aberration += (target.aberration - opt.aberration) * blend;
    opt.scratchStrength += (target.scratchStrength - opt.scratchStrength) * blend;
    opt.lensRimStrength += (target.lensRimStrength - opt.lensRimStrength) * blend;
    opt.tintR += (target.tintColor[0] - opt.tintR) * blend;
    opt.tintG += (target.tintColor[1] - opt.tintG) * blend;
    opt.tintB += (target.tintColor[2] - opt.tintB) * blend;
    opt.tintStrength += (target.tintStrength - opt.tintStrength) * blend;
    opt.vignetteStrength += (target.vignetteStrength - opt.vignetteStrength) * blend;

    const prevTarget = gl.getRenderTarget();
    const prevAutoClear = gl.autoClear;
    gl.autoClear = true;

    const needsMidBlur = opt.blurSeverity > 0.02;
    const needsHeavyBlur = opt.blurSeverity > 0.35;

    // 1. Render main bedroom color scene
    gl.setRenderTarget(p.sceneTarget);
    gl.clear();
    gl.render(scene, camera);

    // 2. Render exact linearized depth pass (only when blur is active!)
    if (needsMidBlur) {
      const prevOverride = scene.overrideMaterial;
      const prevBackground = scene.background;
      const prevShadowAuto = gl.shadowMap.autoUpdate;
      const dust = scene.getObjectByName('sunbeam_dust_motes');
      const prevDustVisible = dust ? dust.visible : false;

      if (dust) dust.visible = false;
      gl.shadowMap.autoUpdate = false;
      scene.background = p.farColor;
      scene.overrideMaterial = p.depthMat;

      gl.setRenderTarget(p.depthTarget);
      gl.clear();
      gl.render(scene, camera);

      scene.overrideMaterial = prevOverride;
      scene.background = prevBackground;
      gl.shadowMap.autoUpdate = prevShadowAuto;
      if (dust) dust.visible = prevDustVisible;
    }

    const runBlurPass = (
      input: THREE.Texture,
      output: THREE.WebGLRenderTarget,
      dirX: number,
      dirY: number,
      radius: number,
    ) => {
      const bm = p.blurMat.uniforms;
      bm.uTexture.value = input;
      bm.uTexelSize.value.set(1 / output.width, 1 / output.height);
      bm.uDirection.value.set(dirX, dirY);
      bm.uRadius.value = radius;
      gl.setRenderTarget(output);
      gl.clear();
      gl.render(p.blurScene, p.quadCam);
    };

    // 3. Half-resolution moderate blur pyramid
    if (needsMidBlur) {
      runBlurPass(p.sceneTarget.texture, p.midA, 1, 0, 1.6);
      runBlurPass(p.midA.texture, p.midB, 0, 1, 1.6);
      runBlurPass(p.midB.texture, p.midA, 1, 0, 2.4);
      runBlurPass(p.midA.texture, p.midB, 0, 1, 2.4);
    }

    // 4. Quarter-resolution thick myopia blur pyramid
    if (needsHeavyBlur) {
      runBlurPass(p.midB.texture, p.heavyA, 1, 0, 1.9);
      runBlurPass(p.heavyA.texture, p.heavyB, 0, 1, 1.9);
      runBlurPass(p.heavyB.texture, p.heavyA, 1, 0, 2.8);
      runBlurPass(p.heavyA.texture, p.heavyB, 0, 1, 2.8);
      runBlurPass(p.heavyB.texture, p.heavyA, 1, 0, 3.6);
      runBlurPass(p.heavyA.texture, p.heavyB, 0, 1, 3.6);
    }

    // 5. Composite sharp + blurred + optical lens effects cleanly to screen
    const cm = p.compositeMat.uniforms;
    cm.uColor.value = p.sceneTarget.texture;
    cm.uBlurMid.value = needsMidBlur ? p.midB.texture : p.sceneTarget.texture;
    cm.uBlurHeavy.value = needsHeavyBlur
      ? p.heavyB.texture
      : needsMidBlur
        ? p.midB.texture
        : p.sceneTarget.texture;
    cm.uDepth.value = p.depthTarget.texture;
    cm.uFocalNear.value = opt.focalNear;
    cm.uNearRange.value = Math.max(0.01, opt.nearRange);
    cm.uFocalFar.value = opt.focalFar;
    cm.uFarRange.value = Math.max(0.05, opt.farRange);
    cm.uNearBlur.value = opt.nearBlur;
    cm.uFarBlur.value = opt.farBlur;
    cm.uBlurSeverity.value = opt.blurSeverity;
    cm.uAberration.value = opt.aberration;
    cm.uScratchStrength.value = opt.scratchStrength;
    cm.uLensRimStrength.value = opt.lensRimStrength;
    cm.uTintColor.value.setRGB(opt.tintR, opt.tintG, opt.tintB);
    cm.uTintStrength.value = opt.tintStrength;
    cm.uVignette.value = opt.vignetteStrength;
    cm.uExposure.value = gl.toneMappingExposure;

    gl.setRenderTarget(prevTarget);
    gl.clear();
    gl.render(p.compScene, p.quadCam);
    gl.autoClear = prevAutoClear;
  }, 1);

  return null;
}
