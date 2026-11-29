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

let players: Partial<Record<SoundName, AudioPlayer>> = {};
let prepared = false;

/** Call from a button press (browsers only allow audio after a tap). */
export async function prepareCues(): Promise<void> {
  if (prepared) return;
  prepared = true;
  try {
    // Play over the silent switch and duck (not stop) the user's music.
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers', shouldPlayInBackground: true });
  } catch {}
  (Object.keys(SOURCES) as SoundName[]).forEach((name) => {
    try {
      const p = createAudioPlayer(SOURCES[name]);
      p.volume = 1;
      players[name] = p;
    } catch {}
  });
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
