// Quick Start: set work / rest / rounds and go — nothing to save.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from './Icon';
import ValueRow from './ValueRow';
import { colors, digits } from '../theme';
import { formatTime, totalSeconds } from '../timeline';
import type { Workout } from '../types';

interface Props {
  value: Workout;
  onChange: (w: Workout) => void;
  onStart: (w: Workout) => void;
  onSave: (w: Workout) => void;
}

export default function QuickStart({ value, onChange, onStart, onSave }: Props) {
  const field = (key: 'work' | 'rest' | 'rounds') => (update: (prev: number) => number) => onChange({ ...value, [key]: update(value[key]) });

  return (
    <View style={styles.card} testID="quick-start">
      <View style={styles.head}>
        <Text style={styles.title}>Quick Start</Text>
        <Text style={styles.total}>{formatTime(totalSeconds(value))} total</Text>
      </View>
      <ValueRow label="Work" kind="time" min={5} value={value.work} onChange={field('work')} presets={[30, 60, 300, 600]} testID="quick-work" />
      <ValueRow label="Rest" hint="Transition" kind="time" value={value.rest} onChange={field('rest')} presets={[0, 5, 10, 15]} testID="quick-rest" />
      <ValueRow label="Rounds" kind="count" min={1} max={99} value={value.rounds} onChange={field('rounds')} testID="quick-rounds" />
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.start, pressed && { opacity: 0.85 }]}
          onPress={() => onStart(value)}
          accessibilityRole="button"
          testID="quick-go"
        >
          <Icon name="play" size={16} color="#fff" />
          <Text style={styles.startText}>Start</Text>
        </Pressable>
        <Pressable onPress={() => onSave(value)} hitSlop={8} style={styles.save} testID="quick-save">
          <Text style={styles.saveText}>Save as workout</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 16, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, marginBottom: 24 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  title: { color: colors.text, fontSize: 18, fontWeight: '800' },
  total: { ...digits, color: colors.accent, fontSize: 13, fontWeight: '600' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 14 },
  start: { flex: 1, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent, borderRadius: 14, paddingVertical: 14 },
  startText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  save: { paddingVertical: 8 },
  saveText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
});
