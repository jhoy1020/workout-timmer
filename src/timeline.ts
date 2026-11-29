// Turns a Workout into the flat list of timed segments the runner plays.
// Pure functions — no React, easy to test.

import type { PhaseKind, Segment, Workout } from './types';

export const PHASE_NAMES: Record<PhaseKind, string> = {
  prepare: 'Get Ready',
  work: 'Work',
  rest: 'Rest',
  setRest: 'Set Rest',
  coolDown: 'Cool Down',
};

function exerciseFor(w: Workout, round: number): string | undefined {
  const names = w.exercises.map((e) => e.trim()).filter(Boolean);
  if (names.length === 0) return undefined;
  return names[(round - 1) % names.length];
}

export function buildTimeline(w: Workout): Segment[] {
  const out: Segment[] = [];
  const rounds = Math.max(1, Math.floor(w.rounds));
  const sets = Math.max(1, Math.floor(w.sets));

  if (w.prepare > 0) {
    out.push({ kind: 'prepare', duration: w.prepare, round: 0, set: 0, label: PHASE_NAMES.prepare, upNext: exerciseFor(w, 1) });
  }

  for (let set = 1; set <= sets; set++) {
    for (let round = 1; round <= rounds; round++) {
      if (w.work > 0) {
        out.push({ kind: 'work', duration: w.work, round, set, label: exerciseFor(w, round) ?? PHASE_NAMES.work });
      }
      const lastRound = round === rounds;
      if (!lastRound && w.rest > 0) {
        out.push({ kind: 'rest', duration: w.rest, round, set, label: PHASE_NAMES.rest, upNext: exerciseFor(w, round + 1) });
      }
    }
    if (set < sets && w.setRest > 0) {
      out.push({ kind: 'setRest', duration: w.setRest, round: rounds, set, label: PHASE_NAMES.setRest, upNext: exerciseFor(w, 1) });
    }
  }

  if (w.coolDown > 0) {
    out.push({ kind: 'coolDown', duration: w.coolDown, round: 0, set: 0, label: PHASE_NAMES.coolDown });
  }
  return out;
}

export function totalSeconds(w: Workout): number {
  return buildTimeline(w).reduce((s, seg) => s + seg.duration, 0);
}

/** 75 → "1:15", 3725 → "1:02:05". */
export function formatTime(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const ss = sec.toString().padStart(2, '0');
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${ss}`;
  return `${m}:${ss}`;
}

/** Short human summary, e.g. "10 × 1:00 · 0:10 rest". */
export function summarize(w: Workout): string {
  const parts = [`${w.rounds} × ${formatTime(w.work)}`];
  if (w.rest > 0) parts.push(`${formatTime(w.rest)} rest`);
  if (w.sets > 1) parts.push(`${w.sets} sets`);
  return parts.join(' · ');
}
