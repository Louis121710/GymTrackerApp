# Gym Tracker

[![Lint](https://github.com/Louis121710/GymTrackerApp/actions/workflows/lint.yml/badge.svg)](https://github.com/Louis121710/GymTrackerApp/actions/workflows/lint.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Expo SDK 54](https://img.shields.io/badge/Expo%20SDK-54-000020?logo=expo)
![Platforms](https://img.shields.io/badge/platforms-Android%20%7C%20iOS%20%7C%20Web-blue)

**An offline-first workout and body-weight tracker for Android, iOS and the web, built with React Native and Expo, with optional Firebase sync.**

Log your weight, build workout templates, run a timed workout with a rest timer, and watch your streaks, personal records and charts fill in. Everything is stored on the device, so it works with no account and no network.

> **Want to look around without typing anything?** Tap **Try demo** on the login screen. It loads eight weeks of realistic sample data, never touches your real data, and wipes itself when you exit.

---

## Features

- **Home dashboard**: daily quote, current and longest streak, total records, quick stats and progress towards your goal weight.
- **Weight records**: log weight with a cardio toggle and notes, browse the history, edit or delete any entry.
- **Workout templates**: build a plan per weekday, pick muscle groups, and add strength or cardio exercises from a built-in library (or create your own).
- **Active workout logging**: duration timer, rest-timer modal, per-set weight and reps, and personal-record highlighting while you train.
- **Stats and charts**: weight trend and training volume charts over a week, month or all-time range, per-exercise stats and personal records (estimated 1RM via the Epley formula).
- **Streaks**: weeks run Monday to Sunday, and a week counts when you log your weight on at least 3 different days.
- **Profile**: goals, personal info, activity calendar, body measurements and profile picture.
- **Edge panel**: a draggable side handle that opens quick actions (Add Record, Start Workout, View Stats, Profile) on the Home, Records and Workout screens.
- **Reminders** (Android and iOS): daily weight reminder, creatine reminder, and conditional evening nudges if you have not logged yet. Skipped on web.
- **Onboarding tour** for first-time users.
- **Optional cloud sync** via Firebase Firestore. The app is fully functional without it.

## Screenshots

Taken from the web build in demo mode on a phone-sized viewport, so every screen is filled with sample data.

| Home | Records | Workout |
| :---: | :---: | :---: |
| ![Home](docs/screenshots/home.png) | ![Records](docs/screenshots/records.png) | ![Workout](docs/screenshots/workout.png) |

| Stats | Profile | Try demo |
| :---: | :---: | :---: |
| ![Stats](docs/screenshots/stats.png) | ![Profile](docs/screenshots/profile.png) | ![Login screen with the Try demo button](docs/screenshots/demo.png) |

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | React Native 0.81, React 19, Expo SDK 54 |
| Navigation | React Navigation (bottom tabs with a custom tab bar) |
| State | React Context + custom hooks |
| Local storage | `@react-native-async-storage/async-storage` |
| Cloud sync (optional) | Firebase Firestore (`firebase` JS SDK) |
| Charts | `react-native-chart-kit` on `react-native-svg` |
| UI | `react-native-paper` theming, `expo-linear-gradient`, `@expo/vector-icons`, Inter font |
| Native features | `expo-notifications`, `expo-image-picker`, `react-native-gesture-handler` |
| Web | `react-native-web` |
| Tooling | ESLint 9 (flat config), GitHub Actions, EAS Build |

## Try it

### Live web demo

**[Open the live demo](https://louis121710.github.io/GymTrackerApp/)**

Tap **Try demo** to explore with sample data.

### Android APK

**[Download the latest APK](https://github.com/Louis121710/GymTrackerApp/releases/latest/download/gym-tracker.apk)** (about 80 MB, see the [release notes](https://github.com/Louis121710/GymTrackerApp/releases/latest))

Install it on an Android phone (you may need to allow installs from your browser). The APK runs fully offline unless it was built with Firebase variables.

### Run it locally

You need **Node.js 20.19.4 or newer** (Node 22 LTS recommended) and npm.

```bash
git clone https://github.com/Louis121710/GymTrackerApp.git
cd GymTrackerApp
npm install
npm start
```

Then press `w` for the browser, `a` for an Android emulator, or scan the QR code with the Expo Go app.

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run web` | Start in the browser |
| `npm run android` / `npm run ios` | Start on an emulator or simulator |
| `npm run lint` | Run ESLint (also runs in CI on every push) |
| `npm run web:build` | Export a static web build to `dist/` |
| `npm run build:apk` | Cloud-build an installable Android APK with EAS |

`npm install` uses `legacy-peer-deps` (set in `.npmrc`) to avoid peer-dependency conflicts between some packages.

### Build the Android APK

`npm run build:apk` runs `eas build -p android --profile preview` (see [`eas.json`](eas.json)) through `npx`, so you do not need to install the EAS CLI globally. You do need a free [Expo account](https://expo.dev/signup).

```bash
npx eas-cli@latest login          # once
npx eas-cli@latest init           # once: links the project to YOUR Expo account
npm run build:apk
```

When the build finishes, EAS prints a download link for the `.apk`.

If you forked this repository, also change `android.package` (and `ios.bundleIdentifier`) in [`app.json`](app.json) from `com.louis121710.gymtracker` to your own identifier before building, because the bundled EAS project ID belongs to the original author.

Other profiles: `npm run build:aab` (Play Store bundle), `npm run build:ios` (needs an Apple Developer account).

To include Firebase sync in a cloud build, add the variables from [`.env.example`](.env.example) to your EAS environment first (`.env` is git-ignored, so EAS never sees it):

```bash
npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_FIREBASE_API_KEY --value "..." --visibility plaintext
# ...repeat for the other EXPO_PUBLIC_FIREBASE_* variables
```

Skip this step and the APK simply runs offline-only.

### Deploy the web build

```bash
npm run web:build     # outputs a static site to dist/
```

The live demo is built and published to GitHub Pages by [`deploy-web.yml`](.github/workflows/deploy-web.yml) on every push to `main`. It sets the `/<repository-name>` base path itself and builds without any Firebase variables, so the public demo is offline-only. If you fork the repo, turn it on once under **Settings → Pages → Build and deployment → Source: GitHub Actions**, then push or run the workflow manually.

To host it somewhere else, upload `dist/` to any static host (Netlify, Vercel, Cloudflare Pages). A host that serves from a sub-path also needs `expo.experiments.baseUrl` set in `app.json`.

## Project structure

```text
GymTrackerApp/
├── App.js                       # Provider tree and navigation root
├── appStyle.js                  # Design tokens (colours, spacing)
├── app.json                     # Expo config
├── eas.json                     # EAS Build profiles (APK / AAB / iOS)
├── eslint.config.mjs            # ESLint 9 flat config
├── .env.example                 # Optional Firebase variables
├── .github/workflows/
│   ├── lint.yml                 # CI: lint on every push
│   └── deploy-web.yml           # Publishes the web demo to GitHub Pages
├── docs/
│   ├── ARCHITECTURE.md          # Data flow, storage, sync, navigation
│   └── screenshots/             # README images
└── src/
    ├── screens/                 # Home, AddRecord, CustomWorkout, Stats, Profile, Login, Setup
    ├── components/
    │   ├── features/            # Cards, edge panel, home widgets
    │   ├── workout/             # Create / list / log workout views
    │   ├── modals/              # Exercise, day, rest-timer and edit modals
    │   ├── onboarding/          # First-run tour
    │   └── ui/                  # StatCard, EmptyState, StyledAlert, DemoBanner
    ├── context/                 # Auth, profile, alerts, notifications, onboarding, edge panel
    ├── hooks/                   # Data hooks (entries, workouts, home stats, timers)
    ├── navigation/              # Bottom-tab navigator
    ├── utils/                   # Storage, Firebase sync, streak / progress / volume maths
    ├── config/firebase.js       # Optional Firebase init from env vars
    ├── constants/               # Exercise library, quotes
    └── demo/                    # Demo-mode sample data and lifecycle
```

For how the pieces fit together, read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Firebase setup (optional)

Skip this section if you just want to run the app. Without Firebase it stores everything on the device.

1. In the [Firebase console](https://console.firebase.google.com), create a project and add a **Firestore Database**.
2. Under **Project settings → Your apps**, register a **Web app** and copy its config values.
3. Copy `.env.example` to `.env` and fill in the six `EXPO_PUBLIC_FIREBASE_*` values.
4. Restart the dev server with a clean cache: `npx expo start -c`.

Sync turns itself on only when `apiKey`, `projectId` and `appId` are all set. Passwords are never uploaded, and demo mode never syncs.

**Please read before using real data.** This app has its own simple on-device login and does not use Firebase Authentication, so Firestore security rules cannot restrict data per user. Use a throwaway Firebase project and do not store anything sensitive in it. Real per-user auth is the first item in the list below.

## What I'd improve next

- **Real authentication.** Replace the demo-grade local username/password (stored in plain text on the device) with Firebase Auth or hashed credentials in `expo-secure-store`, then lock Firestore rules to the signed-in user.
- **Finish the sync layer.** Custom workouts, custom exercises, personal records and body measurements are not uploaded yet. Conflict handling is "cloud wins"; per-record timestamps would be safer.
- **Automated tests.** The streak, volume and 1RM calculations in `src/utils` are pure functions and the obvious place to start with Jest.
- **TypeScript.** Typed data shapes for entries, workout templates and logs would catch a class of bugs the linter cannot.
- **Smaller screens.** Several screens are large and would read better split into hooks plus presentational components.
- **Data export.** CSV or JSON export and import of your history.
- **Release automation.** Run tests in CI, publish the web build and attach the APK to GitHub Releases automatically.
- **Accessibility.** Screen-reader labels and larger-text support across the custom controls.

## Licence

Released under the [MIT License](LICENSE). Copyright (c) 2026 Louis Venter.
