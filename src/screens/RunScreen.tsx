import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import Icon from '../components/Icon';
import { buzz, playSound, speak, stopSpeech } from '../cues';
import { colors, digits, phaseColors } from '../theme';
import { buildTimeline, formatTime, PHASE_NAMES } from '../timeline';
import type { Segment, Settings, Workout } from '../types';
import { useIntervalTimer } from '../useIntervalTimer';

interface Props {
  workout: Workout;
  settings: Settings;
  onSettings: (s: Settings) => void;
  onExit: () => void;
}

function announce(seg: Segment): string {
  switch (seg.kind) {
    case 'prepare':
      return seg.upNext ? `Get ready. First up, ${seg.upNext}` : 'Get ready';
    case 'work':
      return seg.label === PHASE_NAMES.work ? 'Work' : seg.label;
    case 'rest':
      return seg.upNext ? `Rest. Next, ${seg.upNext}` : 'Rest';
    case 'setRest':
      return `Set ${seg.set} complete. Rest`;
    case 'coolDown':
      return 'Cool down';
  }
}

export default function RunScreen({ workout, settings, onSettings, onExit }: Props) {
  // Keep the screen on for the whole workout (browsers may refuse — that's fine).
  useEffect(() => {
    activateKeepAwakeAsync('run').catch(() => {});
    return () => {
      deactivateKeepAwake('run').catch(() => {});
    };
  }, []);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const segments = useMemo(() => buildTimeline(workout), [workout]);
  const [confirmExit, setConfirmExit] = useState(false);

  const t = useIntervalTimer(segments, {
    onSegmentStart: (seg) => {
      playSound(seg.kind === 'work' ? 'go' : 'rest', settings);
      speak(announce(seg), settings);
      buzz('strong', settings);
    },
    onCountdown: () => {
      if (settings.countdownBeeps) playSound('tick', settings);
      buzz('light', settings);
    },
    onHalfway: () => speak('Halfway', settings),
    onDone: () => {
      playSound('done', settings);
      speak('Workout complete. Nice work.', settings);
      buzz('strong', settings);
    },
  });

  // Start as soon as the screen opens (the tap that opened it unlocks audio).
  useEffect(() => {
    t.start();
    return () => stopSpeech();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const seg = t.segment;
  const done = t.status === 'done';
  const paused = t.status === 'paused';
  const palette = done || !seg ? { bg: colors.bg, fg: colors.text, soft: 'rgba(255,255,255,0.15)' } : phaseColors[seg.kind];
  const secs = Math.ceil(t.remainingMs / 1000);
  const bigSize = Math.min(width * 0.3, height * 0.17, 190);
  const segProgress = seg ? 1 - t.remainingMs / (seg.duration * 1000) : 1;
  const showMovement = seg && seg.kind === 'work' && seg.label !== PHASE_NAMES.work;

  const requestExit = () => {
    if (done || t.status === 'ready') return onExit();
    t.pause();
    setConfirmExit(true);
  };

  if (done) {
    const workCount = segments.filter((s) => s.kind === 'work').length;
    return (
      <View style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
        <StatusBar style="light" />
        <View style={styles.doneBody}>
          <Text style={styles.doneKicker}>Workout complete</Text>
          <Text style={[styles.doneTime, { fontSize: bigSize * 0.75 }]}>{formatTime(t.total)}</Text>
          <Text style={styles.doneMeta}>
            {workout.name} · {workCount} intervals{workout.sets > 1 ? ` · ${workout.sets} sets` : ''}
          </Text>
        </View>
        <View style={styles.doneActions}>
          <Pressable style={[styles.doneBtn, { backgroundColor: colors.surface2 }]} onPress={() => t.start()} testID="again">
            <Text style={styles.doneBtnText}>Again</Text>
          </Pressable>
          <Pressable style={[styles.doneBtn, { backgroundColor: colors.accent }]} onPress={onExit} testID="finish">
            <Text style={styles.doneBtnText}>Done</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
      <StatusBar style={palette.fg === '#FFFFFF' ? 'light' : 'dark'} />
      <View style={styles.topBar}>
        <Pressable onPress={requestExit} hitSlop={12} style={[styles.roundBtnSm, { backgroundColor: palette.soft }]} accessibilityLabel="End workout" testID="exit">
          <Icon name="close" size={16} color={palette.fg} />
        </Pressable>
        <Text style={[styles.topTitle, { color: palette.fg }]} numberOfLines={1}>
          {workout.name}
        </Text>
        <Pressable
          onPress={() => onSettings({ ...settings, sound: !settings.sound, voice: !settings.sound })}
          hitSlop={12}
          style={[styles.pill, { backgroundColor: palette.soft }]}
          accessibilityLabel={settings.sound ? 'Mute' : 'Unmute'}
        >
          <Text style={[styles.pillText, { color: palette.fg }]}>{settings.sound ? 'Sound on' : 'Muted'}</Text>
        </Pressable>
      </View>

      <Pressable style={styles.center} onPress={t.toggle} accessibilityLabel={paused ? 'Resume' : 'Pause'} testID="timer-face">
        <Text style={[styles.phase, { color: palette.fg }]}>{paused ? 'Paused' : seg ? PHASE_NAMES[seg.kind] : ''}</Text>
        {showMovement ? (
          <Text style={[styles.movement, { color: palette.fg }]} numberOfLines={2}>
            {seg!.label}
          </Text>
        ) : null}
        <Text style={[styles.big, { color: palette.fg, fontSize: bigSize, lineHeight: bigSize * 1.08, opacity: paused ? 0.55 : 1 }]} testID="time">
          {formatTime(secs)}
        </Text>
        {seg && seg.round > 0 ? (
          <Text style={[styles.roundInfo, { color: palette.fg }]}>
            Round {seg.round} of {workout.rounds}
            {workout.sets > 1 ? `  ·  Set ${seg.set} of ${workout.sets}` : ''}
          </Text>
        ) : null}
        <View style={[styles.bar, { backgroundColor: palette.soft }]}>
          <View style={[styles.barFill, { backgroundColor: palette.fg, width: `${Math.min(100, Math.max(0, segProgress * 100))}%` }]} />
        </View>
        <Text style={[styles.next, { color: palette.fg }]} numberOfLines={1}>
          {t.nextSegment ? `Next  ${t.nextSegment.label}  ${formatTime(t.nextSegment.duration)}` : 'Last interval'}
        </Text>
      </Pressable>

      <View style={styles.controls}>
        <Pressable onPress={t.prev} style={[styles.roundBtn, { backgroundColor: palette.soft }]} accessibilityLabel="Previous" testID="prev">
          <Icon name="prev" size={20} color={palette.fg} />
        </Pressable>
        <Pressable onPress={t.toggle} style={[styles.mainBtn, { backgroundColor: palette.fg }]} accessibilityLabel={paused ? 'Resume' : 'Pause'} testID="toggle">
          <Icon name={paused ? 'play' : 'pause'} size={30} color={palette.bg} />
        </Pressable>
        <Pressable onPress={t.next} style={[styles.roundBtn, { backgroundColor: palette.soft }]} accessibilityLabel="Skip" testID="next">
          <Icon name="next" size={20} color={palette.fg} />
        </Pressable>
      </View>

      <View style={styles.totals}>
        <View style={styles.totalCol}>
          <Text style={[styles.totalLabel, { color: palette.fg }]}>Elapsed</Text>
          <Text style={[styles.totalNum, { color: palette.fg }]}>{formatTime(t.elapsedTotal)}</Text>
        </View>
        <View style={[styles.totalCol, { alignItems: 'flex-end' }]}>
          <Text style={[styles.totalLabel, { color: palette.fg }]}>Remaining</Text>
          <Text style={[styles.totalNum, { color: palette.fg }]}>{formatTime(t.total - t.elapsedTotal)}</Text>
        </View>
      </View>

      {confirmExit ? (
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>End workout?</Text>
            <Text style={styles.sheetText}>The timer is paused. You can pick up where you left off.</Text>
            <View style={styles.sheetActions}>
              <Pressable
                style={[styles.doneBtn, { backgroundColor: colors.surface2 }]}
                onPress={() => {
                  setConfirmExit(false);
                  t.resume();
                }}
              >
                <Text style={styles.doneBtnText}>Keep going</Text>
              </Pressable>
              <Pressable style={[styles.doneBtn, { backgroundColor: colors.danger }]} onPress={onExit} testID="confirm-exit">
                <Text style={styles.doneBtnText}>End</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  topTitle: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '700', opacity: 0.9 },
  roundBtnSm: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  pill: { paddingHorizontal: 12, height: 32, borderRadius: 16, justifyContent: 'center' },
  pillText: { fontSize: 13, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  phase: { fontSize: 26, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 3 },
  movement: { fontSize: 30, fontWeight: '800', textAlign: 'center' },
  big: { ...digits, fontWeight: '800', letterSpacing: -2 },
  roundInfo: { fontSize: 18, fontWeight: '700', opacity: 0.9, fontVariant: ['tabular-nums'] },
  bar: { width: '86%', maxWidth: 420, height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 18 },
  barFill: { height: '100%', borderRadius: 3 },
  next: { fontSize: 15, fontWeight: '600', opacity: 0.8, marginTop: 10, fontVariant: ['tabular-nums'] },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, marginBottom: 22 },
  roundBtn: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  mainBtn: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  totals: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', maxWidth: 560, alignSelf: 'center' },
  totalCol: { gap: 2 },
  totalLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.2, opacity: 0.75 },
  totalNum: { ...digits, fontSize: 20 },
  doneBody: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  doneKicker: { color: colors.accent, fontSize: 16, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 2 },
  doneTime: { ...digits, color: colors.text },
  doneMeta: { color: colors.muted, fontSize: 15, textAlign: 'center' },
  doneActions: { flexDirection: 'row', gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  doneBtn: { flex: 1, borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  doneBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end', padding: 16 },
  sheet: { backgroundColor: colors.surface, borderRadius: 20, padding: 20, gap: 10, width: '100%', maxWidth: 560, alignSelf: 'center' },
  sheetTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  sheetText: { color: colors.muted, fontSize: 15 },
  sheetActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
});
