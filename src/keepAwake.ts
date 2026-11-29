// Native (iOS / Android app): keep the screen on for as long as the app is open.
import { useEffect } from 'react';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

export function useKeepScreenOn(): void {
  useEffect(() => {
    activateKeepAwakeAsync('app').catch(() => {});
    return () => {
      deactivateKeepAwake('app').catch(() => {});
    };
  }, []);
}
