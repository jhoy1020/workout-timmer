import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ValueRow from '../components/ValueRow';
import { colors, digits } from '../theme';
import { formatTime, totalSeconds } from '../timeline';
import type { Workout } from '../types';

interface Props {
  initial: Workout;
  isNew: boolean;
  onSave: (w: Workout) => void;
  onSaveAndStart: (w: Workout) => void;
  onDelete: (w: Workout) => void;
  onDuplicate: (w: Workout) => void;
  onCancel: () => void;
}

export default function EditScreen({ initial, isNew, onSave, onSaveAndStart, onDelete, onDuplicate, onCancel }: Props) {
  const insets = useSafeAreaInsets();
  const [w, setW] = useState<Workout>(initial);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const field = <K extends 'prepare' | 'work' | 'rest' | 'rounds' | 'sets' | 'setRest' | 'coolDown'>(key: K) =>
    (update: (prev: number) => number) => setW((prev) => ({ ...prev, [key]: update(prev[key]) }));

  const final = (): Workout => ({ ...w, name: w.name.trim() || 'Workout', exercises: w.exercises.map((e) => e.trim()).filter(Boolean), updatedAt: Date.now() });

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={onCancel} hitSlop={10}>
          <Text style={styles.headerBtn}>Cancel</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{isNew ? 'New workout' : 'Edit workout'}</Text>
        <Pressable onPress={() => onSave(final())} hitSlop={10} testID="save">
          <Text style={[styles.headerBtn, styles.headerSave]}>Save</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 120 }]} keyboardShouldPersistTaps="handled">
        <TextInput
          value={w.name}
          onChangeText={(name) => setW((p) => ({ ...p, name }))}
          placeholder="Workout name"
          placeholderTextColor={colors.muted}
          style={styles.name}
          selectTextOnFocus
          testID="name"
        />
        <Text style={styles.total}>
          Total <Text style={styles.totalNum}>{formatTime(totalSeconds(w))}</Text>
        </Text>

        <View style={styles.group}>
          <ValueRow label="Work" hint="Length of each interval" kind="time" min={5} value={w.work} onChange={field('work')} presets={[30, 60, 120, 300, 600]} testID="field-work" />
          <ValueRow label="Rest" hint="Transition between rounds" kind="time" value={w.rest} onChange={field('rest')} presets={[0, 5, 10, 15, 30]} testID="field-rest" />
          <ValueRow label="Rounds" hint="Work intervals per set" kind="count" min={1} max={99} value={w.rounds} onChange={field('rounds')} presets={[3, 5, 8, 10, 12]} testID="field-rounds" />
        </View>

        <Text style={styles.section}>Sets</Text>
        <View style={styles.group}>
          <ValueRow label="Sets" hint="Repeat all rounds this many times" kind="count" min={1} max={20} value={w.sets} onChange={field('sets')} />
          {w.sets > 1 ? <ValueRow label="Rest between sets" kind="time" value={w.setRest} onChange={field('setRest')} presets={[30, 60, 90, 120]} /> : null}
        </View>

        <Text style={styles.section}>Warm up &amp; cool down</Text>
        <View style={styles.group}>
          <ValueRow label="Get ready" hint="Countdown before the first round" kind="time" value={w.prepare} onChange={field('prepare')} presets={[0, 5, 10, 15]} />
          <ValueRow label="Cool down" kind="time" value={w.coolDown} onChange={field('coolDown')} presets={[0, 60, 120, 300]} />
        </View>

        <Text style={styles.section}>Movements (optional)</Text>
        <Text style={styles.sectionHint}>Named movements rotate through the rounds and are announced during each transition.</Text>
        <View style={styles.group}>
          {w.exercises.map((ex, i) => (
            <View key={i} style={styles.exRow}>
              <Text style={styles.exNum}>{i + 1}</Text>
              <TextInput
                value={ex}
                onChangeText={(t) => setW((p) => ({ ...p, exercises: p.exercises.map((e, j) => (j === i ? t : e)) }))}
                placeholder="e.g. Kettlebell swings"
                placeholderTextColor={colors.muted}
                style={styles.exInput}
              />
              <Pressable onPress={() => setW((p) => ({ ...p, exercises: p.exercises.filter((_, j) => j !== i) }))} hitSlop={8} accessibilityLabel="Remove movement">
                <Text style={styles.exRemove}>Remove</Text>
              </Pressable>
            </View>
          ))}
          <Pressable onPress={() => setW((p) => ({ ...p, exercises: [...p.exercises, ''] }))} style={styles.exAdd}>
            <Text style={styles.exAddText}>+ Add movement</Text>
          </Pressable>
        </View>

        {!isNew ? (
          <View style={styles.footerActions}>
            <Pressable onPress={() => onDuplicate(final())} style={styles.secondaryBtn}>
              <Text style={styles.secondaryText}>Duplicate</Text>
            </Pressable>
            {confirmDelete ? (
              <View style={styles.confirm}>
                <Text style={styles.confirmText}>Delete this workout?</Text>
                <Pressable onPress={() => setConfirmDelete(false)} style={styles.secondaryBtn}>
                  <Text style={styles.secondaryText}>Keep</Text>
                </Pressable>
                <Pressable onPress={() => onDelete(w)} style={[styles.secondaryBtn, styles.dangerBtn]}>
                  <Text style={[styles.secondaryText, { color: '#fff' }]}>Delete</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable onPress={() => setConfirmDelete(true)} style={styles.secondaryBtn}>
                <Text style={[styles.secondaryText, { color: colors.danger }]}>Delete</Text>
              </Pressable>
            )}
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable onPress={() => onSaveAndStart(final())} style={({ pressed }) => [styles.startBtn, pressed && { opacity: 0.85 }]} testID="save-start">
          <Text style={styles.startText}>Save &amp; start</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  headerTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  headerBtn: { color: colors.muted, fontSize: 16, fontWeight: '600' },
  headerSave: { color: colors.accent },
  content: { paddingHorizontal: 18, paddingTop: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  name: { color: colors.text, fontSize: 26, fontWeight: '800', paddingVertical: 6 },
  total: { color: colors.muted, fontSize: 14, marginBottom: 12 },
  totalNum: { ...digits, color: colors.accent },
  group: { backgroundColor: colors.surface, borderRadius: 16, paddingHorizontal: 16 },
  section: { color: colors.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.2, marginTop: 24, marginBottom: 8 },
  sectionHint: { color: colors.muted, fontSize: 13, marginTop: -2, marginBottom: 10, lineHeight: 18 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  exNum: { ...digits, color: colors.muted, width: 20 },
  exInput: { flex: 1, minWidth: 0, color: colors.text, fontSize: 16, paddingVertical: 6 },
  exRemove: { color: colors.muted, fontSize: 13 },
  exAdd: { paddingVertical: 14 },
  exAddText: { color: colors.accent, fontSize: 15, fontWeight: '600' },
  footerActions: { marginTop: 28, gap: 10 },
  confirm: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  confirmText: { color: colors.text, fontSize: 15, flexGrow: 1 },
  secondaryBtn: { backgroundColor: colors.surface, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' },
  secondaryText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  dangerBtn: { backgroundColor: colors.danger },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 12, backgroundColor: colors.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  startBtn: { backgroundColor: colors.accent, borderRadius: 16, paddingVertical: 16, alignItems: 'center', width: '100%', maxWidth: 524, alignSelf: 'center' },
  startText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
