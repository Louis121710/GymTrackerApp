# Architecture

A short tour of how Gym Tracker is put together: how screens get their data, where it is stored, how optional cloud sync works, and how navigation is wired. File paths are relative to the repository root.

## Overview

The app is **offline-first**. The device (AsyncStorage) is the source of truth. Firebase (Authentication + Firestore) is an optional mirror that is only used when it is configured.

```mermaid
flowchart LR
    UI["Screens and components<br/>src/screens, src/components"] --> Hooks["Hooks<br/>src/hooks"]
    UI --> Ctx["Context providers<br/>src/context"]
    UI --> Storage["utils/storage.js<br/>load / save / add / delete"]
    Hooks --> Storage
    Ctx --> Storage
    Storage --> AS[("AsyncStorage<br/>on the device")]
    Storage -. "background, only if configured" .-> FS["utils/firebaseStorage.js"]
    FS -.-> Cloud[("Firestore")]
    Hooks --> Calc["Pure calculations<br/>streak / progress / workout utils"]
```

Layers, from the top:

| Layer | Where | Responsibility |
| --- | --- | --- |
| Screens | `src/screens/*` | Layout and user interaction. Each screen has a sibling `*.styles.js`. |
| Components | `src/components/*` | Reusable pieces: cards, modals, workout views, edge panel, tour. |
| Hooks | `src/hooks/*` | Load and shape data for a screen (`useEntries`, `useWorkouts`, `useHomeStats`, `useWorkoutTimer`, ...). Some screens also call `storage.js` directly. |
| Context | `src/context/*` | App-wide state: auth, profile, alerts, notifications, onboarding, edge panel. |
| Storage | `src/utils/storage.js` | Owns all user data in AsyncStorage, under per-user keys. (Two small UI preferences, the onboarding flag and the edge-panel position, are stored by their own contexts.) |
| Sync | `src/utils/firebaseStorage.js` | Optional Firestore reads and writes under the signed-in user's uid. Never called directly by screens. |
| Cloud identity | `src/utils/cloudAuth.js`, `src/utils/cloudAccount.js` | Firebase Authentication session, and restoring an account on a new device. |
| Calculations | `src/utils/*Calculations.js`, `formatters.js` | Pure functions: streaks, volume, estimated 1RM, progress to goal. |

## Data flow

A typical write (logging a weight):

1. The Records screen builds the updated entry list and calls `saveEntries` in `storage.js`.
2. `storage.js` writes the list to AsyncStorage under `gym_entries_<username>`. Only this local write is awaited, so the UI never waits on the network.
3. In the background, `firebaseStorage.js` upserts the same entry to Firestore. If Firebase is not configured, or no cloud account is signed in, this is a no-op that returns immediately.
4. The screen updates its React state and re-renders.

A typical read (opening the Stats screen):

1. The screen (directly or through a hook such as `useEntries` or `useHomeStats`) asks `storage.js` for entries, workout logs and personal records.
2. `storage.js` returns the **local** data straight away.
3. In the background it fetches the cloud copy (if configured) and merges it into AsyncStorage. That merged result becomes visible on the **next** load, not the current one.
4. Charts, streaks and insights are derived in the screen or hook from the raw lists using the pure functions in `src/utils`. Nothing derived is persisted.

## Storage

All data lives in AsyncStorage as JSON strings. Per-user data is keyed by username so several accounts can share a device.

| Key | Contents |
| --- | --- |
| `gym_users` | Array of user profiles, including the on-device password (see Auth below) |
| `current_user` | Username of the signed-in user |
| `gym_entries_<username>` | Weight records |
| `custom_workouts_<username>` | Workout templates |
| `workout_logs_<username>` | Completed workouts |
| `personal_records_<username>` | Best lift per exercise, keyed by lowercase exercise name |
| `body_measurements_<username>` | Body measurement history |
| `global_custom_exercises` | User-created exercises, shared across accounts on the device |
| `edgePanelTriggerPosition` | Where the user dragged the edge-panel handle |

Data shapes (as written by the app):

