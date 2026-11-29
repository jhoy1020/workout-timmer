// Run with: npx tsx src/timeline.test.ts
import assert from 'node:assert/strict';
import { buildTimeline, formatTime, totalSeconds } from './timeline';
import { blankWorkout } from './storage';

const w = { ...blankWorkout(), prepare: 10, work: 60, rest: 10, rounds: 10, sets: 1, coolDown: 0 };
const t = buildTimeline(w);
assert.equal(t.filter((s) => s.kind === 'work').length, 10);
assert.equal(t.filter((s) => s.kind === 'rest').length, 9, 'no rest after the final round');
assert.equal(totalSeconds(w), 10 + 600 + 90);

const multi = { ...w, sets: 3, setRest: 60, coolDown: 30, exercises: ['A', 'B'] };
const m = buildTimeline(multi);
assert.equal(m.filter((s) => s.kind === 'setRest').length, 2);
assert.equal(m[m.length - 1].kind, 'coolDown');
assert.equal(m[1].label, 'A');
assert.equal(m[2].upNext, 'B');
assert.equal(m[3].label, 'B');

assert.equal(formatTime(75), '1:15');
assert.equal(formatTime(3725), '1:02:05');
console.log('timeline tests passed');
