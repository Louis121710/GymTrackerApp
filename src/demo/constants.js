/**
 * Demo mode constants.
 *
 * Demo mode signs in as a reserved user whose data lives under its own storage keys
 * (e.g. `gym_entries___demo__`), so it can never mix with a real user's data. The
 * username is reserved: sign-up rejects it, and demo data is never synced to Firebase.
 */
export const DEMO_USERNAME = '__demo__';

export const isDemoUser = (username) => username === DEMO_USERNAME;

// Friendly label for the reserved username
export const displayName = (username) => (isDemoUser(username) ? 'Demo User' : username);
