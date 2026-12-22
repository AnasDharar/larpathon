import { create } from 'zustand';

interface PhoneState {
  isOut: boolean;
  isClose: boolean;

  togglePhone: () => void;
  setClose: (close: boolean) => void;
  toggleClose: () => void;
  stowPhone: () => void;
}

export const usePhoneStore = create<PhoneState>((set) => ({
  isOut: false,
  isClose: false,

  togglePhone: () =>
    set((state) => ({
      isOut: !state.isOut,
      isClose: !state.isOut ? false : false,
    })),

  setClose: (isClose) => set({ isClose }),

  toggleClose: () =>
    set((state) => (state.isOut ? { isClose: !state.isClose } : state)),

  stowPhone: () => set({ isOut: false, isClose: false }),
}));
