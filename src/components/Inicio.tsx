import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, Apple, Flame, Trophy, Search, Utensils, Info, X } from 'lucide-react';
import { Product, LogEntry, UserConfig, Recipe, DailyLog } from '../types';

interface InicioProps {
  config: UserConfig;
  todayEntries: LogEntry[];
  predefinedProducts: Product[];
  recipes: Recipe[];
  onAddEntry: (name: string, calories: number, protein: number, servings: number, productId?: string) => void;
  onDeleteEntry: (id: string) => void;
  onLogRecipe: (recipe: Recipe, servings: number) => void;
  logs?: DailyLog[];
  onShowToast?: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export default function Inicio({
  config,
  todayEntries,
  predefinedProducts,
  recipes = [],
  onAddEntry,
  onDeleteEntry,
  onLogRecipe,
  logs = [],
  onShowToast
}: InicioProps) {
  // Modal state
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showCustomAdd, setShowCustomAdd] = useState(false);

  // Custom entry
  const [customName, setCustomName] = useState('');
  const [customCalories, setCustomCalories] = useState('');
  const [customProtein, setCustomProtein] = useState('');

  // Unified search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productServings, setProductServings] = useState('1');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [recipeServings, setRecipeServings] = useState('1');

  // Calorie calculation
  const targetCalories = config.goal === 'deficit' 
    ? config.maintenance - config.adjustmentValue 
    : config.goal === 'superavit' 
      ? config.maintenance + config.adjustmentValue 
      : config.maintenance;

  const totalCaloriesConsumidas = todayEntries.reduce((acc, entry) => acc + entry.calories, 0);
  const totalProteinasConsumidas = todayEntries.reduce((acc, entry) => acc + entry.protein, 0);

  const caloriesRemaining = targetCalories - totalCaloriesConsumidas;
  const isOverCalorieLimit = caloriesRemaining < 0;

  // Level Up - Deficit calculation for 1 kg of fat loss (7.700 kcal)
  const KCAL_TO_LOSE_1KG = 7700;
  
  const getTodayDateStr = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayDateStr = getTodayDateStr();

  // Compute accumulated deficit from logs (excluding today to represent real completed progress)
  const cumulativeDeficit = (logs || []).reduce((total, log) => {
    if (log.date === todayDateStr) return total;
    
    // Sum previous days entries
    const caloriesEaten = log.entries.reduce((sum, e) => sum + e.calories, 0);
    if (caloriesEaten === 0) return total; // Unlogged day, ignore
    
    const deficitOfToday = config.maintenance - caloriesEaten;
    return total + deficitOfToday;
  }, 0);

  // Capped at 0 if no progress or net surplus ("si estás no avanzando sale a 0")
  const progressDeficit = Math.max(0, Math.round(cumulativeDeficit));
  const progressPercent = Math.min((progressDeficit / KCAL_TO_LOSE_1KG) * 100, 100);
  const remainingKcal = Math.max(0, KCAL_TO_LOSE_1KG - progressDeficit);

  // Circle percentage calculating
  const caloriePercentage = Math.min((totalCaloriesConsumidas / targetCalories) * 100, 100);
  const proteinPercentage = Math.min((totalProteinasConsumidas / config.proteinTarget) * 100, 100);

  // SVG Circle parameters
  const strokeWidth = 14;
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (caloriePercentage / 100) * circumference;

