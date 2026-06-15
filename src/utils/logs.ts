import { DailyLog } from '../types';
import { isValidDateKey } from './dates';

const LEGACY_SEED_ENTRIES = [
  { id: 'm1', name: 'Desayuno (Avena con leche y plátano)', time: 'T08:30:00.000Z' },
  { id: 'm2', name: 'Comida (Pollo con arroz y aguacate)', time: 'T14:15:00.000Z' },
  { id: 'm3', name: 'Merienda (Batido Whey + Almendras)', time: 'T18:00:00.000Z' },
  { id: 'm4', name: 'Cena ligera cocinada', time: 'T21:30:00.000Z' },
] as const;

const LEGACY_SEED_WORKOUT_NAMES = new Set(['Rutina Empuje A', 'Rutina Tirón B']);
const LEGACY_SEED_EXERCISE_NAMES = new Set([
  'Press de Banca',
  'Dominadas',
  'Press Militar',
  'Remo con barra',
]);

export function createEmptyDailyLog(date: string): DailyLog {
  return {
    date,
    entries: [],
  };
}

function mergeDailyLogs(current: DailyLog, incoming: DailyLog): DailyLog {
  return {
    date: current.date,
    entries: [...current.entries, ...incoming.entries],
    weight: incoming.weight ?? current.weight,
    steps: incoming.steps ?? current.steps,
    workouts: [...(current.workouts ?? []), ...(incoming.workouts ?? [])],
  };
}

function isLegacySeedLog(log: DailyLog): boolean {
  if (log.entries.length !== LEGACY_SEED_ENTRIES.length) {
    return false;
  }

  const matchesEntries = LEGACY_SEED_ENTRIES.every((entryBlueprint) =>
    log.entries.some(
      (entry) =>
        entry.id === `${entryBlueprint.id}-${log.date}` &&
        entry.name === entryBlueprint.name &&
        entry.timestamp === `${log.date}${entryBlueprint.time}`,
    ),
  );

  if (!matchesEntries) {
    return false;
  }

  const workouts = log.workouts ?? [];
  if (workouts.length > 1) {
    return false;
  }

  if (workouts.length === 0) {
    return true;
  }

  const [workout] = workouts;
  if (
    workout.id !== `w-${log.date}` ||
    workout.timestamp !== `${log.date}T18:30:00.000Z` ||
    !LEGACY_SEED_WORKOUT_NAMES.has(workout.name)
  ) {
    return false;
  }

  if (workout.exercises.length !== 2) {
    return false;
  }

  return workout.exercises.every(
    (exercise) =>
      LEGACY_SEED_EXERCISE_NAMES.has(exercise.name) &&
      (exercise.id === `ex1-${log.date}` || exercise.id === `ex2-${log.date}`),
  );
}

export function normalizeLogs(logs: DailyLog[]): DailyLog[] {
  const mergedByDate = new Map<string, DailyLog>();

  for (const log of logs) {
    if (!log || typeof log.date !== 'string' || !isValidDateKey(log.date)) {
      continue;
    }

    const normalizedLog: DailyLog = {
      date: log.date,
      entries: Array.isArray(log.entries) ? log.entries.filter(Boolean) : [],
      weight: typeof log.weight === 'number' ? log.weight : undefined,
      steps: typeof log.steps === 'number' ? log.steps : undefined,
      workouts: Array.isArray(log.workouts) ? log.workouts.filter(Boolean) : [],
    };

    const current = mergedByDate.get(normalizedLog.date);
    mergedByDate.set(
      normalizedLog.date,
      current ? mergeDailyLogs(current, normalizedLog) : normalizedLog,
    );
  }

  return [...mergedByDate.values()]
    .filter((log) => !isLegacySeedLog(log))
    .sort((a, b) => a.date.localeCompare(b.date));
}
