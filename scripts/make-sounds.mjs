// Generates the cue sounds in assets/sounds/. Run: node scripts/make-sounds.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const RATE = 44100;

function wav(tones) {
  // tones: [{ f, ms, gap }]
  const samples = [];
  for (const { f, ms, gap = 0 } of tones) {
    const n = Math.floor((RATE * ms) / 1000);
    for (let i = 0; i < n; i++) {
      const attack = Math.min(1, i / (RATE * 0.005));
      const release = Math.min(1, (n - i) / (RATE * 0.03));
      const env = attack * release;
      const t = i / RATE;
      // Square-ish tone (fundamental + odd harmonics) cuts through gym noise better than a pure sine.
      const v = Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(6 * Math.PI * f * t) + 0.15 * Math.sin(10 * Math.PI * f * t);
      samples.push(0.55 * env * v);
    }
    for (let i = 0; i < Math.floor((RATE * gap) / 1000); i++) samples.push(0);
  }
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
  return buf;
}

mkdirSync('assets/sounds', { recursive: true });
writeFileSync('assets/sounds/tick.wav', wav([{ f: 880, ms: 140 }]));
writeFileSync('assets/sounds/go.wav', wav([{ f: 1320, ms: 550 }]));
writeFileSync('assets/sounds/rest.wav', wav([{ f: 660, ms: 180, gap: 70 }, { f: 520, ms: 320 }]));
writeFileSync('assets/sounds/done.wav', wav([{ f: 880, ms: 160, gap: 60 }, { f: 1100, ms: 160, gap: 60 }, { f: 1320, ms: 600 }]));
console.log('sounds written to assets/sounds');
