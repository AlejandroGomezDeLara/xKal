/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Settings, 
  TrendingUp, 
  Home, 
  BookOpen, 
  Dumbbell 
} from 'lucide-react';

import { Product, DailyLog, LogEntry, UserConfig, Recipe, RecipeIngredient, Exercise, Routine, LoggedWorkout, RoutineExercise, LoggedExercise } from './types';
import { DEFAULT_PRODUCTS, DEFAULT_CONFIG, DEFAULT_RECIPES, DEFAULT_EXERCISES, DEFAULT_ROUTINES } from './mockData';
import { toDateKey } from './utils/dates';
import { createEmptyDailyLog, normalizeLogs } from './utils/logs';

// Subcomponents import
import Inicio from './components/Inicio';
import Productos from './components/Productos';
import Entrenamiento from './components/Entrenamiento';
import Progreso from './components/Progreso';
import Ajustes from './components/Ajustes';

type SharedRecipesPayload = {
  version: 1;
  type: 'recipes';
  exportedAt: string;
  recipes: Recipe[];
};

type SharedRoutinesPayload = {
  version: 1;
  type: 'routines';
  exportedAt: string;
  routines: Routine[];
};

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'inicio' | 'productos' | 'entrenamiento' | 'progreso' | 'ajustes'>('inicio');

  // Theme state — read from localStorage immediately to avoid flash
  const [theme, setTheme] = useState<'dark' | 'light'>(
    () => (localStorage.getItem('xkal_theme') as 'dark' | 'light') || 'dark'
  );

  // Toast notifications state
  const [toasts, setToasts] = useState<Array<{ id: string; message: string; type: 'success' | 'info' | 'error' }>>([]);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  // Core App states
  const [config, setConfig] = useState<UserConfig>(DEFAULT_CONFIG);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [logs, setLogs] = useState<DailyLog[]>([]);

  // State loading flag
  const [isReady, setIsReady] = useState(false);

  // Apply theme to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('xkal_theme', next);
  };

  // Initialize from LocalStorage
  useEffect(() => {
    try {
      const storedConfig = localStorage.getItem('xkal_config');
      const storedProducts = localStorage.getItem('xkal_products');
      const storedRecipes = localStorage.getItem('xkal_recipes');
      const storedExercises = localStorage.getItem('xkal_exercises');
      const storedRoutines = localStorage.getItem('xkal_routines');
      const storedLogs = localStorage.getItem('xkal_logs');

      let activeConfig = DEFAULT_CONFIG;
      if (storedConfig) {
        activeConfig = JSON.parse(storedConfig);
        // Ensure stepsGoal exists on parsed config
        if (activeConfig.stepsGoal === undefined) {
          activeConfig.stepsGoal = 10000;
        }
        setConfig(activeConfig);
      }

      if (storedProducts) {
        setProducts(JSON.parse(storedProducts));
      } else {
        localStorage.setItem('xkal_products', JSON.stringify(DEFAULT_PRODUCTS));
      }

      if (storedRecipes) {
        setRecipes(JSON.parse(storedRecipes));
      } else {
        setRecipes(DEFAULT_RECIPES);
        localStorage.setItem('xkal_recipes', JSON.stringify(DEFAULT_RECIPES));
      }

      if (storedExercises) {
        setExercises(JSON.parse(storedExercises));
      } else {
        setExercises(DEFAULT_EXERCISES);
        localStorage.setItem('xkal_exercises', JSON.stringify(DEFAULT_EXERCISES));
      }

      if (storedRoutines) {
        setRoutines(JSON.parse(storedRoutines));
      } else {
        setRoutines(DEFAULT_ROUTINES);
        localStorage.setItem('xkal_routines', JSON.stringify(DEFAULT_ROUTINES));
      }

      if (storedLogs) {
        const parsedLogs = normalizeLogs(JSON.parse(storedLogs));
        setLogs(parsedLogs);
        localStorage.setItem('xkal_logs', JSON.stringify(parsedLogs));
      } else {
        setLogs([]);
        localStorage.setItem('xkal_logs', JSON.stringify([]));
      }
    } catch (err) {
      console.error('Failed to unpack localStorage states:', err);
    } finally {
      setIsReady(true);
    }
  }, []);

  // Sync to database/localstorage on changes
  const saveConfig = (newConfig: UserConfig) => {
    setConfig(newConfig);
    localStorage.setItem('xkal_config', JSON.stringify(newConfig));
  };

  const saveProducts = (newProducts: Product[]) => {
    setProducts(newProducts);
    localStorage.setItem('xkal_products', JSON.stringify(newProducts));
  };

  const saveRecipes = (newRecipes: Recipe[]) => {
    setRecipes(newRecipes);
    localStorage.setItem('xkal_recipes', JSON.stringify(newRecipes));
  };

  const saveExercises = (newExercises: Exercise[]) => {
    setExercises(newExercises);
    localStorage.setItem('xkal_exercises', JSON.stringify(newExercises));
  };

  const saveRoutines = (newRoutines: Routine[]) => {
    setRoutines(newRoutines);
    localStorage.setItem('xkal_routines', JSON.stringify(newRoutines));
  };

  const saveLogs = (newLogs: DailyLog[]) => {
    const normalizedLogs = normalizeLogs(newLogs);
    setLogs(normalizedLogs);
    localStorage.setItem('xkal_logs', JSON.stringify(normalizedLogs));
  };

  // Get or initialize today's log object
  const todayDateString = toDateKey(new Date());
  const todayLog = logs.find(l => l.date === todayDateString) || createEmptyDailyLog(todayDateString);

  // 1. Logs modifications handlers
  const handleAddLogEntry = (
    name: string, 
    calories: number, 
    protein: number, 
    servings: number, 
    productId?: string,
    recipeId?: string
  ) => {
    const newEntry: LogEntry = {
      id: Math.random().toString(36).substring(2, 9),
      name,
      productId,
      recipeId,
      calories,
      protein,
      servings,
      timestamp: new Date().toISOString()
    };

    let updatedLogs: DailyLog[];

    const existingLogIndex = logs.findIndex(l => l.date === todayDateString);
    if (existingLogIndex >= 0) {
      const updatedTodayLog = {
        ...logs[existingLogIndex],
        entries: [...logs[existingLogIndex].entries, newEntry]
      };
      updatedLogs = [...logs];
      updatedLogs[existingLogIndex] = updatedTodayLog;
    } else {
      updatedLogs = [...logs, {
        date: todayDateString,
        entries: [newEntry],
        weight: undefined
      }];
    }

    saveLogs(updatedLogs);
    showToast(`Añadido: ${name} (${calories} kcal)`);
  };

  const handleDeleteLogEntry = (id: string) => {
    const existingLogIndex = logs.findIndex(l => l.date === todayDateString);
    if (existingLogIndex === -1) return;

    const entryToDelete = logs[existingLogIndex].entries.find(e => e.id === id);
    const filteredEntries = logs[existingLogIndex].entries.filter(e => e.id !== id);
    
    const updatedTodayLog = {
      ...logs[existingLogIndex],
      entries: filteredEntries
    };

    const updatedLogs = [...logs];
    updatedLogs[existingLogIndex] = updatedTodayLog;

    saveLogs(updatedLogs);
    if (entryToDelete) {
      showToast(`Eliminado: ${entryToDelete.name}`, 'info');
    } else {
      showToast('Registro eliminado de tu diario', 'info');
    }
  };

  const handleUpdateTodayWeight = (weight: number) => {
    let updatedLogs: DailyLog[];
    const existingLogIndex = logs.findIndex(l => l.date === todayDateString);

    if (existingLogIndex >= 0) {
      updatedLogs = [...logs];
      updatedLogs[existingLogIndex] = {
        ...logs[existingLogIndex],
        weight
      };
    } else {
      updatedLogs = [...logs, {
        date: todayDateString,
        entries: [],
        weight
      }];
    }

    // Also update base weight config
    saveConfig({
      ...config,
      weight
    });
    saveLogs(updatedLogs);
    showToast(`Peso actualizado a ${weight} kg`, 'success');
  };

  // 2. Predefined products catalog handlers
  const handleCreateProduct = (
    name: string, 
    calories: number, 
    protein: number, 
    servingName?: string
  ) => {
    const newProduct: Product = {
      id: Math.random().toString(36).substring(2, 9),
      name,
      calories,
      protein,
      servingName
    };
    saveProducts([...products, newProduct]);
    showToast(`Comida "${name}" guardada en el catálogo`, 'success');
  };

  const handleUpdateProduct = (updatedProd: Product) => {
    const newProductsList = products.map(p => p.id === updatedProd.id ? updatedProd : p);
    saveProducts(newProductsList);
    showToast(`Comida "${updatedProd.name}" actualizada`, 'success');
  };

  const handleDeleteProduct = (id: string) => {
    const prod = products.find(p => p.id === id);
    const filtered = products.filter(p => p.id !== id);
    saveProducts(filtered);
    showToast(`Comida "${prod ? prod.name : ''}" eliminada`, 'info');
  };

  // Adding product straight to today using product metadata
  const handleLogFromCatalog = (product: Product, servings: number) => {
    handleAddLogEntry(
      product.name,
      Math.round(product.calories * servings),
      Math.round(product.protein * servings),
      servings,
      product.id
    );
  };

  // 3. Predefined recipes handlers
  const handleCreateRecipe = (
    name: string,
    portions: number,
    ingredients: RecipeIngredient[],
    servingName?: string,
    tag?: 'sabroso' | 'fit' | 'neutral'
  ) => {
    const newRecipe: Recipe = {
      id: 'rec-' + Math.random().toString(36).substring(2, 9),
      name,
      portions,
      ingredients,
      servingName,
      tag: tag || 'fit'
    };
    saveRecipes([...recipes, newRecipe]);
    showToast(`Receta "${name}" creada en tu recetario`, 'success');
  };

  const handleUpdateRecipe = (updatedRecipe: Recipe) => {
    const newRecipesList = recipes.map(r => r.id === updatedRecipe.id ? updatedRecipe : r);
    saveRecipes(newRecipesList);
    showToast(`Receta "${updatedRecipe.name}" actualizada`, 'success');
  };

  const handleDeleteRecipe = (id: string) => {
    const rec = recipes.find(r => r.id === id);
    const filtered = recipes.filter(r => r.id !== id);
    saveRecipes(filtered);
    showToast(`Receta "${rec ? rec.name : ''}" eliminada`, 'info');
  };

  const handleLogRecipeFromCatalog = (recipe: Recipe, servings: number) => {
    // Math out nutrients based on specified servings/portions consumed
    const totalCal = recipe.ingredients.reduce((sum, ing) => sum + (ing.calories * ing.servings), 0);
    const totalProt = recipe.ingredients.reduce((sum, ing) => sum + (ing.protein * ing.servings), 0);

    const baseCal = totalCal / recipe.portions;
    const baseProt = totalProt / recipe.portions;

    handleAddLogEntry(
      recipe.name,
      Math.round(baseCal * servings),
      Math.round(baseProt * servings),
      servings,
      undefined,
      recipe.id
    );
  };

  // 4. Daily steps tracking
  const handleUpdateTodaySteps = (steps: number) => {
    let updatedLogs: DailyLog[];
    const existingLogIndex = logs.findIndex(l => l.date === todayDateString);

    if (existingLogIndex >= 0) {
      updatedLogs = [...logs];
      updatedLogs[existingLogIndex] = {
        ...logs[existingLogIndex],
        steps
      };
    } else {
      updatedLogs = [...logs, {
        date: todayDateString,
        entries: [],
        weight: undefined,
        steps,
        workouts: []
      }];
    }
    saveLogs(updatedLogs);
  };

  // 5. Exercises database CRUD
  const handleCreateExercise = (name: string, category: string, notes?: string) => {
    const newEx: Exercise = {
      id: 'ex-' + Math.random().toString(36).substring(2, 9),
      name,
      category,
      notes
    };
    saveExercises([...exercises, newEx]);
  };

  const handleUpdateExercise = (updatedEx: Exercise) => {
    const updated = exercises.map(ex => ex.id === updatedEx.id ? updatedEx : ex);
    saveExercises(updated);
  };

  const handleDeleteExercise = (id: string) => {
    const updated = exercises.filter(ex => ex.id !== id);
    saveExercises(updated);
  };

  // 6. Routines database CRUD
  const handleCreateRoutine = (name: string, description: string, routineExercises: RoutineExercise[]) => {
    const newRoutine: Routine = {
      id: 'rout-' + Math.random().toString(36).substring(2, 9),
      name,
      description,
      exercises: routineExercises
    };
    saveRoutines([...routines, newRoutine]);
  };

  const handleUpdateRoutine = (updatedRoutine: Routine) => {
    const updated = routines.map(r => r.id === updatedRoutine.id ? updatedRoutine : r);
    saveRoutines(updated);
  };

  const handleDeleteRoutine = (id: string) => {
    const updated = routines.filter(r => r.id !== id);
    saveRoutines(updated);
  };

  const handleImportRecipes = (importedRecipes: Recipe[]) => {
    const existingNames = new Set(recipes.map((recipe) => recipe.name.trim().toLowerCase()));
    const normalizedImports = importedRecipes
      .filter((recipe) => recipe.name?.trim() && recipe.ingredients?.length)
      .filter((recipe) => !existingNames.has(recipe.name.trim().toLowerCase()))
      .map((recipe) => ({
        ...recipe,
        id: 'rec-' + Math.random().toString(36).substring(2, 9),
      }));

    if (normalizedImports.length === 0) {
      showToast('No hay recetas nuevas para importar', 'info');
      return;
    }

    saveRecipes([...recipes, ...normalizedImports]);
    showToast(`${normalizedImports.length} recetas importadas`, 'success');
  };

  const handleImportProducts = (importedProducts: Product[]) => {
    const existingNames = new Set(products.map((product) => product.name.trim().toLowerCase()));
    const normalizedImports = importedProducts
      .filter((product) => product.name?.trim())
      .filter((product) => !existingNames.has(product.name.trim().toLowerCase()))
      .map((product) => ({
        ...product,
        id: Math.random().toString(36).substring(2, 9),
      }));

    if (normalizedImports.length === 0) {
      return;
    }

    saveProducts([...products, ...normalizedImports]);
    showToast(`${normalizedImports.length} alimentos importados`, 'success');
  };

  const handleImportRoutines = (importedRoutines: Routine[]) => {
    const existingNames = new Set(routines.map((routine) => routine.name.trim().toLowerCase()));
    const normalizedImports = importedRoutines
      .filter((routine) => routine.name?.trim() && routine.exercises?.length)
      .filter((routine) => !existingNames.has(routine.name.trim().toLowerCase()))
      .map((routine) => ({
        ...routine,
        id: 'rout-' + Math.random().toString(36).substring(2, 9),
        exercises: routine.exercises.map((exercise, index) => ({
          ...exercise,
          id: exercise.id || `re-${Date.now()}-${index}`,
        })),
      }));

    if (normalizedImports.length === 0) {
      showToast('No hay entrenamientos nuevos para importar', 'info');
      return;
    }

    saveRoutines([...routines, ...normalizedImports]);
    showToast(`${normalizedImports.length} entrenamientos importados`, 'success');
  };

  // 7. Completed workouts logging
  const handleAddTodayWorkout = (workoutName: string, durationMin: number, exercisesList: LoggedExercise[]) => {
    const newWorkout: LoggedWorkout = {
      id: 'work-' + Math.random().toString(36).substring(2, 9),
      name: workoutName,
      timestamp: new Date().toISOString(),
      duration: durationMin,
      exercises: exercisesList
    };

    let updatedLogs: DailyLog[];
    const existingLogIndex = logs.findIndex(l => l.date === todayDateString);

    if (existingLogIndex >= 0) {
      const todayLogObj = logs[existingLogIndex];
      const existingWorkouts = todayLogObj.workouts || [];
      updatedLogs = [...logs];
      updatedLogs[existingLogIndex] = {
        ...todayLogObj,
        workouts: [...existingWorkouts, newWorkout]
      };
    } else {
      updatedLogs = [...logs, {
        date: todayDateString,
        entries: [],
        weight: undefined,
        steps: undefined,
        workouts: [newWorkout]
      }];
    }
    saveLogs(updatedLogs);
  };

  const handleDeleteTodayWorkout = (workoutId: string) => {
    const existingLogIndex = logs.findIndex(l => l.date === todayDateString);
    if (existingLogIndex === -1) return;

    const todayLogObj = logs[existingLogIndex];
    if (!todayLogObj.workouts) return;

    const updatedWorkouts = todayLogObj.workouts.filter(w => w.id !== workoutId);
    
    const updatedLogs = [...logs];
    updatedLogs[existingLogIndex] = {
      ...todayLogObj,
      workouts: updatedWorkouts
    };
    saveLogs(updatedLogs);
  };

  if (!isReady) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-2 border-slate-800 border-t-lime-400 animate-spin mx-auto rounded-none" />
          <p className="text-xs font-mono uppercase tracking-widest text-slate-500">Cargando xKal...</p>
        </div>
      </div>
    );
  }

  const bottomTabHeight = 'calc(4.5rem + env(safe-area-inset-bottom))';
  const bottomContentInset = 'calc(1.25rem + 4.5rem + env(safe-area-inset-bottom))';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col items-center justify-start p-0 sm:py-6 md:py-10">
      
      {/* Dynamic iPhone/Sleek phone visual frame wrapper */}
      <div 
        id="app-display-frame"
        className="w-full max-w-lg bg-slate-950 sm:bg-slate-950 sm:border sm:border-slate-800/80 sm:rounded-none overflow-hidden flex flex-col h-screen sm:h-[840px] relative shadow-2xl shadow-black/80"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        
        {/* Sticky Header */}
        <header className="px-6 py-4 bg-slate-950 border-b border-slate-900 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <img
              src="/icons/icon-192.png"
              alt="xKal icon"
              className="w-10 h-10 rounded-[10px] border border-slate-800/80 shadow-[2px_2px_0px_0px_#1e293b]"
            />
            <div>
              <h1 className="text-lg font-black tracking-tight uppercase text-white m-0 leading-tight">xKal <span className="text-lime-400">Pro</span></h1>
              <p className="text-[10px] text-slate-400 font-mono uppercase tracking-widest leading-none">Fit Macro Tracker</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono bg-slate-900 text-lime-400 border border-slate-800 px-3 py-1 uppercase tracking-widest">
              {new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
            </span>
          </div>
        </header>

        {/* Scrollable View Content Port */}
        <main
          className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 scrollbar-none"
          style={{ paddingBottom: bottomContentInset }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.18 }}
              className="min-h-full"
            >
              {activeTab === 'inicio' && (
                <Inicio
                  config={config}
                  todayEntries={todayLog.entries}
                  predefinedProducts={products}
                  recipes={recipes}
                  onAddEntry={handleAddLogEntry}
                  onDeleteEntry={handleDeleteLogEntry}
                  onLogRecipe={handleLogRecipeFromCatalog}
                  logs={logs}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'productos' && (
                <Productos
                  products={products}
                  recipes={recipes}
                  config={config}
                  onCreateProduct={handleCreateProduct}
                  onUpdateProduct={handleUpdateProduct}
                  onDeleteProduct={handleDeleteProduct}
                  onLogFromCatalog={handleLogFromCatalog}
                  onCreateRecipe={handleCreateRecipe}
                  onUpdateRecipe={handleUpdateRecipe}
                  onDeleteRecipe={handleDeleteRecipe}
                  onLogRecipeFromCatalog={handleLogRecipeFromCatalog}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'entrenamiento' && (
                <Entrenamiento
                  exercises={exercises}
                  routines={routines}
                  todayWorkouts={todayLog.workouts || []}
                  onCreateExercise={handleCreateExercise}
                  onUpdateExercise={handleUpdateExercise}
                  onDeleteExercise={handleDeleteExercise}
                  onCreateRoutine={handleCreateRoutine}
                  onUpdateRoutine={handleUpdateRoutine}
                  onDeleteRoutine={handleDeleteRoutine}
                  onLogWorkout={handleAddTodayWorkout}
                  onDeleteLogWorkout={handleDeleteTodayWorkout}
                  config={config}
                  todaySteps={todayLog.steps}
                  onUpdateSteps={handleUpdateTodaySteps}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'progreso' && (
                <Progreso
                  config={config}
                  allLogs={logs}
                  todayWeight={todayLog.weight}
                  onUpdateWeight={handleUpdateTodayWeight}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'ajustes' && (
                <Ajustes
                  config={config}
                  recipes={recipes}
                  routines={routines}
                  products={products}
                  theme={theme}
                  onToggleTheme={handleToggleTheme}
                  onUpdateConfig={(newConf) => {
                    saveConfig(newConf);
                    showToast('Ajustes guardados correctamente', 'success');
                  }}
                  onImportRecipes={handleImportRecipes}
                  onImportRoutines={handleImportRoutines}
                  onImportProducts={handleImportProducts}
                  onShowToast={showToast}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Premium Bottom Tab Navbar Navigation */}
        <nav
          className="shrink-0 bg-slate-950/95 backdrop-blur-md border-t border-slate-900 px-2 flex items-center justify-around z-20"
          style={{
            height: bottomTabHeight,
            paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
          }}
        >

          {/* Tab: Inicio */}
          <button
            onClick={() => setActiveTab('inicio')}
            className={`flex flex-col items-center justify-center w-16 h-14 rounded-none transition cursor-pointer relative ${
              activeTab === 'inicio' ? 'text-lime-400 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Home className="w-5 h-5 mb-1" />
            <span className="text-[9px] font-mono uppercase tracking-wider">Inicio</span>
            {activeTab === 'inicio' && (
              <div className="absolute top-0 left-0 right-0 h-1 bg-lime-400" />
            )}
          </button>

          {/* Tab: Productos */}
          <button
            onClick={() => setActiveTab('productos')}
            className={`flex flex-col items-center justify-center w-16 h-14 rounded-none transition cursor-pointer relative ${
              activeTab === 'productos' ? 'text-lime-400 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-5 h-5 mb-1" />
            <span className="text-[9px] font-mono uppercase tracking-wider">Comidas</span>
            {activeTab === 'productos' && (
              <div className="absolute top-0 left-0 right-0 h-1 bg-lime-400" />
            )}
          </button>

          {/* Tab: Entrenamiento */}
          <button
            onClick={() => setActiveTab('entrenamiento')}
            className={`flex flex-col items-center justify-center w-16 h-14 rounded-none transition cursor-pointer relative ${
              activeTab === 'entrenamiento' ? 'text-lime-400 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Dumbbell className="w-5 h-5 mb-1" />
            <span className="text-[9px] font-mono uppercase tracking-wider">Entreno</span>
            {activeTab === 'entrenamiento' && (
              <div className="absolute top-0 left-0 right-0 h-1 bg-lime-400" />
            )}
          </button>

          {/* Tab: Progreso */}
          <button
            onClick={() => setActiveTab('progreso')}
            className={`flex flex-col items-center justify-center w-16 h-14 rounded-none transition cursor-pointer relative ${
              activeTab === 'progreso' ? 'text-lime-400 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <TrendingUp className="w-5 h-5 mb-1" />
            <span className="text-[9px] font-mono uppercase tracking-wider">Progreso</span>
            {activeTab === 'progreso' && (
              <div className="absolute top-0 left-0 right-0 h-1 bg-lime-400" />
            )}
          </button>

          {/* Tab: Ajustes */}
          <button
            onClick={() => setActiveTab('ajustes')}
            className={`flex flex-col items-center justify-center w-16 h-14 rounded-none transition cursor-pointer relative ${
              activeTab === 'ajustes' ? 'text-lime-400 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Settings className="w-5 h-5 mb-1" />
            <span className="text-[9px] font-mono uppercase tracking-wider">Ajustes</span>
            {activeTab === 'ajustes' && (
              <div className="absolute top-0 left-0 right-0 h-1 bg-lime-400" />
            )}
          </button>

        </nav>

        {/* Floating Toast Notification Popups */}
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 w-11/12 max-w-sm pointer-events-none flex flex-col gap-2">
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className={`pointer-events-auto p-3 border shadow-2xl flex items-center justify-between text-[10px] font-mono uppercase tracking-wide ${
                  toast.type === 'error'
                    ? 'bg-slate-950 border-rose-500/50 text-rose-400'
                    : toast.type === 'info'
                    ? 'bg-slate-950 border-sky-500/50 text-sky-400'
                    : 'bg-slate-950 border-lime-400/50 text-lime-400'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm">{toast.type === 'error' ? '⚠️' : toast.type === 'info' ? '🛈' : '✓'}</span>
                  <span className="leading-tight">{toast.message}</span>
                </div>
                <button
                  onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                  className="ml-4 pr-1 text-slate-500 hover:text-slate-200 text-[10px] cursor-pointer font-bold select-none p-1"
                >
                  ✕
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

      </div>

    </div>
  );
}