```text
Entry     { id, date, body_weight, did_cardio, notes, goalWeight, timestamp }
Template  { id, day, workoutType[], exercises[{ name, type, sets[{ weight, reps }] }], notes, timestamp }
Log       { id, workoutId, day, workoutType, exercises, notes, duration (s), totalVolume, date, timestamp }
PR        { maxWeight, maxReps, maxVolume, maxOneRepMax, lastUpdated }
```

Personal records are updated whenever a workout log is added. The estimated one-rep max uses the Epley formula, `weight x (1 + reps / 30)`.

Streaks (`src/utils/streakCalculations.js`): weeks run Monday to Sunday, a week qualifies with weight records on at least 3 distinct days, and the streak is the number of consecutive qualifying weeks.

## Sync (optional Firebase)

`src/config/firebase.js` reads six `EXPO_PUBLIC_FIREBASE_*` variables. If `apiKey`, `projectId` and `appId` are not all set, `db` and `auth` are `null`, every Firestore call in `firebaseStorage.js` returns early, and the app behaves as a purely local app.

### Identity

The app keeps its own username + password accounts. When Firebase is configured, each one is also a Firebase Authentication email/password account (`src/utils/cloudAuth.js`):

- The email is synthetic and never mailed: `u<hex of the lowercased UTF-8 username>@users.gymtracker.invalid` (`.invalid` is a reserved TLD). Hex keeps any username a valid email local part, which caps usernames at 31 bytes. The cloud password is the account password (Firebase needs 6+ characters).
- The Firebase session is **in memory only** (`inMemoryPersistence`). On launch the app signs in again with the credentials stored on the device, so no Firebase token is written to disk.
- `cloudAuth.js` tracks the signed-in `{ uid, username }`. Every Firestore helper checks that the username in the request is the one signed in, so a stale or mismatched call can never touch another account's path.

```mermaid
flowchart TD
    SU["Sign up"] --> C1["createUser in Firebase Auth"]
    C1 -- "username taken" --> E["rejected: choose another"]
    C1 -- "ok, or offline" --> L["local account created"]
    LG["Log in"] --> M{"local account matches?"}
    M -- yes --> ENS["ensureCloudSession (background):<br/>sign in, or create the cloud account if missing"]
    M -- no --> CL["restoreAccountFromCloud:<br/>sign in to Firebase, download profile + data"]
    CL --> L
    ENS --> SY["syncAllUserData: push local, pull cloud"]
```

Cases `ensureCloudSession` handles: an older local account that has no cloud account yet (created now), an account made while offline (created on the next launch), and a cloud account whose password differs from the local one (for example after "Forgot password", which is local-only). In that last case sync is **paused** for the account: the app keeps working locally and nothing is uploaded.

### Firestore layout and rules

```text
users/{uid}                       profile document (no password; the personalRecords map lives here too)
users/{uid}/entries/{id}
users/{uid}/workoutLogs/{id}
users/{uid}/bodyMeasurements/{id}
```

`firestore.rules` allows a signed-in user to read, write and delete only under their own `uid`, rejects a `password` field on the profile, only allows those three subcollections, and denies everything else (including all unauthenticated access and any username-keyed document from the earlier, pre-Auth layout).

What syncs:

| Data | Uploaded | Downloaded and merged |
| --- | :---: | :---: |
| Profile (without password) | yes | yes |
| Weight entries | yes | yes |
| Workout logs | yes | yes |
| Personal records | yes | yes |
| Body measurements | yes | yes |
| Workout templates, custom exercises | no | no |

Rules the sync layer follows:

- **Local first.** Every write hits AsyncStorage before anything goes to the network, and cloud failures are logged and ignored.
- **Merge by id, cloud wins.** On load, cloud records are merged into local ones by `id`; on a clash the cloud copy replaces the local one.
- **Upsert only.** Bulk saves use `setDoc(..., { merge: true })` per record and never delete cloud documents. Deleting an entry calls an explicit Firestore delete.
- **Full sync on connect.** After sign-in (launch, login or restore) `syncAllUserData` uploads local data and merges the cloud copy back.
- **Demo mode never syncs.** `setCloudSyncEnabled(false)` is called on entering demo mode, `getUserDocRef` throws for the demo user as a second guard, and a restored cloud profile cannot claim the reserved name.

