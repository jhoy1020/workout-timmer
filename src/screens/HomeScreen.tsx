import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../components/Icon';
import QuickStart from '../components/QuickStart';
import { colors, digits } from '../theme';
import { formatTime, summarize, totalSeconds } from '../timeline';
import type { Settings, Workout } from '../types';

interface Props {
  workouts: Workout[];
  settings: Settings;
  onSettings: (s: Settings) => void;
  onStart: (w: Workout) => void;
  onEdit: (w: Workout) => void;
  onNew: () => void;
  quick: Workout;
  onQuickChange: (w: Workout) => void;
  onQuickSave: (w: Workout) => void;
}

const SETTING_ROWS: { key: keyof Settings; label: string; hint: string }[] = [
  { key: 'sound', label: 'Sounds', hint: 'Beep when each interval starts' },
  { key: 'countdownBeeps', label: '3-2-1 countdown', hint: 'Beep on the last 3 seconds' },
  { key: 'voice', label: 'Voice', hint: 'Announce Work, Rest and movement names' },
  { key: 'vibrate', label: 'Vibrate', hint: 'Buzz on each change' },
];

export default function HomeScreen({ workouts, settings, onSettings, onStart, onEdit, onNew, quick, onQuickChange, onQuickSave }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 32 }]}>
      <Text style={styles.title}>Rounds</Text>
      <Text style={styles.subtitle}>Interval timer</Text>

      <QuickStart value={quick} onChange={onQuickChange} onStart={onStart} onSave={onQuickSave} />

      <Text style={[styles.section, { marginTop: 0 }]}>My workouts</Text>

      <View style={styles.list}>
        {workouts.map((w) => (
          <View key={w.id} style={styles.card}>
            <Pressable style={styles.cardBody} onPress={() => onEdit(w)} accessibilityLabel={`Edit ${w.name}`}>
              <Text style={styles.cardName} numberOfLines={1}>
                {w.name}
              </Text>
              <Text style={styles.cardMeta} numberOfLines={1}>
                {summarize(w)}
              </Text>
              <Text style={styles.cardTotal}>{formatTime(totalSeconds(w))} total</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.play, pressed && { opacity: 0.8 }]}
              onPress={() => onStart(w)}
              accessibilityRole="button"
              accessibilityLabel={`Start ${w.name}`}
              testID={`start-${w.id}`}
            >
              <Icon name="play" size={20} color="#fff" />
            </Pressable>
          </View>
        ))}
      </View>

      <Pressable style={({ pressed }) => [styles.newBtn, pressed && { opacity: 0.8 }]} onPress={onNew} testID="new-workout">
        <Text style={styles.newBtnText}>+ New workout</Text>
      </Pressable>

      <Text style={styles.section}>Settings</Text>
      <View style={styles.settings}>
        {SETTING_ROWS.map((r) => (
          <View key={r.key} style={styles.settingRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.settingLabel}>{r.label}</Text>
              <Text style={styles.settingHint}>{r.hint}</Text>
            </View>
            <Switch
              value={settings[r.key]}
              onValueChange={(v) => onSettings({ ...settings, [r.key]: v })}
              trackColor={{ true: colors.accent, false: colors.surface2 }}
              thumbColor="#fff"
              {...({ activeThumbColor: '#fff' } as object) /* react-native-web */}
            />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 18, width: '100%', maxWidth: 560, alignSelf: 'center' },
  title: { color: colors.text, fontSize: 34, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: colors.muted, fontSize: 14, marginTop: 2, marginBottom: 20, textTransform: 'uppercase', letterSpacing: 1.2 },
  list: { gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 16, paddingLeft: 16, paddingRight: 12, paddingVertical: 12 },
  cardBody: { flex: 1, minWidth: 0, paddingVertical: 2, gap: 3 },
  cardName: { color: colors.text, fontSize: 18, fontWeight: '700' },
  cardMeta: { color: colors.muted, fontSize: 14, fontVariant: ['tabular-nums'] },
  cardTotal: { ...digits, color: colors.accent, fontSize: 13, fontWeight: '600' },
  play: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  newBtn: { marginTop: 12, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line, paddingVertical: 16, alignItems: 'center' },
  newBtnText: { color: colors.text, fontSize: 16, fontWeight: '600' },
  section: { color: colors.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.2, marginTop: 32, marginBottom: 8 },
  settings: { backgroundColor: colors.surface, borderRadius: 16, paddingHorizontal: 16 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  settingLabel: { color: colors.text, fontSize: 16, fontWeight: '600' },
  settingHint: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
