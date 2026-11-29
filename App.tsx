import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { prepareCues } from './src/cues';
import { useKeepScreenOn } from './src/keepAwake';
import EditScreen from './src/screens/EditScreen';
import HomeScreen from './src/screens/HomeScreen';
import RunScreen from './src/screens/RunScreen';
import { blankWorkout, defaultQuick, loadQuick, loadSettings, loadWorkouts, newId, saveQuick, saveSettings, saveWorkouts } from './src/storage';
import { colors } from './src/theme';
import { formatTime } from './src/timeline';
import { DEFAULT_SETTINGS, type Settings, type Workout } from './src/types';

type Route = { name: 'home' } | { name: 'edit'; workout: Workout; isNew: boolean } | { name: 'run'; workout: Workout };

export default function App() {
  const [ready, setReady] = useState(false);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [settings, setSettingsState] = useState<Settings>(DEFAULT_SETTINGS);
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [quick, setQuickState] = useState<Workout>(defaultQuick());

  // Screen stays on the whole time the app is open, not just during a workout.
  useKeepScreenOn();

  useEffect(() => {
    Promise.all([loadWorkouts(), loadSettings(), loadQuick()]).then(([w, s, q]) => {
      setWorkouts(w);
      setSettingsState(s);
      setQuickState(q);
      setReady(true);
    });
  }, []);

  // Android hardware back: editor → list. (The run screen handles its own exit prompt via the × button.)
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route.name === 'edit') {
        setRoute({ name: 'home' });
        return true;
      }
      return route.name === 'run'; // swallow so a stray back press doesn't kill a workout
    });
    return () => sub.remove();
  }, [route.name]);

  const persist = useCallback((list: Workout[]) => {
    setWorkouts(list);
    saveWorkouts(list);
  }, []);

  const setSettings = useCallback((s: Settings) => {
    setSettingsState(s);
    saveSettings(s);
  }, []);

  const setQuick = (w: Workout) => {
    setQuickState(w);
    saveQuick(w);
  };

  const upsert = (w: Workout) => {
    const exists = workouts.some((x) => x.id === w.id);
    persist(exists ? workouts.map((x) => (x.id === w.id ? w : x)) : [...workouts, w]);
  };

  const start = (w: Workout) => {
    prepareCues(); // inside the tap handler so phones/browsers allow audio
    setRoute({ name: 'run', workout: w });
  };

  let screen: React.ReactNode;
  if (!ready) {
    screen = <ActivityIndicator color={colors.accent} style={{ flex: 1 }} />;
  } else if (route.name === 'run') {
    screen = <RunScreen workout={route.workout} settings={settings} onSettings={setSettings} onExit={() => setRoute({ name: 'home' })} />;
  } else if (route.name === 'edit') {
    screen = (
      <EditScreen
        key={route.workout.id}
        initial={route.workout}
        isNew={route.isNew}
        onCancel={() => setRoute({ name: 'home' })}
        onSave={(w) => {
          upsert(w);
          setRoute({ name: 'home' });
        }}
        onSaveAndStart={(w) => {
          upsert(w);
          start(w);
        }}
        onDelete={(w) => {
          persist(workouts.filter((x) => x.id !== w.id));
          setRoute({ name: 'home' });
        }}
        onDuplicate={(w) => {
          const copy = { ...w, id: newId(), name: `${w.name} copy`, updatedAt: Date.now() };
          persist([...workouts, copy]);
          setRoute({ name: 'edit', workout: copy, isNew: false });
        }}
      />
    );
  } else {
    screen = (
      <HomeScreen
        workouts={workouts}
        settings={settings}
        onSettings={setSettings}
        onStart={start}
        onEdit={(w) => setRoute({ name: 'edit', workout: w, isNew: false })}
        onNew={() => setRoute({ name: 'edit', workout: blankWorkout(), isNew: true })}
        quick={quick}
        onQuickChange={setQuick}
        onQuickSave={(q) =>
          setRoute({
            name: 'edit',
            workout: { ...q, id: newId(), name: `${q.rounds} × ${formatTime(q.work)}`, updatedAt: Date.now() },
            isNew: true,
          })
        }
      />
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={styles.root}>{screen}</View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
