import { create } from 'zustand';
import type { FocusInteraction, Interaction } from '../interactions/Interactable';

type ActiveMode = 'exploring' | 'focusing' | FocusInteraction['mode'] | 'returning';

interface ExperienceState {
  mode: 'loading' | ActiveMode | 'paused';
  resumeMode: ActiveMode;
  orbit: boolean;
  locked: boolean;
  lockFailed: boolean;
  ready: () => void;
  target: Interaction | null;
  active: FocusInteraction | null;
  interact: (target: Interaction | null) => void;
  finishFocus: () => void;
  finishReturn: () => void;
  leave: () => void;
  togglePause: () => void;
}

export const useExperience = create<ExperienceState>((set, get) => ({
  mode: 'loading',
  resumeMode: 'exploring',
  orbit: false,
  locked: false,
  lockFailed: false,
  ready: () => set(state => state.mode === 'loading' ? { mode: 'exploring' } : state),
  target: null,
  active: null,
  interact: target => {
    if (!target || get().mode !== 'exploring') return;
    if ('onInteract' in target) return target.onInteract();
    set({ mode: 'focusing', active: target, target: null });
  },
  finishFocus: () => set(state =>
    state.mode === 'focusing' && state.active ? { mode: state.active.mode } : state),
  leave: () => set(state => state.active && state.mode !== 'paused' ? { mode: 'returning' } : state),
  finishReturn: () => set(state =>
    state.mode === 'returning' ? { mode: 'exploring', active: null } : state),
  togglePause: () => set(state => {
    if (state.mode === 'loading') return state;
    if (state.mode === 'paused') return { mode: state.resumeMode };
    return { mode: 'paused', resumeMode: state.mode, target: null };
  }),
}));
