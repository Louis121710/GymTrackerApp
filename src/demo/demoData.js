/**
 * Sample data for "Try demo" mode.
 *
 * Everything is generated relative to "today" so streaks, charts and the calendar always
 * look current. The generator is deterministic (seeded PRNG), so the demo looks the same
 * every time. Object shapes mirror what the app itself writes to AsyncStorage:
 *   entries            -> AddRecordPage            (weight records)
 *   workoutTemplates   -> CustomWorkoutPage        (saved routines)
 *   workoutLogs        -> useWorkoutData.logWorkout (completed sessions with sets)
 *   personalRecords    -> storage.updatePersonalRecords
 *   bodyMeasurements   -> storage.addBodyMeasurement
 */
import { DEMO_USERNAME } from './constants';
import { calculateOneRepMax, calculateTotalVolume } from '../utils/workoutCalculations';

const WEEKS = 8;

// Deterministic PRNG (mulberry32)
const createRandom = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const round1 = (n) => Math.round(n * 10) / 10;

// Monday 00:00 of the week containing `date`
const startOfWeek = (date) => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  return d;
};

const WORKOUT_PLAN = [
  {
    key: 'push',
    day: 'Monday',
    dayOffset: 0,
    workoutType: ['Chest', 'Shoulders', 'Triceps'],
    exercises: [
      { name: 'Bench Press', weight: 60, reps: 8, sets: 4, step: 2.5 },
      { name: 'Incline Bench Press', weight: 45, reps: 10, sets: 3, step: 2.5 },
      { name: 'Overhead Press', weight: 35, reps: 8, sets: 3, step: 2.5 },
      { name: 'Tricep Pushdowns', weight: 25, reps: 12, sets: 3, step: 2.5 },
    ],
  },
  {
    key: 'pull',
    day: 'Wednesday',
    dayOffset: 2,
    workoutType: ['Back', 'Biceps'],
    exercises: [
      { name: 'Deadlift', weight: 100, reps: 5, sets: 3, step: 5 },
      { name: 'Barbell Row', weight: 60, reps: 8, sets: 4, step: 2.5 },
      { name: 'Lat Pulldown', weight: 55, reps: 10, sets: 3, step: 2.5 },
      { name: 'Bicep Curls', weight: 14, reps: 12, sets: 3, step: 1 },
    ],
  },
  {
    key: 'legs',
    day: 'Friday',
    dayOffset: 4,
    workoutType: ['Legs', 'Core'],
    exercises: [
      { name: 'Squats', weight: 80, reps: 6, sets: 4, step: 5 },
      { name: 'Romanian Deadlift', weight: 70, reps: 8, sets: 3, step: 5 },
      { name: 'Leg Press', weight: 140, reps: 10, sets: 3, step: 5 },
      { name: 'Calf Raises', weight: 50, reps: 12, sets: 4, step: 2.5 },
    ],
  },
];

// Templates show the current working weights (after all progression steps)
const buildTemplates = (firstWeekStart) => {
  const progression = Math.floor((WEEKS - 1) / 2);
  const strengthSets = (count, weight, reps) => Array.from({ length: count }, () => ({ weight, reps }));

  return [
    ...WORKOUT_PLAN.map((plan) => ({
      id: `demo-template-${plan.key}`,
      day: plan.day,
      workoutType: plan.workoutType,
      exercises: plan.exercises.map((exercise) => ({
        name: exercise.name,
        type: 'strength',
        sets: strengthSets(exercise.sets, exercise.weight + progression * exercise.step, exercise.reps),
      })),
      notes: '',
      timestamp: firstWeekStart.getTime(),
    })),
    {
      id: 'demo-template-conditioning',
      day: 'Saturday',
      workoutType: ['Cardio', 'Core'],
      exercises: [
        { name: 'Russian Twists', type: 'strength', sets: strengthSets(3, 8, 20) },
        { name: 'Leg Raises', type: 'strength', sets: strengthSets(3, 0, 15) },
        { name: 'Bicycle Crunches', type: 'strength', sets: strengthSets(3, 0, 20) },
        { name: 'Running', type: 'cardio', sets: [{ duration: 1500 }] },
      ],
      notes: 'Easy 20-30 minute run, then core finisher.',
      timestamp: firstWeekStart.getTime(),
    },
  ];
};

const NOTES = ['', '', '', 'Felt strong today', 'Short on sleep', 'Good session', '', 'New personal best!'];

