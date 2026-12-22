import { ContactShadows } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { Bedroom } from '../environment/Bedroom';
import { Hallway } from '../environment/Hallway';
import { Bathroom } from '../environment/Bathroom';
import { LivingKitchen } from '../environment/LivingKitchen';
import { OutsideYard } from '../environment/OutsideYard';
import { BedroomItems } from '../environment/Interactables/BedroomItems';
import { BrotherNPC } from '../npc/BrotherNPC';
import { MotherNPC } from '../npc/MotherNPC';
import { ImpactParticles } from './ImpactParticles';
import { CameraController } from '../player/CameraController';
import { InteractionSystem } from '../player/InteractionSystem';
import { PlayerController } from '../player/PlayerController';
import { FirstPersonHand } from '../player/FirstPersonHand';
import { DateScene } from '../date/DateScene';
import { CutsceneScene } from '../date/CutsceneScene';
import { MyopiaPostProcess } from './MyopiaPostProcess';
import { SurvivalDirector } from './SurvivalDirector';
import { HouseholdTasks } from './HouseholdTasks';
import { useGameStore } from '../../store/gameStore';
import { useDateStore } from '../../store/dateStore';
import { useCutsceneStore } from '../../store/cutsceneStore';
import { ROOM_CONFIG } from './GameConfig';

/**
 * Core 3D game scene: warm cozy lighting, baked contact shadows,
 * Rapier physics world, bedroom environment, and first-person player.
 */
export function GameScene() {
  const currentLevel = useGameStore((s) => s.currentLevel);
  const dateStage = useDateStore((s) => s.stage);
  const activeCutscene = useCutsceneStore((s) => s.activeCutscene);

  // Storymode 3D cutscenes render cleanly through the live camera
  if (activeCutscene) {
    return <CutsceneScene />;
  }

  // During the Blind Date sequence, render the live 3D Bike Ride / Brew & Bloom Café
  // straight through the player's REAL myopia blur & spectacle frame overlay!
  if (dateStage !== 'inactive') {
    return (
      <>
        <DateScene />
        <MyopiaPostProcess />
      </>
    );
  }

  return (
    <>
      {/* Warm sky backdrop visible beyond room openings */}
      <color attach="background" args={['#E9DFCE']} />

      {/* Warm bounce lighting so shadowed corners stay soft and inviting */}
      <ambientLight intensity={0.28} color="#FFF4E3" />
      <hemisphereLight args={['#FFF2D8', '#8C6C50', 0.92]} />

      {/* Primary directional afternoon sun angled cleanly through the North window */}
      <directionalLight
        position={[1.8, 5.2, -9.0]}
        intensity={2.2}
        color="#FFE9C2"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5.5}
        shadow-camera-right={5.5}
        shadow-camera-top={5.5}
        shadow-camera-bottom={-5.5}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />

      {/* Soft non-shadow-casting warm ceiling pendant fill light */}
      <pointLight
        position={[0.25, ROOM_CONFIG.height - 0.92, -0.05]}
        color="#FFE0AE"
        intensity={5.5}
        distance={10}
        decay={2}
      />

      {/* Subtle warm bedside table lamp accent */}
      <pointLight
        position={[-3.5, 1.05, -2.9]}
        color="#FFCF87"
        intensity={1.6}
        distance={3.6}
        decay={2}
      />

      {/* Subtle warm desk lamp accent */}
      <pointLight
        position={[-3.35, 1.15, 1.0]}
        color="#FFD89B"
        intensity={1.2}
        distance={3.0}
        decay={2}
      />

      {/* Static baked contact shadows (frames=1 = zero per-frame GPU overhead!) */}
      <ContactShadows
        position={[0, 0.004, 0]}
        opacity={0.32}
        scale={10}
        blur={2.1}
        far={2.4}
        frames={1}
        resolution={256}
        color="#3D2A1B"
      />

      {/* Camera look controller (pointer lock) */}
      <CameraController />

      {/* Rapier physics simulation with variable step matched to render frames */}
      <Physics gravity={[0, -22, 0]} timeStep="vary">
        <Bedroom />
        {currentLevel >= 2 && <Hallway />}
        {currentLevel >= 2 && <Bathroom />}
        {currentLevel >= 2 && <LivingKitchen />}
        {currentLevel >= 2 && <OutsideYard />}
        <BedroomItems />
        <BrotherNPC />
        <MotherNPC />
        <PlayerController />
        <InteractionSystem />
      </Physics>

      {/* Pooled low-poly dust & comic impact star bursts */}
      <ImpactParticles />

      {/* Stylized first-person right hand + interactive smartphone (`P`) */}
      <FirstPersonHand />

      {/* Survival loop director & Mother's urgent household tasks */}
      <SurvivalDirector />
      <HouseholdTasks />

      {/* Depth-aware myopia blur & optical lens post-processing */}
      <MyopiaPostProcess />
    </>
  );
}
