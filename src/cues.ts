// Audio / voice / vibration cues. Everything here fails silently so a
// missing capability never stops the timer.

import { Platform, Vibration } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import type { Settings } from './types';

type SoundName = 'tick' | 'go' | 'rest' | 'done';

const SOURCES: Record<SoundName, number> = {
  tick: require('../assets/sounds/tick.wav'),
  go: require('../assets/sounds/go.wav'),
  rest: require('../assets/sounds/rest.wav'),
  done: require('../assets/sounds/done.wav'),
};

const players: Partial<Record<SoundName, AudioPlayer>> = {};
let prepared = false;

/**
 * Call from a button press. Creates the players synchronously (so the first
 * beep of a workout is never lost), then sets the audio mode so cues mix with
 * whatever music is playing instead of pausing or lowering it.
 */
export function prepareCues(): void {
  if (prepared) return;
  (Object.keys(SOURCES) as SoundName[]).forEach((name) => {
    if (players[name]) return;
    try {
      const p = createAudioPlayer(SOURCES[name]);
      p.volume = 1;
      players[name] = p;
    } catch {}
  });
  prepared = (Object.keys(SOURCES) as SoundName[]).every((n) => players[n]);
  setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: true }).catch(() => {});
}

export function playSound(name: SoundName, settings: Settings): void {
  if (!settings.sound) return;
  const p = players[name];
  if (!p) return;
  try {
    p.seekTo(0).catch(() => {});
    p.play();
  } catch {}
}

export function speak(text: string, settings: Settings): void {
  if (!settings.voice || !text) return;
  try {
    Speech.stop();
    Speech.speak(text, { rate: Platform.OS === 'ios' ? 0.52 : 1.0 });
  } catch {}
}

export function buzz(kind: 'light' | 'strong', settings: Settings): void {
  if (!settings.vibrate) return;
  try {
    if (Platform.OS === 'web') {
      // Android Chrome supports this; iOS Safari ignores it.
      (globalThis.navigator as any)?.vibrate?.(kind === 'strong' ? [200, 80, 200] : 60);
    } else if (kind === 'strong') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => Vibration.vibrate(300));
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
  } catch {}
}

export function stopSpeech(): void {
  try {
    Speech.stop();
  } catch {}
}
