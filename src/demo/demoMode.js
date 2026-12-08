/**
 * Start / exit "Try demo" mode.
 *
 * Demo data is written under the reserved DEMO_USERNAME's own storage keys, so it is
 * kept separate from real accounts, never synced to Firebase, and wiped on exit.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  loadUsers,
  saveUsers,
  saveEntries,
  saveCustomWorkouts,
  saveWorkoutLogs,
  savePersonalRecords,
  saveBodyMeasurements,
  loadCustomExercises,
  saveCustomExercises,
  clearUserData,
} from '../utils/storage';
import { setCloudSyncEnabled } from '../utils/firebaseStorage';
import { DEMO_USERNAME } from './constants';
import { buildDemoData } from './demoData';

// The custom-exercise list is shared by all accounts, so it is snapshotted on entry and
// restored on exit in case the demo user adds exercises to it.
const CUSTOM_EXERCISES_BACKUP_KEY = 'demo_backup_global_custom_exercises';

const removeDemoUser = async () => {
  const users = await loadUsers();
  await saveUsers(users.filter((user) => user.username !== DEMO_USERNAME));
};

export const startDemoMode = async () => {
  setCloudSyncEnabled(false);

  if ((await AsyncStorage.getItem(CUSTOM_EXERCISES_BACKUP_KEY)) === null) {
    await AsyncStorage.setItem(CUSTOM_EXERCISES_BACKUP_KEY, JSON.stringify(await loadCustomExercises()));
  }

  const data = buildDemoData();
  await clearUserData(DEMO_USERNAME);

  const users = await loadUsers();
  await saveUsers([...users.filter((user) => user.username !== DEMO_USERNAME), data.profile]);
  await saveEntries(data.entries, DEMO_USERNAME);
  await saveCustomWorkouts(data.workoutTemplates, DEMO_USERNAME);
  await saveWorkoutLogs(data.workoutLogs, DEMO_USERNAME);
  await savePersonalRecords(data.personalRecords, DEMO_USERNAME);
  await saveBodyMeasurements(data.bodyMeasurements, DEMO_USERNAME);
};

export const exitDemoMode = async () => {
  setCloudSyncEnabled(false);

  await clearUserData(DEMO_USERNAME);
  await removeDemoUser();

  const backup = await AsyncStorage.getItem(CUSTOM_EXERCISES_BACKUP_KEY);
  if (backup !== null) {
    try {
      await saveCustomExercises(JSON.parse(backup));
    } catch (error) {
      console.error('Could not restore custom exercises after demo:', error);
    }
    await AsyncStorage.removeItem(CUSTOM_EXERCISES_BACKUP_KEY);
  }

  setCloudSyncEnabled(true);
};
