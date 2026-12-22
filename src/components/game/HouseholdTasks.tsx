import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../../store/gameStore';
import { useInteractionStore } from '../../store/interactionStore';
import { useSurvivalStore } from '../../store/survivalStore';
import { useTaskStore } from '../../store/taskStore';
import { useAIStore } from '../../store/aiStore';
import { familyAIEngine } from './ai/familyAIEngine';
import { soundEngine } from './soundEngine';

const INITIAL_TASK_DELAY = 35; // Generous calm period before first urgent task
const TASK_COOLDOWN_SECONDS = 48; // Real breathing room after completing/failing a task
const MAX_TASKS_PER_RUN = 3;

/**
 * Drives Mother's Urgent Household Tasks (Level 2) and AI-powered contextual hints (`H` key).
 * Enforces generous breathing room between tasks so they never stack back-to-back.
 */
export function HouseholdTasks() {
  const nextTaskTimerRef = useRef(INITIAL_TASK_DELAY);
  const taskIdxRef = useRef(0);
  const hintCooldownRef = useRef(0);
  const requestingHintRef = useRef(false);
  const prevActiveTaskRef = useRef<boolean>(false);

  useEffect(() => {
    const triggerMomHint = () => {
      const gamePhase = useGameStore.getState().gamePhase;
      const survival = useSurvivalStore.getState();
      if (gamePhase !== 'playing' || survival.outcome !== 'active') return;
      if (hintCooldownRef.current > 0 || requestingHintRef.current) return;

      hintCooldownRef.current = 12;
      requestingHintRef.current = true;
      useTaskStore.getState().setHintCooldown(12);
      useAIStore.getState().recordEvent('asked_mom_hint');
      soundEngine.playInspect();

      void familyAIEngine.requestMomHint().then((decision) => {
        requestingHintRef.current = false;
        if (useSurvivalStore.getState().outcome === 'active') {
          useSurvivalStore.getState().showCallout('MOM', decision.line);
        }
      });
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.code === 'KeyH') {
        triggerMomHint();
      }
    };

    const unsub = useInteractionStore.subscribe((state, prev) => {
      if (state.shuffleVersion !== prev.shuffleVersion) {
        nextTaskTimerRef.current = INITIAL_TASK_DELAY;
        taskIdxRef.current = 0;
        hintCooldownRef.current = 0;
        requestingHintRef.current = false;
        prevActiveTaskRef.current = false;
        useTaskStore.getState().resetTasks();
        useAIStore.getState().clearEvents();
      }
    });

    // Reset cooldown whenever a task finishes (completed OR failed) so tasks NEVER go back-to-back!
    const unsubTask = useTaskStore.subscribe((state) => {
      const hasTask = state.activeTask !== null;
      if (prevActiveTaskRef.current && !hasTask) {
        nextTaskTimerRef.current = TASK_COOLDOWN_SECONDS;
      }
      prevActiveTaskRef.current = hasTask;
    });

    window.addEventListener('keydown', handleKey);
    return () => {
      unsub();
      unsubTask();
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const currentLevel = useGameStore.getState().currentLevel;
    const gamePhase = useGameStore.getState().gamePhase;
    const survival = useSurvivalStore.getState();
    const taskStore = useTaskStore.getState();

    if (hintCooldownRef.current > 0) {
      hintCooldownRef.current = Math.max(0, hintCooldownRef.current - dt);
      taskStore.setHintCooldown(Math.ceil(hintCooldownRef.current));
    }

    if (currentLevel < 2 || gamePhase !== 'playing' || survival.outcome !== 'active') {
      soundEngine.setAmbientTaskSound(null);
      return;
    }

    if (taskStore.activeTask) {
      soundEngine.setAmbientTaskSound(
        taskStore.activeTask.id === 'turn_off_tap' ? 'tap' : 'stove',
      );
      const nextTime = Math.max(0, taskStore.activeTask.timeLeft - dt);
      taskStore.tickTaskTime(nextTime);
      if (nextTime <= 0) {
        taskStore.failActiveTask();
        soundEngine.setAmbientTaskSound(null);
        survival.adjustPatience(-12);
        useAIStore.getState().recordEvent('failed_urgent_task');
        survival.showCallout('MOM', "Really?! You couldn't even turn that off?!");
        soundEngine.playDecoyBonk();
        nextTaskTimerRef.current = TASK_COOLDOWN_SECONDS;
      }
      return;
    }

    soundEngine.setAmbientTaskSound(null);

    if (taskIdxRef.current >= MAX_TASKS_PER_RUN) return;

    nextTaskTimerRef.current -= dt;
    if (nextTaskTimerRef.current <= 0) {
      const isTap = taskIdxRef.current % 2 === 0;
      taskIdxRef.current += 1;

      if (isTap) {
        taskStore.startTask({
          id: 'turn_off_tap',
          title: 'Turn off the running bathroom tap!',
          timeLeft: 38,
          duration: 38,
          targetFixtureId: 'bathroom_faucet',
        });
        useAIStore.getState().recordEvent('task_tap_assigned');
        void familyAIEngine.requestScenarioDirectorLine('task_tap').then((d) => {
          if (useSurvivalStore.getState().outcome === 'active') {
            useSurvivalStore.getState().showCallout('MOM', d.line);
          }
        });
      } else {
        taskStore.startTask({
          id: 'turn_off_stove',
          title: 'Turn off the simmering kitchen stove!',
          timeLeft: 40,
          duration: 40,
          targetFixtureId: 'stove_switch',
        });
        useAIStore.getState().recordEvent('task_stove_assigned');
        void familyAIEngine.requestScenarioDirectorLine('task_stove').then((d) => {
          if (useSurvivalStore.getState().outcome === 'active') {
            useSurvivalStore.getState().showCallout('MOM', d.line);
          }
        });
      }
      soundEngine.playClockTick(true);
    }
  });

  return null;
}
