/**
 * Restore an account on a device that has never seen it.
 *
 * Accounts are normally created and used on one device (AsyncStorage). When the cloud is
 * configured, signing in with a username and password that this device does not know
 * falls back to Firebase Authentication: if that succeeds, the profile and data are
 * downloaded and the account becomes a normal local account here too.
 */
import { loadUsers, saveUsers, syncAllUserData } from './storage';
import { loadUserProfileFromFirebase } from './firebaseStorage';
import {
  isCloudAuthAvailable,
  signInToCloud,
  signOutOfCloud,
  setCloudUsername,
} from './cloudAuth';
import { buildNewUser } from './userRecord';
import { isDemoUser } from '../demo/constants';

/**
 * @returns {Promise<{ ok: true, username: string } | { ok: false, reason: string }>}
 *   reason is one of: unavailable, invalid-credentials, offline, throttled, disabled, error
 */
export const restoreAccountFromCloud = async (typedUsername, password) => {
  const typed = String(typedUsername || '').trim();
  if (!isCloudAuthAvailable() || !typed || isDemoUser(typed)) {
    return { ok: false, reason: 'unavailable' };
  }

  const signedIn = await signInToCloud(typed, password);
  if (!signedIn.ok) return signedIn;

  let profile;
  try {
    // The session is labelled with the typed name for now, so this read is allowed.
    profile = await loadUserProfileFromFirebase(typed, { strict: true });
  } catch (error) {
    await signOutOfCloud();
    return { ok: false, reason: 'offline' };
  }

  // The profile holds the username with its original capitalisation
  const canonical = profile && typeof profile.username === 'string' && profile.username.trim()
    ? profile.username
    : typed;
  if (isDemoUser(canonical)) {
    await signOutOfCloud();
    return { ok: false, reason: 'unavailable' };
  }
  setCloudUsername(canonical);

  // Only profile fields are copied; cloud bookkeeping is not.
  const {
    updatedAt, personalRecords, password: ignoredPassword, username, ...profileFields
  } = profile || {};

  const users = await loadUsers();
  const next = users.some((u) => u.username === canonical)
    ? users.map((u) => (u.username === canonical ? { ...u, ...profileFields, password } : u))
    : [...users, buildNewUser({ ...profileFields, username: canonical, password })];
  await saveUsers(next);

  // Pull this account's workouts, logs, measurements and records onto the device
  await syncAllUserData(canonical);
  return { ok: true, username: canonical };
};
