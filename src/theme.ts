import { Platform } from 'react-native';
import type { PhaseKind } from './types';

export const colors = {
  bg: '#0D0F12',
  surface: '#171A1F',
  surface2: '#22262D',
  line: '#2C313A',
  text: '#F3F5F8',
  muted: '#8C95A3',
  accent: '#FF5A36',
  danger: '#FF4D4F',
};

/** Background + foreground for each phase on the run screen. */
export const phaseColors: Record<PhaseKind, { bg: string; fg: string; soft: string }> = {
  prepare: { bg: '#F2B705', fg: '#1A1400', soft: 'rgba(26,20,0,0.18)' },
  work: { bg: '#FF5A36', fg: '#FFFFFF', soft: 'rgba(255,255,255,0.22)' },
  rest: { bg: '#18C37A', fg: '#04170E', soft: 'rgba(4,23,14,0.18)' },
  setRest: { bg: '#3B82F6', fg: '#FFFFFF', soft: 'rgba(255,255,255,0.22)' },
  coolDown: { bg: '#8B6CFF', fg: '#FFFFFF', soft: 'rgba(255,255,255,0.22)' },
};

export const digits = {
  fontVariant: ['tabular-nums' as const],
  fontWeight: '700' as const,
  ...(Platform.OS === 'web' ? { fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' } : {}),
};
