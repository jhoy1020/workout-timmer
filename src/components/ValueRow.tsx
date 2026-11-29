// A settings row with −/+ steppers (press and hold to repeat) and optional
// quick-pick chips. Used for both times (seconds) and counts.

import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, digits } from '../theme';
import { formatTime } from '../timeline';

interface Props {
  label: string;
  hint?: string;
  value: number;
  onChange: (update: (prev: number) => number) => void;
  kind: 'time' | 'count';
  min?: number;
  max?: number;
  presets?: number[];
  testID?: string;
}

function timeStep(v: number, dir: 1 | -1): number {
  const ref = dir === 1 ? v : v - 1;
  return ref < 60 ? 5 : ref < 300 ? 15 : 30;
}

function useHoldRepeat(fn: () => void) {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const timers = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>({});
  const stop = () => {
    if (timers.current.t) clearTimeout(timers.current.t);
    if (timers.current.i) clearInterval(timers.current.i);
    timers.current = {};
  };
  useEffect(() => stop, []);
  return {
    onPressIn: () => {
      fnRef.current();
      timers.current.t = setTimeout(() => {
        timers.current.i = setInterval(() => fnRef.current(), 90);
      }, 420);
    },
    onPressOut: stop,
  };
}

export default function ValueRow({ label, hint, value, onChange, kind, min = 0, max = 99 * 60, presets, testID }: Props) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const step = (dir: 1 | -1) => onChange((prev) => clamp(prev + dir * (kind === 'time' ? timeStep(prev, dir) : 1)));
  const minus = useHoldRepeat(() => step(-1));
  const plus = useHoldRepeat(() => step(1));
  const display = kind === 'time' ? (value === 0 ? 'Off' : formatTime(value)) : String(value);

  return (
    <View style={styles.row} testID={testID}>
      <View style={styles.top}>
        <View style={styles.labels}>
          <Text style={styles.label}>{label}</Text>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        </View>
        <View style={styles.stepper}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${label}`} style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]} {...minus}>
            <Text style={styles.btnText}>−</Text>
          </Pressable>
          <Text style={[styles.value, value === 0 && kind === 'time' && styles.valueOff]}>{display}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${label}`} style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]} {...plus}>
            <Text style={styles.btnText}>+</Text>
          </Pressable>
        </View>
      </View>
      {presets && presets.length > 0 ? (
        <View style={styles.chips}>
          {presets.map((p) => {
            const active = p === value;
            return (
              <Pressable key={p} onPress={() => onChange(() => clamp(p))} style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{kind === 'time' ? (p === 0 ? 'Off' : formatTime(p)) : p}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line, gap: 10 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  labels: { flex: 1, minWidth: 0 },
  label: { color: colors.text, fontSize: 16, fontWeight: '600' },
  hint: { color: colors.muted, fontSize: 12, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  btn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' },
  btnPressed: { backgroundColor: colors.line },
  btnText: { color: colors.text, fontSize: 24, lineHeight: 26, fontWeight: '500' },
  value: { ...digits, color: colors.text, fontSize: 22, minWidth: 74, textAlign: 'center' },
  valueOff: { color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: colors.line },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.muted, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  chipTextActive: { color: '#fff' },
});