Known gaps (also listed under "What I'd improve next" in the README):

- Because the merge is a union by id, something deleted on one device while offline can come back from the cloud on the next load. Workout logs have no delete path at all.
- Edits are last-writer-wins with no per-record version check.
- "Forgot password" is local-only (a cloud password change needs the old password or an email link), so it pauses sync for that account.
- Usernames are first come, first served, so a name can be taken by someone else before its owner signs up.
- `storage.js` and `firebaseStorage.js` import each other. It works because the cross-calls only happen inside functions at runtime, but it is a cycle worth removing.
- The native (Android/iOS) path uses the same in-memory Firebase auth as web; it has not been exercised in this repository's tests, which ran through the web build.

## Navigation

There is a single React Navigation **bottom-tab navigator** (`src/navigation/MainTabs.js`). Which screens exist depends on auth state, so users cannot reach a screen they should not see:

```mermaid
flowchart TD
    A{"user signed in?"} -- no --> L["Login"]
    A -- yes --> B{"profile complete?<br/>height, age, goal weight, goal"}
    B -- no --> S["Setup (no tab bar)"]
    B -- yes --> T["Home / Records / Workout / Stats / Profile<br/>custom tab bar"]
    L -- "Try demo" --> T
```

- The default tab bar is hidden and replaced by `CustomTabBar`, which is only rendered when a user is signed in and their profile is complete.
- The tab names are `Home`, `AddRecord` (labelled "Records"), `CustomWorkout` (labelled "Workout"), `Stats` and `Profile`.
- The **edge panel** (a draggable side handle with quick actions) is rendered by the Home, Records and Workout screens and navigates with the same navigator.
- In demo mode a `DemoBanner` with an "Exit demo" button sits above the navigator.

Provider order in `App.js`, outermost first:

```text
NotificationProvider > OnboardingProvider > SafeAreaProvider > GestureHandlerRootView
  > Paper ThemeProvider > AuthProvider > UserProfileProvider > EdgePanelProvider
  > AlertProvider > NavigationContainer > MainTabs (+ onboarding tour once signed in)
```

## Auth and demo mode

**Auth** has two layers. Locally, usernames and passwords are stored in `gym_users` on the device and `current_user` remembers who is signed in; that is a convenience for separating profiles on one phone, not a security boundary (the password is plain text, because the app needs it to sign in to Firebase again). When Firebase is configured, the same credentials back a Firebase Authentication account, and that is what the Firestore rules trust. Passwords are never uploaded to Firestore. `AuthContext` exposes a `cloudStatus` (`off`, `idle`, `connecting`, `connected`, `paused`).

**Demo mode** (`src/demo/*`) lets anyone try the app with no sign-up:

1. `startDemoMode()` turns cloud sync off, snapshots `global_custom_exercises`, clears any leftover demo keys, then writes a reserved user (`__demo__`) with eight weeks of generated sample data (weigh-ins, a Push/Pull/Legs plan with progressive overload, workout logs, PRs, body measurements). The generator uses a seeded random function so the data looks realistic but is stable.
2. The demo user uses the same per-user storage keys as anyone else, under the reserved username, so every screen works unchanged.
3. `exitDemoMode()` deletes the demo keys, removes the demo user, restores the custom-exercise snapshot and turns sync back on. The reserved username cannot be registered on the login screen.

## Platform notes

- **Web** runs through `react-native-web` and is published to GitHub Pages by `.github/workflows/deploy-web.yml`. Notification scheduling is skipped there, and `Alert.alert` (a no-op on web) is replaced by a styled in-app alert (`src/utils/alert.js`, `src/components/ui/StyledAlert.js`).
- **Notifications** (`src/context/NotificationContext.js`) schedule a welcome message, a daily weight reminder, a daily creatine reminder, and conditional 5 PM and 10 PM weight nudges that are cancelled once you log.
- **Builds**: `eas.json` defines `preview` (APK), `production` (AAB) and `development` (dev client) profiles. See the README for the steps.
