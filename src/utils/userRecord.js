/**
 * Shape of a local user record (the entries of `gym_users`).
 * Used by sign-up and when an account is restored from the cloud on a new device.
 */
export const buildNewUser = ({ username, password, email = '', ...overrides }) => ({
  username,
  password,
  email: email || '',
  height: '',
  age: '',
  goalWeight: '75',
  goal: 'lose_weight',
  bio: '',
  website: '',
  instagram: '',
  twitter: '',
  profileVisibility: 'public',
  memberSince: Date.now(),
  bodyFat: '',
  chest: '',
  waist: '',
  hips: '',
  biceps: '',
  thighs: '',
  ...overrides,
});
