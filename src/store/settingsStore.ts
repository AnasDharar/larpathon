import { create } from 'zustand';

const SETTINGS_KEY = 'blind_search_settings_v1';

interface SavedSettings {
  mouseSensitivity: number; // multiplier 0.4..2.0
  blurScale: number; // accessibility multiplier 0.5..1.35
}

function loadSettings(): SavedSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { mouseSensitivity: 1.0, blurScale: 1.0 };
    const parsed = JSON.parse(raw) as Partial<SavedSettings>;
    return {
      mouseSensitivity:
        typeof parsed.mouseSensitivity === 'number'
          ? Math.max(0.4, Math.min(2.0, parsed.mouseSensitivity))
          : 1.0,
      blurScale:
        typeof parsed.blurScale === 'number'
          ? Math.max(0.5, Math.min(1.35, parsed.blurScale))
          : 1.0,
    };
  } catch {
    return { mouseSensitivity: 1.0, blurScale: 1.0 };
  }
}

function saveSettings(s: SavedSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore storage errors
  }
}

interface SettingsState extends SavedSettings {
  setMouseSensitivity: (v: number) => void;
  setBlurScale: (v: number) => void;
}

const initial = typeof window !== 'undefined' ? loadSettings() : { mouseSensitivity: 1.0, blurScale: 1.0 };

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...initial,

  setMouseSensitivity: (v) => {
    const next = Math.max(0.4, Math.min(2.0, v));
    set({ mouseSensitivity: next });
    saveSettings({ mouseSensitivity: next, blurScale: get().blurScale });
  },

  setBlurScale: (v) => {
    const next = Math.max(0.5, Math.min(1.35, v));
    set({ blurScale: next });
    saveSettings({ mouseSensitivity: get().mouseSensitivity, blurScale: next });
  },
}));
