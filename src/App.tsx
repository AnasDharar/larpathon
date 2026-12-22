import { useEffect } from 'react';
import { GameCanvas } from './components/game/GameCanvas';
import { StartScreen } from './components/ui/StartScreen';
import { PauseOverlay } from './components/ui/PauseOverlay';
import { ControlsHint } from './components/ui/ControlsHint';
import { Crosshair } from './components/ui/Crosshair';
import { InteractionPrompt } from './components/ui/InteractionPrompt';
import { InspectionPanel } from './components/ui/InspectionPanel';
import { GlassesSwitcher } from './components/ui/GlassesSwitcher';
import { SpectacleFrameOverlay } from './components/ui/SpectacleFrameOverlay';
import { SurvivalHud } from './components/ui/SurvivalHud';
import { GameOverOverlay } from './components/ui/GameOverOverlay';
import { DateHud } from './components/date/DateHud';
import { CutsceneOverlay } from './components/ui/CutsceneOverlay';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { BadgeToast } from './components/ui/BadgeToast';
import { useGameStore } from './store/gameStore';
import { useInteractionStore } from './store/interactionStore';
import { useSurvivalStore } from './store/survivalStore';
import { useVisionStore } from './store/visionStore';
import { soundEngine } from './components/game/soundEngine';
import type { EquippableSpectacleId } from './components/game/spectacles';

export default function App() {
  // Keyboard shortcuts: spectacles switching (1/2/3), audio mute (M), & dev ceiling toggle (C)
  useEffect(() => {
    const tryEquip = (id: EquippableSpectacleId, label: string) => {
      const vision = useVisionStore.getState();
      if (!vision.unlockedIds.includes(id)) return;
      if (vision.equippedId === id) return;
      vision.equipSpectacle(id);
      soundEngine.playEquip(id === 'actual_spectacles');

      // Remove the spectacles from hand when putting them on your face!
      const interaction = useInteractionStore.getState();
      if (id !== 'none' && interaction.heldItemId === id) {
        interaction.setHeldItemId(null);
        interaction.setIsInspecting(false);
      } else if (id !== 'none' && interaction.isInspecting) {
        interaction.setIsInspecting(false);
      }
      interaction.setToastMessage(label);
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;

      if (e.code === 'KeyM') {
        useSurvivalStore.getState().toggleMute();
        return;
      }

      if (useGameStore.getState().gamePhase === 'playing') {
        if (e.code === 'Digit1' || e.code === 'Numpad1') {
          tryEquip('none', 'Spectacles removed');
        }
        if (e.code === 'Digit2' || e.code === 'Numpad2') {
          tryEquip('old_spectacles', 'Wearing Old Backup Pair');
        }
        if (e.code === 'Digit3' || e.code === 'Numpad3') {
          tryEquip('actual_spectacles', 'Wearing Your Glasses — Crystal clear!');
        }
      }

      if (import.meta.env.DEV && e.code === 'KeyC') {
        useGameStore.getState().toggleCeiling();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <main className="game-root">
      <GameCanvas />
      <SpectacleFrameOverlay />
      <SurvivalHud />
      <Crosshair />
      <InteractionPrompt />
      <InspectionPanel />
      <GameOverOverlay />
      <DateHud />
      <CutsceneOverlay />
      <GlassesSwitcher />
      <StartScreen />
      <PauseOverlay />
      <ControlsHint />
      <BadgeToast />
      <LoadingScreen />
    </main>
  );
}
