// Saved workouts + settings, persisted on the device with AsyncStorage
// (localStorage on web).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, type Settings, type Workout } from './types';

const WORKOUTS_KEY = 'workoutTimer.workouts.v1';
const SETTINGS_KEY = 'workoutTimer.settings.v1';

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function blankWorkout(): Workout {
  return {
    id: newId(),
    name: 'New Workout',
    prepare: 10,
    work: 60,
    rest: 10,
    rounds: 10,
    sets: 1,
    setRest: 60,
    coolDown: 0,
    exercises: [],
    updatedAt: Date.now(),
  };
}

export const STARTER_WORKOUTS: Workout[] = [
  { ...blankWorkout(), id: 'starter-10x1', name: '10 × 1 min', work: 60, rest: 10, rounds: 10 },
  { ...blankWorkout(), id: 'starter-5x5', name: '5 × 5 min', work: 300, rest: 10, rounds: 5 },
  { ...blankWorkout(), id: 'starter-tabata', name: 'Tabata', work: 20, rest: 10, rounds: 8, sets: 4, setRest: 60, coolDown: 0 },
  {
    ...blankWorkout(),
    id: 'starter-circuit',
    name: 'Bodyweight Circuit',
    work: 45,
    rest: 15,
    rounds: 5,
    sets: 3,
    setRest: 90,
    coolDown: 120,
    exercises: ['Squats', 'Push-ups', 'Lunges', 'Plank', 'Burpees'],
  },
];

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable (private browsing etc.) — keep running in memory.
  }
}

export async function loadWorkouts(): Promise<Workout[]> {
  const saved = await readJson<Workout[]>(WORKOUTS_KEY);
  return saved ?? STARTER_WORKOUTS;
}

export const saveWorkouts = (list: Workout[]) => writeJson(WORKOUTS_KEY, list);

export async function loadSettings(): Promise<Settings> {
  const saved = await readJson<Partial<Settings>>(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(saved ?? {}) };
}

export const saveSettings = (s: Settings) => writeJson(SETTINGS_KEY, s);

// Quick Start: an unsaved workout. Its last-used values are remembered so it
// opens the way you left it.
const QUICK_KEY = 'workoutTimer.quick.v1';
export const QUICK_ID = 'quick-start';

export function defaultQuick(): Workout {
  return { ...blankWorkout(), id: QUICK_ID, name: 'Quick Start', work: 60, rest: 10, rounds: 10 };
}

export async function loadQuick(): Promise<Workout> {
  const saved = await readJson<Partial<Workout>>(QUICK_KEY);
  return { ...defaultQuick(), ...(saved ?? {}), id: QUICK_ID, name: 'Quick Start' };
}

export const saveQuick = (w: Workout) => writeJson(QUICK_KEY, w);
