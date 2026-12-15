import type { MalaysiaState } from '../types.js';

export const GROUP_A = ['Kedah', 'Kelantan', 'Terengganu'] as const;

export const STATES: MalaysiaState[] = [
  { name: 'Putrajaya', label: 'W.P. Putrajaya', group: 'B' },
  { name: 'Kuala Lumpur', label: 'W.P. Kuala Lumpur', group: 'B' },
  { name: 'Labuan', label: 'W.P. Labuan', group: 'B' },
  { name: 'Selangor', label: 'Selangor', group: 'B' },
  { name: 'Johor', label: 'Johor', group: 'B' },
  { name: 'Pulau Pinang', label: 'Pulau Pinang', group: 'B' },
  { name: 'Perak', label: 'Perak', group: 'B' },
  { name: 'Negeri Sembilan', label: 'Negeri Sembilan', group: 'B' },
  { name: 'Melaka', label: 'Melaka', group: 'B' },
  { name: 'Pahang', label: 'Pahang', group: 'B' },
  { name: 'Perlis', label: 'Perlis', group: 'B' },
  { name: 'Sabah', label: 'Sabah', group: 'B' },
  { name: 'Sarawak', label: 'Sarawak', group: 'B' },
  { name: 'Kedah', label: 'Kedah', group: 'A' },
  { name: 'Kelantan', label: 'Kelantan', group: 'A' },
  { name: 'Terengganu', label: 'Terengganu', group: 'A' },
];

export const DEFAULT_STATE = 'Putrajaya';

export function isValidState(name: string): boolean {
  return STATES.some((s) => s.name === name);
}

export function groupOf(state: string): 'A' | 'B' {
  return (GROUP_A as readonly string[]).includes(state) ? 'A' : 'B';
}

/** JS getDay() values (0 = Sunday) that are weekend days in a state. */
export function weekendDays(state: string): number[] {
  return groupOf(state) === 'A' ? [5, 6] : [0, 6];
}

export function weekendLabel(state: string): string {
  return groupOf(state) === 'A' ? 'Fri–Sat' : 'Sat–Sun';
}
