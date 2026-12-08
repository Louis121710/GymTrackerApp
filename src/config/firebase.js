import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

/**
 * Firebase is OPTIONAL.
 *
 * The app stores everything in AsyncStorage and works fully offline. If - and only if -
 * the EXPO_PUBLIC_FIREBASE_* variables below are set (see .env.example), data is also
 * mirrored to Firestore in the background.
 *
 * No config is stored in the repository. Note: these variables are inlined into the
 * client bundle at build time, so treat them as public identifiers and protect your
 * data with Firestore security rules, not by hiding the values.
 */
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let app = null;
let db = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    db = getFirestore(app);
  } catch (error) {
    console.warn('Firebase initialisation failed; continuing with local storage only.', error);
    app = null;
    db = null;
  }
}

export { app, db };
export default { app, db, isConfigured: db !== null };
