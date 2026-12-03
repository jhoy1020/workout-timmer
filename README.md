# Rounds: interval workout timer

A free interval timer for phone workouts, built with Expo (React Native + TypeScript, SDK 54). It uses the same stack and EAS build profiles as `../fitness-app`.

## What it does

- **Quick Start**: set work, rest and rounds on the home screen and tap Start, with nothing to save. It remembers your last values, and *Save as workout* keeps one if you want.
- **Work time**: 5 s up to 99 min. Use the −/+ buttons (hold to repeat) or quick picks (0:30, 1:00, 2:00, 5:00, 10:00).
- **Rest / transition** between rounds: off, 5 s, 10 s, 15 s, 30 s, or any value.
- **Rounds**: work intervals per set, e.g. 10 × 1 min or 5 × 5 min.
- **Sets**: repeats the whole block of rounds, with a longer rest between sets.
- **Get ready** countdown before round 1, plus an optional **cool down** at the end.
- **Movements (optional)**: name your exercises. They rotate through the rounds, show on screen, and are announced during the rest ("Rest. Next, push-ups").
- **Cues**: start beep, 3-2-1 countdown beeps, "Halfway" voice call, completion chime, voice announcements and vibration. Each can be toggled in Settings. Cues mix on top of Spotify or other music without pausing or lowering it. On iPhone, beeps follow the silent switch.
- **Run screen**: the background color shows the phase (work orange, rest green, set rest blue, get ready yellow, cool down purple). It shows a big countdown, round and set counters, the next interval, elapsed and remaining time, and has pause, skip and back controls. Tap the time to pause.
- **Saved workouts**: create, edit, duplicate and delete. Workouts are stored on the phone. It ships with four starters.
- **Screen stays on** the whole time the app is open, not only during a workout. In the browser / home-screen version it re-requests the wake lock whenever you return to the app or tap. On iPhone it also runs a silent invisible video, which keeps iOS awake where the wake lock isn't honored (home-screen apps before iOS 18.4). The clock is timestamp-based, so it stays accurate if the phone stutters.

## Run it on your phone

```bash
npm install
```

### Option 1: Expo Go (fastest, Android or iPhone)
1. Install **Expo Go** from the Play Store or App Store.
2. `npx expo start`, then scan the QR code with Expo Go (Android) or the Camera app (iPhone).
3. Your phone needs to be on the same Wi-Fi as your PC. If it isn't, use `npx expo start --tunnel`.

Every module this app uses is included in Expo Go, so you don't need a custom build.

### Option 2: Install it as a real app (Android APK, same as fitness-app)
```bash
npx eas-cli@latest login
npx eas-cli@latest init                  # links the project (first time only)
npx eas-cli@latest build -p android --profile preview
```
When the build finishes, open the link on your phone, download the APK and install it. You'll need to allow installs from your browser.

### iPhone as a standalone app
`npx eas-cli@latest build -p ios --profile preview` needs an Apple Developer account ($99/yr) and your device registered (`eas device:create`). Without one, use Expo Go (Option 1) or the web build below.

### Option 3: Web / home-screen app (live)
**https://jhoy1020.github.io/workout-timmer/**: open it on your phone, then use *Add to Home Screen* (Safari: Share → Add to Home Screen; Chrome: ⋮ → Add to Home screen / Install app). It opens full screen with its own icon.

Every push to `main` rebuilds and redeploys it automatically (`.github/workflows/deploy-web.yml` → `gh-pages` branch).

## Development

```bash
npm start            # dev server (press w for browser, a for Android emulator)
npm run typecheck
npm test             # timeline tests
npm run sounds       # regenerate the beep .wav files
```

### Layout
```
App.tsx                    screen routing + persistence
src/types.ts               Workout / Segment / Settings types
src/timeline.ts            Workout → flat list of timed segments (pure, tested)
src/useIntervalTimer.ts    timestamp-based run engine (pause, skip, back, catch-up)
src/cues.ts                beeps (expo-audio), voice (expo-speech), haptics
src/storage.ts             AsyncStorage + starter workouts
src/screens/               Home, Edit, Run
src/components/            ValueRow (stepper + chips), Icon
scripts/make-sounds.mjs    generates assets/sounds/*.wav
```

### Known limits
- Cues play while the app is open on screen, and the screen is kept awake. If you lock the phone mid-workout, the countdown stays correct when you come back, but beeps can't fire while the phone is locked. A background-capable version would need scheduled notifications.