export const buildDemoData = (now = new Date()) => {
  const random = createRandom(20260101);
  const thisWeekStart = startOfWeek(now);
  const firstWeekStart = new Date(thisWeekStart);
  firstWeekStart.setDate(firstWeekStart.getDate() - (WEEKS - 1) * 7);

  const at = (weekStart, dayOffset, hour, minute) =>
    new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + dayOffset, hour, minute).getTime();

  const entries = [];
  const workoutLogs = [];
  const templates = buildTemplates(firstWeekStart);

  for (let week = 0; week < WEEKS; week++) {
    const weekStart = new Date(firstWeekStart);
    weekStart.setDate(weekStart.getDate() + week * 7);

    // Weight check-ins: Mon / Wed / Fri / Sat, trending down with a small plateau mid-way
    [0, 2, 4, 5].forEach((dayOffset) => {
      const timestamp = at(weekStart, dayOffset, 7, 20 + Math.floor(random() * 25));
      if (timestamp > now.getTime()) return;
      const dayIndex = week * 7 + dayOffset;
      const plateau = week >= 4 && week <= 5 ? 0.35 : 0;
      const weight = round1(84.6 - dayIndex * 0.062 + plateau + (random() - 0.5) * 0.5);
      entries.push({
        id: `demo-entry-${timestamp}`,
        date: new Date(timestamp).toLocaleDateString(),
        body_weight: weight,
        did_cardio: dayOffset === 5 || (dayOffset === 2 && week % 2 === 0),
        notes: NOTES[Math.floor(random() * NOTES.length)],
        goalWeight: 75,
        timestamp,
      });
    });

    // Strength sessions: push / pull / legs with progressive overload every two weeks
    WORKOUT_PLAN.forEach((plan) => {
      const timestamp = at(weekStart, plan.dayOffset, 18, Math.floor(random() * 30));
      if (timestamp > now.getTime()) return;
      const progression = Math.floor(week / 2);
      const exercises = plan.exercises.map((exercise) => {
        const weight = exercise.weight + progression * exercise.step;
        const sets = Array.from({ length: exercise.sets }, (_, setIndex) => ({
          weight,
          reps: exercise.reps - (setIndex > 1 ? 1 : 0) - (random() < 0.25 ? 1 : 0),
        }));
        return { name: exercise.name, type: 'strength', sets };
      });
      workoutLogs.push({
        id: `demo-log-${timestamp}`,
        workoutId: `demo-template-${plan.key}`,
        day: plan.day,
        workoutType: plan.workoutType,
        exercises,
        notes: NOTES[Math.floor(random() * NOTES.length)],
        duration: 2700 + Math.floor(random() * 1500),
        totalVolume: calculateTotalVolume(exercises),
        date: new Date(timestamp).toLocaleDateString(),
        timestamp,
      });
    });
  }

  // Personal records, using the same rules as storage.updatePersonalRecords
  const personalRecords = {};
  workoutLogs.forEach((log) => {
    log.exercises.forEach((exercise) => {
      const key = exercise.name.toLowerCase();
      const pr = (personalRecords[key] ||= { maxWeight: 0, maxReps: 0, maxVolume: 0, maxOneRepMax: 0, lastUpdated: null });
      exercise.sets.forEach(({ weight, reps }) => {
        pr.maxWeight = Math.max(pr.maxWeight, weight);
        pr.maxReps = Math.max(pr.maxReps, reps);
        pr.maxVolume = Math.max(pr.maxVolume, weight * reps);
        pr.maxOneRepMax = Math.max(pr.maxOneRepMax, calculateOneRepMax(weight, reps));
      });
      pr.lastUpdated = log.timestamp;
    });
  });

  const measurementSnapshots = [
    { week: 0, bodyFat: '20.8', chest: '101', waist: '91', hips: '102', biceps: '35', thighs: '60' },
    { week: 3, bodyFat: '19.9', chest: '101.5', waist: '89.5', hips: '101', biceps: '35.5', thighs: '60.5' },
    { week: 7, bodyFat: '19.1', chest: '102', waist: '88', hips: '100.5', biceps: '36', thighs: '61' },
  ];
  const bodyMeasurements = measurementSnapshots.map(({ week, ...values }) => {
    const timestamp = at(firstWeekStart, week * 7, 8, 5);
    return {
      id: `demo-measurement-${week}`,
      timestamp: Math.min(timestamp, now.getTime()),
      date: new Date(Math.min(timestamp, now.getTime())).toLocaleDateString(),
      ...values,
    };
  });

  const profile = {
    username: DEMO_USERNAME,
    isDemo: true,
    email: '',
    height: '180',
    age: '27',
    goalWeight: '75',
    goal: 'lose_weight',
    bio: 'Sample profile for the interactive demo.',
    website: '',
    instagram: '',
    twitter: '',
    profileVisibility: 'private',
    memberSince: firstWeekStart.getTime(),
    bodyFat: '',
    chest: '',
    waist: '',
    hips: '',
    biceps: '',
    thighs: '',
  };

  return { profile, entries, workoutTemplates: templates, workoutLogs, personalRecords, bodyMeasurements };
};
