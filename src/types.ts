// Core data types for the interval timer.

export interface Workout {
  id: string;
  name: string;
  /** Countdown before the first work interval (seconds). */
  prepare: number;
  /** Length of each work interval (seconds). */
  work: number;
  /** Transition / rest between rounds (seconds). */
  rest: number;
  /** Work intervals per set. */
  rounds: number;
  /** How many times the whole block of rounds repeats. */
  sets: number;
  /** Longer rest between sets (seconds). */
  setRest: number;
  /** Cool down after the last work interval (seconds). */
  coolDown: number;
  /** Optional movement names, cycled across rounds (round 1 → first name, ...). */
  exercises: string[];
  updatedAt: number;
}

export type PhaseKind = 'prepare' | 'work' | 'rest' | 'setRest' | 'coolDown';

export interface Segment {
  kind: PhaseKind;
  /** Seconds. Always > 0. */
  duration: number;
  /** 1-based round within the set (0 for prepare / cool down). */
  round: number;
  /** 1-based set (0 for prepare / cool down). */
  set: number;
  /** What to show: "Work", "Burpees", "Rest", ... */
  label: string;
  /** Movement coming up in the next work interval, if named. */
  upNext?: string;
}

export interface Settings {
  sound: boolean;
  voice: boolean;
  vibrate: boolean;
  /** Beep on the last 3 seconds of every interval. */
  countdownBeeps: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  voice: true,
  vibrate: true,
  countdownBeeps: true,
};
