// Web / home-screen version of the cues (Metro picks this file over cues.ts on web).
//
// Beeps are generated with the Web Audio API instead of being played as media
// files. Browsers treat an <audio> file like music playback: iPhone pauses
// your music for it, and Android can take audio focus away from Spotify.
// Generated sound effects mix in on top of your music instead.
//
// On iPhone (iOS 17+), the page's audio session is also set to "ambient",
// which tells iOS to mix with other apps rather than interrupt them.
// Trade-off: like other ambient sounds, beeps follow the silent switch.

import { Platform } from 'react-native';
import type { Settings } from './types';

type SoundName = 'tick' | 'go' | 'rest' | 'done';

/** [frequency Hz (0 = pause), duration ms] — same tones as assets/sounds/*.wav. */
const PATTERNS: Record<SoundName, [number, number][]> = {
  tick: [[880, 140]],
  go: [[1320, 550]],
  rest: [[660, 180], [0, 70], [520, 320]],
  done: [[880, 160], [0, 60], [1100, 160], [0, 60], [1320, 600]],
};

const VOLUME = 0.5;

let ctx: AudioContext | null = null;
let wave: PeriodicWave | null = null;

function setAmbientSession(): void {
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
  } catch {}
}

// Set it before anything plays.
if (typeof navigator !== 'undefined') setAmbientSession();

/** Call from a button press (browsers only allow audio after a tap). */
export function prepareCues(): void {
  setAmbientSession();
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
      // Fundamental + odd harmonics: cuts through gym noise better than a pure sine.
      wave = ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, 0, 0.3, 0, 0.15]));
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch {}
}

export function playSound(name: SoundName, settings: Settings): void {
  if (!settings.sound || !ctx) return;
  try {
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    let t = ctx.currentTime + 0.01;
    for (const [freq, ms] of PATTERNS[name]) {
      const dur = ms / 1000;
      if (freq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        if (wave) osc.setPeriodicWave(wave);
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(VOLUME, t + 0.005);
        gain.gain.setValueAtTime(VOLUME, t + Math.max(0.005, dur - 0.03));
        gain.gain.linearRampToValueAtTime(0, t + dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      }
      t += dur;
    }
  } catch {}
}

export function speak(text: string, settings: Settings): void {
  if (!settings.voice || !text) return;
  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1;
    synth.speak(u);
  } catch {}
}

export function buzz(kind: 'light' | 'strong', settings: Settings): void {
  if (!settings.vibrate || Platform.OS !== 'web') return;
  try {
    // Android Chrome supports this; iOS Safari ignores it.
    navigator.vibrate?.(kind === 'strong' ? [200, 80, 200] : 60);
  } catch {}
}

export function stopSpeech(): void {
  try {
    window.speechSynthesis?.cancel();
  } catch {}
}
