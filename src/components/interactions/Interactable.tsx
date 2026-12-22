import type { ReactNode } from 'react';
import type { Object3D } from 'three';

export interface FocusInteraction {
  prompt: string;
  exitLabel: string;
  mode: 'computer' | 'interacting';
  setView: (view: Object3D, aspect: number) => void;
}

export type Interaction = FocusInteraction | { prompt: string; onInteract: () => void };

export default function Interactable({ interaction, children }: {
  interaction: Interaction;
  children: ReactNode;
}) {
  return <group userData={{ interaction }}>{children}</group>;
}
