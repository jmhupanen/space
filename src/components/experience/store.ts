import { create } from 'zustand';

type ActiveMode = 'exploring' | 'focusing' | 'computer';

interface ExperienceState {
  mode: 'loading' | ActiveMode | 'paused';
  resumeMode: ActiveMode;
  orbit: boolean;
  locked: boolean;
  lockFailed: boolean;
  ready: () => void;
  focus: () => void;
  finishFocus: () => void;
  leave: () => void;
  togglePause: () => void;
}

export const useExperience = create<ExperienceState>((set) => ({
  mode: 'loading',
  resumeMode: 'exploring',
  orbit: false,
  locked: false,
  lockFailed: false,
  ready: () => set(state => state.mode === 'loading' ? { mode: 'exploring' } : state),
  focus: () => set(state => state.mode === 'exploring' ? { mode: 'focusing' } : state),
  finishFocus: () => set(state => state.mode === 'focusing' ? { mode: 'computer' } : state),
  leave: () => set(state =>
    state.mode === 'computer' || state.mode === 'focusing' ? { mode: 'exploring' } : state
  ),
  togglePause: () => set(state => {
    if (state.mode === 'loading') return state;
    if (state.mode === 'paused') return { mode: state.resumeMode };
    return { mode: 'paused', resumeMode: state.mode };
  }),
}));