  // Filter products and recipes for quick search
  const filteredProducts = predefinedProducts.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredRecipes = recipes.filter(r =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCustomAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName || !customCalories) return;
    onAddEntry(customName, Math.round(parseFloat(customCalories)), Math.round(parseFloat(customProtein) || 0), 1);
    setCustomName('');
    setCustomCalories('');
    setCustomProtein('');
    setShowCustomAdd(false);
  };

  const handleProductAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const servs = parseFloat(productServings) || 1;
    onAddEntry(selectedProduct.name, Math.round(selectedProduct.calories * servs), Math.round(selectedProduct.protein * servs), servs, selectedProduct.id);
    setSelectedProduct(null);
    setProductServings('1');
    setSearchQuery('');
    setShowQuickAdd(false);
  };

  const handleRecipeAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecipe) return;
    const servs = parseFloat(recipeServings) || 1;
    onLogRecipe(selectedRecipe, servs);
    setSelectedRecipe(null);
    setRecipeServings('1');
    setSearchQuery('');
    setShowQuickAdd(false);
  };

  const openQuickAdd = () => {
    setShowQuickAdd(true);
    setShowCustomAdd(false);
    setShowAddMenu(false);
    setSearchQuery('');
    setSelectedProduct(null);
    setSelectedRecipe(null);
  };

  const openCustomAdd = () => {
    setShowCustomAdd(true);
    setShowQuickAdd(false);
    setShowAddMenu(false);
  };

  return (
    <div className="space-y-6 relative pb-28">
      {/* Target Gauge Dashboard */}
      <section className="space-y-5">
        <div className="absolute top-0 right-0 w-32 h-32 bg-lime-400/5 blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-center justify-around gap-6">
          {/* Circular Progress Gauge */}
          <div className="relative flex items-center justify-center">
            <svg className="w-48 h-48 transform -rotate-90">
              {/* Background circle */}
              <circle
                cx="96"
                cy="96"
                r={radius}
                className="stroke-slate-900 fill-none"
                strokeWidth={strokeWidth}
              />
              {/* Foreground circle with animation */}
              <motion.circle
                cx="96"
                cy="96"
                r={radius}
                className={`fill-none ${isOverCalorieLimit ? 'stroke-rose-500' : 'stroke-lime-400'}`}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                strokeLinecap="square"
              />
            </svg>
            
            {/* Value Counter in middle */}
            <div className="absolute text-center flex flex-col items-center">
              <span className="text-[10px] text-slate-400 font-mono uppercase tracking-widest font-bold">
                {isOverCalorieLimit ? 'Exceso' : 'Quedan'}
              </span>
              <span className={`text-3xl font-black font-mono tracking-tight ${isOverCalorieLimit ? 'text-rose-400' : 'text-lime-400'}`}>
                {Math.abs(caloriesRemaining)}
              </span>
              <span className="text-[10px] text-slate-400 font-mono uppercase tracking-widest font-bold">
                KCAL
              </span>
            </div>
          </div>

          {/* Quick Metrics & Targets stats */}
          <div className="flex-1 w-full space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-900/60 p-3.5 rounded-none border border-slate-800/80">
                <div className="flex items-center gap-1.5 text-slate-400 text-[10px] mb-1 font-mono uppercase tracking-wider font-bold">
                  <Flame className="w-3.5 h-3.5 text-lime-400" /> Consumo
                </div>
                <div className="text-lg font-black font-mono text-slate-100">{totalCaloriesConsumidas} <span className="text-xs text-slate-500 font-normal">kcal</span></div>
                <div className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">Meta: {targetCalories}</div>
              </div>
              
              <div className="bg-slate-900/60 p-3.5 rounded-none border border-slate-800/80">
                <div className="flex items-center gap-1.5 text-slate-400 text-[10px] mb-1 font-mono uppercase tracking-wider font-bold">
                  <Trophy className="w-3.5 h-3.5 text-lime-400" /> Objetivo
                </div>
                <div className="text-lg font-black font-mono text-slate-100">{targetCalories} <span className="text-xs text-slate-500 font-normal">kcal</span></div>
                <div className="text-[9px] font-mono text-lime-400 uppercase tracking-widest capitalize">{config.goal}</div>
              </div>
            </div>

            {/* Protein bar progress */}
            <div className="space-y-1.5 bg-slate-900/60 p-3.5 rounded-none border border-slate-800/80">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300 text-[10px] font-mono uppercase tracking-widest font-bold flex items-center gap-2">
                  <Utensils className="w-3.5 h-3.5 text-lime-400" /> Proteínas:
                </span>
                <span className="text-slate-100 font-bold font-mono">
                  {totalProteinasConsumidas}g <span className="text-slate-500 font-normal">/ {config.proteinTarget}g</span>
                </span>
              </div>
              <div className="w-full bg-slate-950 h-3 rounded-none overflow-hidden border border-slate-905">
                <motion.div 
                  className="bg-lime-400 h-full rounded-none"
                  initial={{ width: 0 }}
                  animate={{ width: `${proteinPercentage}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono">
                <span>PROGRESO: {Math.round(proteinPercentage)}%</span>
                <span>FALTAN: {Math.max(0, config.proteinTarget - totalProteinasConsumidas)}g</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center border-b border-slate-900 pb-2">
            <h3 className="font-bold text-slate-200 text-xs sm:text-xs font-mono uppercase tracking-widest flex items-center gap-2">
              <Apple className="w-4 h-4 text-lime-400" /> RECIÉN COMIDO HOY
            </h3>
            <span className="text-[10px] text-slate-500 font-mono uppercase">{todayEntries.length} alimentos</span>
          </div>

          {todayEntries.length === 0 ? (
            <div className="text-center py-12 bg-slate-950 border border-dashed border-slate-800 rounded-none">
              <p className="text-slate-400 text-xs font-mono">HOY NO TIENES ALIMENTOS REGISTRADOS.</p>
              <p className="text-[10px] text-slate-500 mt-1 font-mono uppercase tracking-tight">Usa el botón flotante para añadir productos o recetas.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {todayEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3 bg-slate-900 border border-slate-800/80 rounded-none flex items-center justify-between group hover:border-slate-700 transition"
                >
                  <div className="flex-1 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-100 text-xs sm:text-sm">{entry.name}</span>
                      {entry.servings !== 1 && (
                        <span className="text-[9px] px-1.5 py-0.5 bg-slate-950 border border-slate-850 text-lime-400 font-mono font-bold rounded-none">
                          x{entry.servings}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono uppercase tracking-widest block mt-0.5">
                      PROTEÍNAS: {entry.protein}g
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="font-bold text-lime-450 text-slate-100 text-xs sm:text-sm block">{entry.calories} kcal</span>
                      <span className="text-[9px] text-slate-500 font-mono">
                        {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    
                    <button
                      onClick={() => onDeleteEntry(entry.id)}
                      className="p-1.5 text-slate-600 hover:text-red-400 hover:bg-slate-950 border border-transparent hover:border-slate-800 rounded-none transition"
                      title="Eliminar registro"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Level Up: -1kg (Déficit Calórico Acumulado) */}
        {config.goal === 'deficit' && (
          <div className="border-t border-slate-900 pt-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex items-center justify-center p-1.5 bg-orange-500/10 border border-orange-500/20 text-orange-400">
                  <Flame className={`w-4 h-4 ${progressDeficit > 0 ? 'fill-orange-400 text-orange-500 animate-pulse' : 'text-slate-600'}`} />
                </span>
                <div>
                  <h4 className="text-xs font-black font-mono uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
                    SIGUIENTE NIVEL: -1KG
                  </h4>
                  <p className="text-[10px] text-slate-500 font-mono uppercase leading-tight">Avance según tu déficit calórico acumulado</p>
                </div>
              </div>
              <div className="flex items-baseline gap-1 sm:text-right">
                <span className="text-sm font-black font-mono text-lime-400">
                  {progressPercent.toFixed(1)}%
                </span>
                <span className="text-[9px] text-slate-500 font-mono uppercase">Completado</span>
              </div>
            </div>

            {/* Progress bar with glowing warmth */}
            <div className="relative w-full bg-slate-900 border border-slate-950 h-3.5 rounded-none overflow-hidden">
              <motion.div 
                className="bg-gradient-to-r from-orange-600 via-orange-500 to-amber-400 h-full rounded-none shadow-[0_0_12px_rgba(249,115,22,0.4)]"
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
              {/* Visual tick lines for dashboard decoration */}
              <div className="absolute inset-x-0 top-0 bottom-0 flex justify-between pointer-events-none text-[8px] font-mono text-slate-850 px-4">
                <span className="border-l border-slate-950 h-full" />
                <span className="border-l border-slate-950 h-full" />
                <span className="border-l border-slate-950 h-full" />
                <span className="border-l border-slate-950 h-full" />
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] font-mono leading-none">
              <span className="text-slate-350 font-semibold flex items-center gap-1">
                🔥 Llevas acumulado: <strong className="text-orange-400 font-bold font-mono">{progressDeficit.toLocaleString('es-ES')} kcal</strong>
              </span>
              <span className="text-slate-450 uppercase">
                Faltan: <strong className="text-slate-200 font-bold font-mono">{remainingKcal.toLocaleString('es-ES')} kcal</strong>
              </span>
            </div>

            {progressDeficit > 0 ? (
              <div className="text-[10px] leading-relaxed text-slate-400 bg-slate-900/40 border border-slate-900/60 p-2.5 uppercase font-mono flex items-center gap-2">
                <span className="text-base">🔥</span>
                <span>
                  ¡Sigue así! Estás a <strong className="text-lime-400 font-bold font-mono">{remainingKcal.toLocaleString('es-ES')} kcal</strong> de déficit de tu primer kilogramo perdido.
                </span>
              </div>
            ) : (
              <div className="text-[10px] leading-relaxed text-slate-500 bg-slate-900/20 border border-slate-900/40 p-2.5 uppercase font-mono flex items-center gap-2">
                <span className="text-slate-600 text-base">💤</span>
                <span>
                  Sin déficit registrado. Ayer no se generó ahorro de energía. ¡Ajusta tus comidas hoy para subir de nivel!
                </span>
              </div>
            )}

            {/* Weight fluctuation advice note */}
            <div className="text-[9px] leading-relaxed text-slate-450 bg-slate-950/40 border border-slate-900/60 p-3 font-sans space-y-1.5 rounded-none">
              <div className="flex items-center gap-1.5 text-slate-300 font-mono font-bold uppercase tracking-wide text-[9px]">
                <Info className="w-3.5 h-3.5 text-lime-400 shrink-0" />
                <span>Nota sobre fluctuaciones</span>
              </div>
              <p className="normal-case leading-normal text-slate-400">
                Ten en cuenta que el peso corporal fluctúa constantemente de forma natural (especialmente en mujeres debido al ciclo hormonal, retención de líquidos o digestión) y este cálculo es una estimación matemática de calorías. Para evaluar tu progreso real a mediano y largo plazo, te sugerimos consultar el gráfico de tendencia en la pestaña de <strong className="text-lime-400">Progreso</strong>. ¡No te desanimes, la constancia es la clave del éxito! 💪✨
              </p>
            </div>
          </div>
        )}
      

      </section>

      <AnimatePresence>
        {(showQuickAdd || showCustomAdd) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center"
            onClick={() => { setShowQuickAdd(false); setShowCustomAdd(false); setSelectedProduct(null); setSelectedRecipe(null); }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.15 }}
              className="w-full max-w-lg max-h-[80vh] overflow-y-auto bg-slate-900 border border-slate-800 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              {/* Quick add: unified search */}
              {showQuickAdd && (
                <div className="p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold font-mono text-xs uppercase tracking-wider text-slate-100">Añadir alimento</h3>
                    <button onClick={() => { setShowQuickAdd(false); setSelectedProduct(null); setSelectedRecipe(null); }} className="text-slate-500 hover:text-slate-200 cursor-pointer">
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Show selected item form */}
                  {(selectedProduct || selectedRecipe) ? (
                    selectedProduct ? (
                      <form onSubmit={handleProductAddSubmit} className="space-y-3">
                        <div className="flex justify-between items-center px-3 py-2.5 bg-slate-950 border border-lime-400/30">
                          <div>
                            <p className="font-bold text-slate-100 text-sm">{selectedProduct.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono">{selectedProduct.calories} kcal · {selectedProduct.protein}g prot / {selectedProduct.servingName || 'unidad'}</p>
                          </div>
                          <button type="button" onClick={() => { setSelectedProduct(null); setSearchQuery(''); }} className="text-slate-500 hover:text-slate-300 cursor-pointer ml-2">
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Cantidad ({selectedProduct.servingName || 'porciones'})</label>
                            <input
                              type="number" step="any" min="0.01"
                              value={productServings}
                              onChange={e => setProductServings(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-sm font-mono text-slate-100 focus:outline-none focus:border-lime-400"
                              autoFocus
                            />
                          </div>
                          <div className="text-right shrink-0">
                            <span className="block text-[9px] text-slate-500 uppercase font-bold">Total</span>
                            <span className="text-sm font-bold font-mono text-lime-400">
                              {Math.round(selectedProduct.calories * (parseFloat(productServings) || 0))} kcal
                            </span>
                            <span className="block text-[10px] text-slate-400 font-mono">
                              {Math.round(selectedProduct.protein * (parseFloat(productServings) || 0))}g prot
                            </span>
                          </div>
                        </div>

                        <button type="submit" className="w-full py-2.5 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-black uppercase tracking-wider transition cursor-pointer">
                          Añadir al diario
                        </button>
                      </form>
                    ) : selectedRecipe ? (
                      <form onSubmit={handleRecipeAddSubmit} className="space-y-3">
                        <div className="flex justify-between items-center px-3 py-2.5 bg-slate-950 border border-lime-400/30">
                          <div>
                            <p className="font-bold text-slate-100 text-sm">{selectedRecipe.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono">
                              {Math.round(selectedRecipe.ingredients.reduce((s,i)=>s+i.calories*i.servings,0)/selectedRecipe.portions)} kcal / {selectedRecipe.servingName || 'ración'}
                            </p>
                          </div>
                          <button type="button" onClick={() => { setSelectedRecipe(null); setSearchQuery(''); }} className="text-slate-500 hover:text-slate-300 cursor-pointer ml-2">
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Raciones ({selectedRecipe.servingName || 'ración'})</label>
                            <input
                              type="number" step="any" min="0.01"
                              value={recipeServings}
                              onChange={e => setRecipeServings(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-sm font-mono text-slate-100 focus:outline-none focus:border-lime-400"
                              autoFocus
                            />
                          </div>
                          <div className="text-right shrink-0">
                            <span className="block text-[9px] text-slate-500 uppercase font-bold">Total</span>
                            <span className="text-sm font-bold font-mono text-lime-400">
                              {Math.round(selectedRecipe.ingredients.reduce((s,i)=>s+i.calories*i.servings,0)/selectedRecipe.portions*(parseFloat(recipeServings)||0))} kcal
                            </span>
                            <span className="block text-[10px] text-slate-400 font-mono">
                              {Math.round(selectedRecipe.ingredients.reduce((s,i)=>s+i.protein*i.servings,0)/selectedRecipe.portions*(parseFloat(recipeServings)||0))}g prot
                            </span>
                          </div>
                        </div>

                        <button type="submit" className="w-full py-2.5 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-black uppercase tracking-wider transition cursor-pointer">
                          Añadir al diario
                        </button>
                      </form>
                    ) : null
                  ) : (
                    <>
                      {/* Unified search */}
                      <div className="relative">
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                        <input
                          type="text"
                          placeholder="Buscar alimento o receta..."
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-lime-400"
                          autoFocus
                        />
                      </div>

                      <div className="max-h-56 overflow-y-auto divide-y divide-slate-800 border border-slate-800">
                        {/* Products */}
                        {filteredProducts.map(product => (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => { setSelectedProduct(product); setProductServings('1'); }}
                            className="w-full p-3 bg-slate-950 hover:bg-slate-800 text-left transition flex items-center justify-between"
                          >
                            <div>
                              <span className="font-bold text-slate-200 text-sm block">{product.name}</span>
                              <span className="text-[10px] text-slate-500 font-mono">{product.servingName || 'unidad'}</span>
                            </div>
                            <span className="text-xs font-bold font-mono text-lime-400 shrink-0">{product.calories} kcal</span>
                          </button>
                        ))}

                        {/* Recipes */}
                        {filteredRecipes.map(recipe => {
                          const cal = Math.round(recipe.ingredients.reduce((s,i)=>s+i.calories*i.servings,0)/recipe.portions);
                          return (
                            <button
                              key={recipe.id}
                              type="button"
                              onClick={() => { setSelectedRecipe(recipe); setRecipeServings('1'); }}
                              className="w-full p-3 bg-slate-950 hover:bg-slate-800 text-left transition flex items-center justify-between"
                            >
                              <div>
                                <span className="font-bold text-slate-200 text-sm block">{recipe.name}</span>
                                <span className="text-[10px] text-slate-500 font-mono">Receta · {recipe.servingName || 'ración'}</span>
                              </div>
                              <span className="text-xs font-bold font-mono text-lime-400 shrink-0">{cal} kcal</span>
                            </button>
                          );
                        })}

                        {filteredProducts.length === 0 && filteredRecipes.length === 0 && (
                          <div className="p-6 text-center text-[11px] text-slate-500 font-mono uppercase">
                            {searchQuery ? 'Sin resultados' : 'Escribe para buscar'}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Manual entry */}
              {showCustomAdd && (
                <div className="p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold font-mono text-xs uppercase tracking-wider text-slate-100">Entrada manual</h3>
                    <button onClick={() => setShowCustomAdd(false)} className="text-slate-500 hover:text-slate-200 cursor-pointer">
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <form onSubmit={handleCustomAddSubmit} className="space-y-3">
                    <input
                      type="text"
                      placeholder="Nombre del alimento"
                      value={customName}
                      onChange={e => setCustomName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-lime-400 text-sm text-slate-100 focus:outline-none"
                      required
                      autoFocus
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Calorías</label>
                        <input
                          type="number" placeholder="0"
                          value={customCalories}
                          onChange={e => setCustomCalories(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-lime-400 text-sm text-slate-100 focus:outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Proteínas (g)</label>
                        <input
                          type="number" placeholder="0"
                          value={customProtein}
                          onChange={e => setCustomProtein(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-lime-400 text-sm text-slate-100 focus:outline-none"
                        />
                      </div>
                    </div>
                    <button type="submit" className="w-full py-2.5 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-black uppercase tracking-wider transition cursor-pointer">
                      Añadir al diario
                    </button>
                  </form>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="fixed right-5 z-30 flex flex-col items-end gap-3" style={{ bottom: 'calc(6rem + env(safe-area-inset-bottom))' }}>
        {showAddMenu && (
          <>
            <button
              type="button"
              onClick={openQuickAdd}
              className="flex items-center gap-2 bg-slate-900 border border-slate-700 px-4 py-2 text-[10px] font-mono font-bold uppercase tracking-widest text-lime-400 shadow-2xl"
            >
              <Search className="w-4 h-4" />
              Añadir Guardado
            </button>
            <button
              type="button"
              onClick={openCustomAdd}
              className="flex items-center gap-2 bg-slate-900 border border-slate-700 px-4 py-2 text-[10px] font-mono font-bold uppercase tracking-widest text-lime-400 shadow-2xl"
            >
              <Plus className="w-4 h-4" />
              Añadir Manual
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setShowAddMenu((prev) => !prev)}
          className="flex h-14 w-14 items-center justify-center bg-lime-400 text-slate-950 shadow-[0_12px_30px_rgba(163,230,53,0.25)] border border-lime-300"
          aria-label="Añadir comida"
        >
          <Plus className={`w-6 h-6 transition ${showAddMenu ? 'rotate-45' : ''}`} />
        </button>
      </div>
    </div>
  );
}
