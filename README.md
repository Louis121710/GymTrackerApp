# Gym Tracker

[![Lint](https://github.com/Louis121710/GymTrackerApp/actions/workflows/lint.yml/badge.svg)](https://github.com/Louis121710/GymTrackerApp/actions/workflows/lint.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Expo SDK 54](https://img.shields.io/badge/Expo%20SDK-54-000020?logo=expo)
![Platforms](https://img.shields.io/badge/platforms-Android%20%7C%20iOS%20%7C%20Web-blue)

**An offline-first workout and body-weight tracker for Android, iOS and the web, built with React Native and Expo, with optional Firebase cloud sync.**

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
- **Optional cloud sync** with Firebase Authentication and Firestore. Each account's data is stored under its own user id (locked down by [`firestore.rules`](firestore.rules)), and an account can be restored on another device. The app is fully functional without it.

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
| Cloud sync (optional) | Firebase Authentication + Firestore (`firebase` JS SDK) |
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
├── firestore.rules              # Firestore security rules (per-user access)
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
    ├── utils/                   # Storage, Firebase auth + sync, streak / progress / volume maths
    ├── config/firebase.js       # Optional Firebase init from env vars
    ├── constants/               # Exercise library, quotes
    └── demo/                    # Demo-mode sample data and lifecycle
```

For how the pieces fit together, read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Firebase setup (optional)

Skip this section if you just want to run the app. Without Firebase it stores everything on the device.

1. In the [Firebase console](https://console.firebase.google.com), create a project and add a **Firestore Database**.
2. Under **Authentication → Sign-in method**, enable **Email/Password**. The app turns each username into a synthetic, never-mailed address (`u<hex>@users.gymtracker.invalid`), so no real email is needed or collected.
3. Under **Firestore → Rules**, paste the contents of [`firestore.rules`](firestore.rules) and **Publish**. Without this step the database is either open to everyone or closed to everyone, depending on the mode you picked.
4. Under **Project settings → Your apps**, register a **Web app** and copy its config values.
5. Copy `.env.example` to `.env` and fill in the six `EXPO_PUBLIC_FIREBASE_*` values.
6. Restart the dev server with a clean cache: `npx expo start -c`.

Sync turns itself on only when `apiKey`, `projectId` and `appId` are all set. Demo mode never syncs.

**How it works.** Signing up also creates a Firebase Authentication account (username + the same password). Data is mirrored to `users/{uid}` in Firestore, and the rules let a signed-in user read and write only their own `uid`. Logging in with a username this device has never seen falls back to the cloud account, so the profile and workouts are restored on a new phone. Passwords are never written to Firestore (the rules reject them too). The Firebase web config is public by design; the rules are what protect the data.

**Limits worth knowing:**

- The device still keeps the password in plain text (that is how it signs in to Firebase again on launch), so the local login is a convenience, not a vault.
- "Forgot password" only changes the password on that device. The cloud account keeps the password you signed up with, so cloud sync pauses for that account until you use the original one. There is no email reset because no real email is stored.
- With cloud sync on, usernames are unique case-insensitively (first come, first served), at most 31 bytes, and passwords need 6+ characters.
- If you sign up while offline, the cloud account is created the next time the app can reach Firebase.

## What I'd improve next

- **Harden the credentials.** Keep a persisted Firebase session in `expo-secure-store` instead of the plain-text on-device password, and add a proper email-based password reset (which needs a real email address).
- **Finish the sync layer.** Custom workouts and custom exercises are not uploaded yet. Conflict handling is "cloud wins"; per-record timestamps would be safer.
- **Automated tests.** The streak, volume and 1RM calculations in `src/utils` are pure functions and the obvious place to start with Jest.
- **TypeScript.** Typed data shapes for entries, workout templates and logs would catch a class of bugs the linter cannot.
- **Smaller screens.** Several screens are large and would read better split into hooks plus presentational components.
- **Data export.** CSV or JSON export and import of your history.
- **Release automation.** Run tests in CI, publish the web build and attach the APK to GitHub Releases automatically.
- **Accessibility.** Screen-reader labels and larger-text support across the custom controls.

## Licence

Released under the [MIT License](LICENSE). Copyright (c) 2026 Louis Venter.
