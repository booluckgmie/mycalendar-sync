export type Category = 'public' | 'school' | 'kpm-extra' | 'leave' | 'petronas' | 'personal';
export type TemplateId = 'nordic' | 'heritage' | 'monochrome' | 'botanical';
export type SyncTarget = 'google' | 'outlook' | 'office365';
export type ThemeMode = 'system' | 'light' | 'dark';
export type ViewMode = 'interactive' | 'planner' | 'print';

export interface CalEvent {
  id: string;
  title: string;
  /** ISO date YYYY-MM-DD (inclusive) */
  start: string;
  /** ISO date YYYY-MM-DD (inclusive) */
  end: string;
  cat: Category;
  states: 'ALL' | string[];
  note: string;
}

export interface MalaysiaState {
  name: string;
  label: string;
  group: 'A' | 'B';
}

export type CategoryToggles = Record<Category, boolean>;
