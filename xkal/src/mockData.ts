import { Product, DailyLog, UserConfig, Recipe, Exercise, Routine } from './types';

// Default predefined products
export const DEFAULT_PRODUCTS: Product[] = [
  { id: '1', name: 'Huevo entero (L)', calories: 74, protein: 6.3, servingName: 'unidad' },
  { id: '2', name: 'Pechuga de Pollo', calories: 165, protein: 31.0, servingName: '100g' },
  { id: '3', name: 'Arroz Blanco Cocido', calories: 130, protein: 2.7, servingName: '100g' },
  { id: '4', name: 'Atún al Natural', calories: 116, protein: 26.0, servingName: 'lata (85g)' },
  { id: '5', name: 'Avena en Copos', calories: 379, protein: 13.5, servingName: '100g' },
  { id: '6', name: 'Plátano Mediano', calories: 105, protein: 1.3, servingName: 'unidad' },
  { id: '7', name: 'Proteína de Suero (Whey)', calories: 120, protein: 24.0, servingName: 'cazo (30g)' },
  { id: '8', name: 'Leche Desnatada', calories: 35, protein: 3.4, servingName: '100ml' },
  { id: '9', name: 'Almendras', calories: 579, protein: 21.0, servingName: '100g' },
  { id: '10', name: 'Manzana Mediana', calories: 72, protein: 0.3, servingName: 'unidad' },
  { id: '11', name: 'Pan Integral', calories: 250, protein: 9.0, servingName: '100g' },
  { id: '12', name: 'Aceite de Oliva', calories: 884, protein: 0.0, servingName: 'cucharada (10ml)' }
];

// Default predefined recipes
export const DEFAULT_RECIPES: Recipe[] = [
  {
    id: 'r1',
    name: 'Revuelto de Dos Huevos y Atún',
    portions: 1,
    servingName: 'plato',
    ingredients: [
      { productId: '1', name: 'Huevo entero (L)', calories: 74, protein: 6.3, servingName: 'unidad', servings: 2 },
      { productId: '4', name: 'Atún al Natural', calories: 116, protein: 26.0, servingName: 'lata (85g)', servings: 1 },
      { productId: '12', name: 'Aceite de Oliva', calories: 884, protein: 0.0, servingName: 'cucharada (10ml)', servings: 0.5 }
    ]
  },
  {
    id: 'r2',
    name: 'Batido Fit Avena-Plátano-Whey',
    portions: 2,
    servingName: 'vaso grande',
    ingredients: [
      { productId: '5', name: 'Avena en Copos', calories: 379, protein: 13.5, servingName: '100g', servings: 0.6 }, // 60g
      { productId: '6', name: 'Plátano Mediano', calories: 105, protein: 1.3, servingName: 'unidad', servings: 1 },
      { productId: '7', name: 'Proteína de Suero (Whey)', calories: 120, protein: 24.0, servingName: 'cazo (30g)', servings: 1 },
      { productId: '8', name: 'Leche Desnatada', calories: 35, protein: 3.4, servingName: '100ml', servings: 2.5 } // 250ml
    ]
  }
];

// Default configurations
export const DEFAULT_CONFIG: UserConfig = {
  maintenance: 2200,
  goal: 'deficit',
  adjustmentValue: 400, // Deficit of 400 kcal
  proteinTarget: 140, // 140 grams
  weight: 78.5, // kg
  stepsGoal: 10000 // default steps target
};

