export interface Product {
  id: string;
  name: string;
  calories: number; // kcal
  protein: number; // grams
  servingName?: string; // e.g. "g", "unidad", "porción"
}

export interface LogEntry {
  id: string;
  name: string;
  productId?: string;
  recipeId?: string;
  calories: number; // final calories (base * servings)
  protein: number; // final protein (base * servings)
  servings: number;
  timestamp: string; // ISO String or similar
}

export interface RecipeIngredient {
  productId: string;
  name: string;       // snapshot copy for robustness
  calories: number;   // snapshot base calories
  protein: number;    // snapshot base protein
  servingName?: string;
  servings: number;   // quantity / multiplier of this base product used in the recipe
}

export interface Recipe {
  id: string;
  name: string;
  ingredients: RecipeIngredient[];
  portions: number;   // how many portions this recipe yields
  servingName?: string; // e.g., "ración", "plato", "unidad"
  tag?: 'sabroso' | 'fit' | 'neutral';
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  entries: LogEntry[];
  weight?: number;
  steps?: number; // daily steps
  workouts?: LoggedWorkout[]; // workouts logged today
}

export type GoalType = 'deficit' | 'superavit' | 'mantenimiento';

export interface UserConfig {
  maintenance: number;
  goal: GoalType;
  adjustmentValue: number; // offset kcal (e.g. 300 kcal for deficit)
  proteinTarget: number; // grams
  weight: number; // kg
  stepsGoal: number; // daily steps target
}

// Activity & Workout Tracking Types
export interface Exercise {
  id: string;
  name: string;
  category: string; // e.g. "Piernas", "Pecho", "Espalda", "Hombros", "Brazos", "Cardio", "Core"
  notes?: string;
}

export interface RoutineExercise {
  id: string; // unique ID in the context of this routine list
  exerciseId: string;
  name: string;
  sets: number;
  reps?: string; // e.g. "12" or "10-12"
  weight?: number; // target weight in kg
  restTime?: number; // target rest time in seconds
}

export interface Routine {
  id: string;
  name: string;
  description?: string;
  exercises: RoutineExercise[];
}

export interface LoggedSet {
  reps: number;
  weight?: number; // kg used
  actualRest?: number; // measured rest in seconds
  targetRest?: number; // target rest in seconds
}

export interface LoggedExercise {
  id: string;
  exerciseId: string;
  name: string;
  sets: LoggedSet[];
}

export interface LoggedWorkout {
  id: string;
  name: string; // Routine name or e.g., "Entrenamiento libre"
  timestamp: string;
  duration?: number; // duration in minutes
  exercises: LoggedExercise[];
}
