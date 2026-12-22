import { create } from 'zustand';

export type UrgentTaskId = 'turn_off_tap' | 'turn_off_stove';

export interface ActiveTask {
  id: UrgentTaskId;
  title: string;
  timeLeft: number;
  duration: number;
  targetFixtureId: 'bathroom_faucet' | 'stove_switch';
}

interface TaskState {
  activeTask: ActiveTask | null;
  hintCooldown: number;
  tasksCompleted: number;
  tasksFailed: number;

  startTask: (task: ActiveTask) => void;
  tickTaskTime: (timeLeft: number) => void;
  completeActiveTask: () => void;
  failActiveTask: () => void;
  setHintCooldown: (seconds: number) => void;
  resetTasks: () => void;
}

export const useTaskStore = create<TaskState>((set) => ({
  activeTask: null,
  hintCooldown: 0,
  tasksCompleted: 0,
  tasksFailed: 0,

  startTask: (task) => set({ activeTask: task }),

  tickTaskTime: (timeLeft) =>
    set((state) =>
      state.activeTask ? { activeTask: { ...state.activeTask, timeLeft } } : state,
    ),

  completeActiveTask: () =>
    set((state) => ({
      activeTask: null,
      tasksCompleted: state.tasksCompleted + 1,
    })),

  failActiveTask: () =>
    set((state) => ({
      activeTask: null,
      tasksFailed: state.tasksFailed + 1,
    })),

  setHintCooldown: (seconds) => set({ hintCooldown: Math.max(0, seconds) }),

  resetTasks: () =>
    set({
      activeTask: null,
      hintCooldown: 0,
      tasksCompleted: 0,
      tasksFailed: 0,
    }),
}));