// Generate realistic history for the past 14 days
export function generateMockHistory(config: UserConfig): DailyLog[] {
  const history: DailyLog[] = [];
  const targetCalories = config.goal === 'deficit' 
    ? config.maintenance - config.adjustmentValue 
    : config.goal === 'superavit' 
    ? config.maintenance + config.adjustmentValue 
    : config.maintenance;

  const today = new Date();
  
  // Create logs for the last 14 days (excluding today)
  for (let i = 14; i >= 1; i--) {
    const date = new Date();
    date.setDate(today.getDate() - i);
    const dateString = date.toISOString().split('T')[0];

    // Seed state variation
    const variationKcal = Math.floor((Math.random() - 0.5) * 400); // +/- 200 kcal
    const variationProtein = Math.floor((Math.random() - 0.5) * 30); // +/- 15g
    const actualCalories = targetCalories + variationKcal;
    const actualProtein = config.proteinTarget + variationProtein;
    
    // Slight fluctuation in weight
    const weightFluctuation = Math.round((config.weight - (i * 0.08) + (Math.random() * 0.3)) * 10) / 10;

    // Steps fluctuation (around target)
    const dailySteps = Math.floor(Math.random() * 7000) + 5000; // 5000 to 12000 steps

    // Mock workouts on some days (even days of historical logs)
    const workoutsList = i % 2 === 0 ? [
      {
        id: `w-${dateString}`,
        name: i % 4 === 0 ? 'Rutina Empuje A' : 'Rutina Tirón B',
        timestamp: `${dateString}T18:30:00.000Z`,
        duration: 45 + Math.floor(Math.random() * 30),
        exercises: [
          {
            id: `ex1-${dateString}`,
            exerciseId: 'basic-1',
            name: i % 4 === 0 ? 'Press de Banca' : 'Dominadas',
            sets: [
              { reps: 10, weight: i % 4 === 0 ? 60 : 0 },
              { reps: 10, weight: i % 4 === 0 ? 65 : 0 },
              { reps: 8 , weight: i % 4 === 0 ? 70 : 0 }
            ]
          },
          {
            id: `ex2-${dateString}`,
            exerciseId: 'basic-2',
            name: i % 4 === 0 ? 'Press Militar' : 'Remo con barra',
            sets: [
              { reps: 12, weight: i % 4 === 0 ? 30 : 50 },
              { reps: 10, weight: i % 4 === 0 ? 35 : 55 }
            ]
          }
        ]
      }
    ] : [];

    // Create a few realistic log entries for that day
    const entries = [
      {
        id: `m1-${dateString}`,
        name: 'Desayuno (Avena con leche y plátano)',
        calories: Math.round(actualCalories * 0.25),
        protein: Math.round(actualProtein * 0.15),
        servings: 1,
        timestamp: `${dateString}T08:30:00.000Z`
      },
      {
        id: `m2-${dateString}`,
        name: 'Comida (Pollo con arroz y aguacate)',
        calories: Math.round(actualCalories * 0.40),
        protein: Math.round(actualProtein * 0.45),
        servings: 1,
        timestamp: `${dateString}T14:15:00.000Z`
      },
      {
        id: `m3-${dateString}`,
        name: 'Merienda (Batido Whey + Almendras)',
        calories: Math.round(actualCalories * 0.15),
        protein: Math.round(actualProtein * 0.30),
        servings: 1,
        timestamp: `${dateString}T18:00:00.000Z`
      },
      {
        id: `m4-${dateString}`,
        name: 'Cena ligera cocinada',
        calories: Math.round(actualCalories * 0.20),
        protein: Math.round(actualProtein * 0.10),
        servings: 1,
        timestamp: `${dateString}T21:30:00.000Z`
      }
    ];

    history.push({
      date: dateString,
      entries,
      weight: weightFluctuation,
      steps: dailySteps,
      workouts: workoutsList
    });
  }

  return history;
}

// Default predefined exercises
export const DEFAULT_EXERCISES: Exercise[] = [
  { id: 'ex-1', name: 'Press de Banca', category: 'Pecho', notes: 'Mantener retracción escapular y empujar con fuerza.' },
  { id: 'ex-2', name: 'Sentadilla Trasera', category: 'Piernas', notes: 'Bajar controlado rompiendo los 90 grados si es posible.' },
  { id: 'ex-3', name: 'Dominadas', category: 'Espalda', notes: 'Colgarse completo y subir intentando llevar el pecho a la barra.' },
  { id: 'ex-5', name: 'Press Militar', category: 'Hombros', notes: 'Empuje vertical estricto con barra de pie.' },
  { id: 'ex-6', name: 'Remo con Mancuerna', category: 'Espalda', notes: 'Tracción al costado con apoyo en banco.' },
  { id: 'ex-7', name: 'Zancadas con Mancuernas', category: 'Piernas', notes: 'Paso largo manteniendo el equilibrio.' },
  { id: 'ex-8', name: 'Curl de Bíceps con Barra', category: 'Brazos', notes: 'No balancear el torso para ejecutar el movimiento.' },
  { id: 'ex-9', name: 'Tríceps en Polea Alta', category: 'Brazos', notes: 'Extensión de codo manteniendo el brazo fijo.' },
  { id: 'ex-10', name: 'Plancha Abdominal', category: 'Core', notes: 'Apretar core, glúteos y mantener espalda recta.' }
];

// Default predefined routines
export const DEFAULT_ROUTINES: Routine[] = [
  {
    id: 'rout-1',
    name: 'Fuerza Superior (Torso)',
    description: 'Entrenamiento enfocado en el tren superior para empujes y tirón.',
    exercises: [
      { id: 're-1', exerciseId: 'ex-1', name: 'Press de Banca', sets: 4, reps: '8-10', weight: 60 },
      { id: 're-2', exerciseId: 'ex-3', name: 'Dominadas', sets: 4, reps: '8-10', weight: 0 },
      { id: 're-3', exerciseId: 'ex-5', name: 'Press Militar', sets: 3, reps: '10-12', weight: 35 },
      { id: 're-4', exerciseId: 'ex-6', name: 'Remo con Mancuerna', sets: 3, reps: '12', weight: 22 }
    ]
  },
  {
    id: 'rout-2',
    name: 'Desarrollo Inferior (Pierna)',
    description: 'Rutina básica para cuádriceps, glúteos y femoral.',
    exercises: [
      { id: 're-5', exerciseId: 'ex-2', name: 'Sentadilla Trasera', sets: 4, reps: '8-10', weight: 80 },
      { id: 're-6', exerciseId: 'ex-7', name: 'Zancadas con Mancuernas', sets: 3, reps: '12', weight: 16 },
      { id: 're-7', exerciseId: 'ex-10', name: 'Plancha Abdominal', sets: 3, reps: '60s', weight: 0 }
    ]
  }
];
