/**
 * Cloud identity (Firebase Authentication, email/password).
 *
 * The app has its own username + password accounts, so each username is mapped to a
 * synthetic, never-mailed email address that Firebase Auth can use as the account id.
 * The Firestore security rules (firestore.rules) then only let a signed-in user read or
 * write the documents under their own uid.
 *
 * Everything here is optional and best-effort: if Firebase is not configured, or the
 * device is offline, the app keeps working from local storage and nothing throws.
 * Every function resolves to `{ ok: true, ... }` or `{ ok: false, reason }`.
 *
 * The session is held in memory only. On launch the app signs in again using the
 * credentials stored on the device (see AuthContext).
 */
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth } from '../config/firebase';

// ".invalid" is a reserved TLD (RFC 2606): these addresses can never receive mail.
const EMAIL_DOMAIN = 'users.gymtracker.invalid';

// Firebase Auth requires passwords of at least 6 characters.
export const MIN_CLOUD_PASSWORD_LENGTH = 6;
// Email local parts are limited to 64 characters: "u" + 2 hex digits per UTF-8 byte.
export const MAX_CLOUD_USERNAME_BYTES = 31;

const utf8Bytes = (text) => {
  const bytes = [];
  for (const char of text) {
    const cp = char.codePointAt(0);
    if (cp < 0x80) {
      bytes.push(cp);
    } else if (cp < 0x800) {
      bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    } else if (cp < 0x10000) {
      bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else {
      bytes.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f)
      );
    }
  }
  return bytes;
};

const normaliseUsername = (username) => String(username || '').trim().toLowerCase();

/** Hex-encoding keeps any username (spaces, unicode, symbols) a valid email local part. */
export const usernameToEmail = (username) => {
  const hex = utf8Bytes(normaliseUsername(username))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return `u${hex}@${EMAIL_DOMAIN}`;
};

export const isCloudAuthAvailable = () => auth !== null && auth !== undefined;

/** Returns a reason string if the pair cannot be used for a cloud account, else null. */
export const checkCloudCredentials = (username, password) => {
  const name = normaliseUsername(username);
  if (!name || utf8Bytes(name).length > MAX_CLOUD_USERNAME_BYTES) return 'bad-username';
  if (!password || password.length < MIN_CLOUD_PASSWORD_LENGTH) return 'weak-password';
  return null;
};

const REASONS = {
  'auth/email-already-in-use': 'taken',
  'auth/weak-password': 'weak-password',
  // With email-enumeration protection on, an unknown account and a wrong password both
  // come back as invalid-credential, so they cannot be told apart.
  'auth/invalid-credential': 'invalid-credentials',
  'auth/invalid-login-credentials': 'invalid-credentials',
  'auth/wrong-password': 'invalid-credentials',
  'auth/user-not-found': 'invalid-credentials',
  'auth/network-request-failed': 'offline',
  'auth/too-many-requests': 'throttled',
  'auth/operation-not-allowed': 'disabled',
  'auth/admin-restricted-operation': 'disabled',
  'auth/configuration-not-found': 'disabled',
};

const toFailure = (error) => {
  const reason = REASONS[error && error.code] || 'error';
  if (reason === 'error') {
    console.warn('Cloud auth error:', error && error.code ? error.code : error);
  }
  return { ok: false, reason };
};

// The signed-in cloud account: { uid, username }. `username` is the app's own username,
// i.e. the key local storage uses, so callers can check a request is for this account.
let cloudUser = null;
let pending = null;
// Bumped on sign-out so a sign-in that was still in flight cannot revive the session.
let generation = 0;

export const getCloudUser = () => cloudUser;

/** Re-label the session once the canonical username is known (after a cloud sign-in). */
export const setCloudUsername = (username) => {
  if (cloudUser) cloudUser = { ...cloudUser, username };
};

const startSession = (credential, username, startedAt) => {
  if (startedAt !== generation) {
    signOut(auth).catch(() => {});
    return { ok: false, reason: 'cancelled' };
  }
  cloudUser = { uid: credential.user.uid, username };
  return { ok: true, uid: credential.user.uid };
};

export const signUpToCloud = async (username, password) => {
  if (!isCloudAuthAvailable()) return { ok: false, reason: 'unavailable' };
  const invalid = checkCloudCredentials(username, password);
  if (invalid) return { ok: false, reason: invalid };
  const startedAt = generation;
  try {
    const credential = await createUserWithEmailAndPassword(auth, usernameToEmail(username), password);
    return startSession(credential, username, startedAt);
  } catch (error) {
    return toFailure(error);
  }
};

export const signInToCloud = async (username, password) => {
  if (!isCloudAuthAvailable()) return { ok: false, reason: 'unavailable' };
  if (!normaliseUsername(username) || !password) return { ok: false, reason: 'invalid-credentials' };
  const startedAt = generation;
  try {
    const credential = await signInWithEmailAndPassword(auth, usernameToEmail(username), password);
    return startSession(credential, username, startedAt);
  } catch (error) {
    return toFailure(error);
  }
};

export const signOutOfCloud = async () => {
  generation += 1;
  cloudUser = null;
  pending = null;
  if (!isCloudAuthAvailable()) return;
  try {
    await signOut(auth);
  } catch (error) {
    console.warn('Cloud sign-out failed:', error);
  }
};

/**
 * Make sure there is a cloud session for a user who is already signed in locally.
 * Signs in; if the cloud account does not exist yet (older local accounts, or an offline
 * sign-up) it is created now. If the account exists with a different password (e.g. the
 * password was reset on this device only) the result is { ok: false, reason: 'password-mismatch' }
 * and sync stays paused for that account.
 */
export const ensureCloudSession = (username, password) => {
  if (!isCloudAuthAvailable()) return Promise.resolve({ ok: false, reason: 'unavailable' });
  if (cloudUser && cloudUser.username === username) return Promise.resolve({ ok: true, uid: cloudUser.uid });
  if (pending && pending.username === username) return pending.promise;

  const promise = (async () => {
    const signedIn = await signInToCloud(username, password);
    if (signedIn.ok || signedIn.reason !== 'invalid-credentials') return signedIn;

    const created = await signUpToCloud(username, password);
    if (created.reason === 'taken') return { ok: false, reason: 'password-mismatch' };
    return created;
  })();

  pending = { username, promise };
  const clear = () => {
    if (pending && pending.promise === promise) pending = null;
  };
  promise.then(clear, clear);
  return promise;
};
