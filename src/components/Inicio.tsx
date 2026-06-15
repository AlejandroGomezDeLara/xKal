import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Trash2, Apple, Flame, Trophy, Calculator, Search, Check, Utensils, Footprints, Info } from 'lucide-react';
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
  // Navigation inside screen
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showCustomAdd, setShowCustomAdd] = useState(false);

  // Custom meal input form
  const [customName, setCustomName] = useState('');
  const [customCalories, setCustomCalories] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customServings, setCustomServings] = useState('1');

  // Quick product search & count
  const [searchQuery, setSearchQuery] = useState('');
  const [quickAddType, setQuickAddType] = useState<'alimentos' | 'recetas'>('alimentos');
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
    
    const kcal = parseFloat(customCalories);
    const prot = parseFloat(customProtein) || 0;
    const servs = parseFloat(customServings) || 1;

    onAddEntry(
      customName,
      Math.round(kcal * servs),
      Math.round(prot * servs),
      servs
    );

    // Reset fields
    setCustomName('');
    setCustomCalories('');
    setCustomProtein('');
    setCustomServings('1');
    setShowCustomAdd(false);
  };

  const handleProductAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const servs = parseFloat(productServings) || 1;
    onAddEntry(
      selectedProduct.name,
      Math.round(selectedProduct.calories * servs),
      Math.round(selectedProduct.protein * servs),
      servs,
      selectedProduct.id
    );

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

  return (
    <div className="space-y-6">
      {/* Target Gauge Dashboard */}
      <div className="relative bg-slate-950 p-6 border border-slate-800 rounded-none overflow-hidden shadow-xl">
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
        </div>        {/* Level Up: -1kg (Déficit Calórico Acumulado) */}
        {config.goal === 'deficit' && (
          <div className="border-t border-slate-900 pt-5 mt-5 space-y-3">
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
      </div>

      {/* Cabecera explicativa para registros */}
      <div className="pt-2">
        <h4 className="text-[10px] font-mono font-bold uppercase tracking-widest text-lime-400">AÑADIR A TUS KCAL DE HOY</h4>
        <p className="text-[10px] text-slate-400 normal-case leading-normal mt-0.5 mb-2">
          Registra alimentos o recetas compuestas para sumarlos a tu ingesta calórica diaria.
        </p>
      </div>

      {/* Macro logs quick actions */}
      <div className="grid grid-cols-2 gap-4">
        {/* Quick add predefined product */}
        <button
          onClick={() => {
            setShowQuickAdd(!showQuickAdd);
            setShowCustomAdd(false);
          }}
          className="p-4 bg-slate-900 hover:bg-slate-900 border border-slate-800 hover:border-lime-400/50 rounded-none text-left transition flex items-center gap-3 justify-between group cursor-pointer"
        >
          <div>
            <span className="text-[9px] text-lime-400 font-mono uppercase tracking-widest block mb-1">Comidas</span>
            <span className="font-bold text-xs uppercase tracking-wider text-slate-150 group-hover:text-lime-400">Añadir Guardado</span>
          </div>
          <div className="p-2 bg-slate-950 border border-slate-800 text-lime-400 group-hover:bg-lime-400 group-hover:text-slate-950 rounded-none transition">
            <Search className="w-4 h-4" />
          </div>
        </button>

        {/* Custom manual calories add */}
        <button
          onClick={() => {
            setShowCustomAdd(!showCustomAdd);
            setShowQuickAdd(false);
          }}
          className="p-4 bg-slate-900 hover:bg-slate-900 border border-slate-800 hover:border-lime-400/50 rounded-none text-left transition flex items-center gap-3 justify-between group cursor-pointer"
        >
          <div>
            <span className="text-[9px] text-lime-400 font-mono uppercase tracking-widest block mb-1">Entrada manual</span>
            <span className="font-bold text-xs uppercase tracking-wider text-slate-150 group-hover:text-lime-400">Añadir Custom</span>
          </div>
          <div className="p-2 bg-slate-950 border border-slate-800 text-lime-400 group-hover:bg-lime-400 group-hover:text-slate-950 rounded-none transition">
            <Plus className="w-4 h-4" />
          </div>
        </button>
      </div>

      {/* Forms Drawer/Collapsibles */}
      {showQuickAdd && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-900 border border-slate-800 rounded-none p-5 space-y-4 shadow-xl"
        >
          {/* Header & Cancel */}
          <div className="flex justify-between items-center">
            <h3 className="font-bold font-mono text-xs uppercase tracking-wider text-slate-100">REGISTRAR GUARDADO</h3>
            <button 
              onClick={() => { 
                setShowQuickAdd(false); 
                setSelectedProduct(null); 
                setSelectedRecipe(null);
              }}
              className="text-[10px] font-mono uppercase tracking-widest text-slate-400 hover:text-slate-200"
            >
              Cancelar
            </button>
          </div>

          {/* Quick Add Sub-tabs */}
          <div className="grid grid-cols-2 p-0.5 bg-slate-950 border border-slate-850">
            <button
              type="button"
              onClick={() => { setQuickAddType('alimentos'); setSelectedProduct(null); setSelectedRecipe(null); }}
              className={`py-1.5 text-center text-[10px] font-mono font-bold uppercase transition cursor-pointer ${
                quickAddType === 'alimentos' ? 'bg-lime-400 text-slate-950 font-black' : 'text-slate-450 hover:text-slate-300'
              }`}
            >
              Alimentos
            </button>
            <button
              type="button"
              onClick={() => { setQuickAddType('recetas'); setSelectedProduct(null); setSelectedRecipe(null); }}
              className={`py-1.5 text-center text-[10px] font-mono font-bold uppercase transition cursor-pointer ${
                quickAddType === 'recetas' ? 'bg-lime-400 text-slate-950 font-black' : 'text-slate-450 hover:text-slate-300'
              }`}
            >
              Recetas ({recipes.length})
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder={quickAddType === 'alimentos' ? "Buscar alimento predefinido..." : "Buscar receta compuesta..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-none text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-lime-400"
            />
          </div>

          {/* Category Alimentos workflow */}
          {quickAddType === 'alimentos' && (
            <>
              {selectedProduct ? (
                <form onSubmit={handleProductAddSubmit} className="bg-slate-950 p-4 rounded-none border border-slate-800 space-y-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-bold text-slate-150 text-xs uppercase tracking-wider">{selectedProduct.name}</h4>
                      <p className="text-[10px] font-mono text-slate-400 mt-0.5">{selectedProduct.calories} kcal | {selectedProduct.protein}g prot (por {selectedProduct.servingName || 'porción'})</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(null)}
                      className="text-[10px] font-mono text-rose-450 hover:underline"
                    >
                      Cambiar
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Porciones</label>
                      <input
                        type="number"
                        step="0.05"
                        min="0.05"
                        value={productServings}
                        onChange={(e) => setProductServings(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-none text-xs font-mono text-slate-100 focus:outline-none focus:border-lime-400"
                      />
                    </div>
                    <div className="pt-5 text-right flex-1">
                      <span className="block text-[8px] text-slate-555 font-bold uppercase tracking-wider">TOTAL ESTIMADO</span>
                      <span className="text-xs font-bold font-mono text-lime-400">
                        {Math.round(selectedProduct.calories * (parseFloat(productServings) || 0))} kcal / {Math.round(selectedProduct.protein * (parseFloat(productServings) || 0))}g prot
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 bg-lime-400 hover:bg-lime-300 text-slate-950 rounded-none text-[10px] font-black uppercase tracking-wider transition cursor-pointer"
                  >
                    Confirmar y Registrar
                  </button>
                </form>
              ) : (
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {filteredProducts.length === 0 ? (
                    <div className="text-center py-4 text-[11px] text-slate-500 font-mono uppercase">
                      SÓLO PRODUCTOS PREDEFINIDOS. CRÉALOS EN LA PESTAÑA "PRODUCTOS".
                    </div>
                  ) : (
                    filteredProducts.map(product => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => { setSelectedProduct(product); setProductServings('1'); }}
                        className="w-full p-2.5 bg-slate-950 hover:bg-slate-800/40 border border-slate-850 hover:border-slate-800 rounded-none text-left transition flex items-center justify-between pointer-events-auto"
                      >
                        <div>
                          <span className="font-bold text-slate-200 text-xs block">{product.name}</span>
                          <span className="text-[10px] text-slate-500">Porción: {product.servingName || '1 unidad'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs px-2 py-0.5 bg-slate-900 border border-slate-800 text-lime-400 font-mono font-bold rounded-none">{product.calories} kcal</span>
                          <span className="text-xs px-2 py-0.5 bg-slate-900 border border-slate-800 text-slate-300 font-mono font-bold rounded-none">{product.protein}g</span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </>
          )}

          {/* Category Recetas workflow */}
          {quickAddType === 'recetas' && (
            <>
              {selectedRecipe ? (
                <form onSubmit={handleRecipeAddSubmit} className="bg-slate-950 p-4 rounded-none border border-slate-800 space-y-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-bold text-slate-150 text-xs uppercase tracking-wider">{selectedRecipe.name}</h4>
                      <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                        Dividido en {selectedRecipe.portions} {selectedRecipe.servingName || 'ración'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedRecipe(null)}
                      className="text-[10px] font-mono text-rose-450 hover:underline"
                    >
                      Cambiar
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Ración Consumida</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={recipeServings}
                        onChange={(e) => setRecipeServings(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-none text-xs font-mono text-slate-100 focus:outline-none focus:border-lime-400"
                      />
                    </div>
                    <div className="pt-5 text-right flex-1 col-span-2">
                      <span className="block text-[8px] text-slate-555 font-bold uppercase tracking-wider">ESTIMACIÓN LOGGADA</span>
                      <span className="text-xs font-bold font-mono text-lime-400">
                        {Math.round(
                          (selectedRecipe.ingredients.reduce((sum, i) => sum + (i.calories * i.servings), 0) / selectedRecipe.portions) * (parseFloat(recipeServings) || 0)
                        )} kcal / {Math.round(
                          (selectedRecipe.ingredients.reduce((sum, i) => sum + (i.protein * i.servings), 0) / selectedRecipe.portions) * (parseFloat(recipeServings) || 0)
                        )}g prot
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 bg-lime-400 hover:bg-lime-300 text-slate-950 rounded-none text-[10px] font-black uppercase tracking-wider transition cursor-pointer"
                  >
                    Confirmar y Registrar Plato
                  </button>
                </form>
              ) : (
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {filteredRecipes.length === 0 ? (
                    <div className="text-center py-4 text-[11px] text-slate-500 font-mono uppercase">
                      SÓLO RECETAS COMPUESTAS. CRÉALAS EN LA PESTAÑA "PRODUCTOS &gt; RECETAS".
                    </div>
                  ) : (
                    filteredRecipes.map(recipe => {
                      const recipeCals = Math.round(
                        recipe.ingredients.reduce((sum, ing) => sum + (ing.calories * ing.servings), 0) / recipe.portions
                      );
                      const recipeProts = Math.round(
                        recipe.ingredients.reduce((sum, ing) => sum + (ing.protein * ing.servings), 0) / recipe.portions
                      );
                      return (
                        <button
                          key={recipe.id}
                          type="button"
                          onClick={() => { setSelectedRecipe(recipe); setRecipeServings('1'); }}
                          className="w-full p-2.5 bg-slate-950 hover:bg-slate-800/40 border border-slate-850 hover:border-slate-800 rounded-none text-left transition flex items-center justify-between pointer-events-auto"
                        >
                          <div>
                            <span className="font-bold text-slate-200 text-xs block">{recipe.name}</span>
                            <span className="text-[10px] text-slate-500">Por {recipe.servingName || 'ración'} (rinde {recipe.portions})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs px-2 py-0.5 bg-slate-900 border border-slate-800 text-lime-400 font-mono font-bold rounded-none">{recipeCals} kcal</span>
                            <span className="text-xs px-2 py-0.5 bg-slate-900 border border-slate-800 text-slate-300 font-mono font-bold rounded-none">{recipeProts}g</span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </>
          )}

        </motion.div>
      )}

      {showCustomAdd && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-900 border border-slate-800 rounded-none p-5 shadow-xl"
        >
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold font-mono text-xs uppercase tracking-wider text-slate-100">ENTRADA CUSTOM MANUAL</h3>
            <button 
              onClick={() => setShowCustomAdd(false)}
              className="text-[10px] font-mono uppercase tracking-widest text-slate-400 hover:text-slate-200"
            >
              Cancelar
            </button>
          </div>

          <form onSubmit={handleCustomAddSubmit} className="space-y-3.5">
            <div>
              <label className="block text-[9px] text-slate-400 font-semibold uppercase tracking-wider mb-1">Nombre del Alimento</label>
              <input
                type="text"
                placeholder="Ej. Tarta de manzana, Merienda"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-lime-400 rounded-none text-xs sm:text-sm text-slate-100 focus:outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[9px] text-slate-400 font-semibold uppercase tracking-wider mb-1">Calorías (kcal)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={customCalories}
                  onChange={(e) => setCustomCalories(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-lime-400 rounded-none text-xs sm:text-sm text-slate-100 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[9px] text-slate-400 font-semibold uppercase tracking-wider mb-1">Proteínas (g)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={customProtein}
                  onChange={(e) => setCustomProtein(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-lime-400 rounded-none text-xs sm:text-sm text-slate-100 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[9px] text-slate-400 font-semibold uppercase tracking-wider mb-1">Porciones / Raciones</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={customServings}
                onChange={(e) => setCustomServings(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-lime-400 rounded-none text-xs sm:text-sm text-slate-100 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-lime-400 hover:bg-lime-300 text-slate-950 rounded-none text-[10px] font-black uppercase tracking-wider transition cursor-pointer"
            >
              Añadir Entrada Directa
            </button>
          </form>
        </motion.div>
      )}

      {/* Today's eaten inventory list */}
      <div className="space-y-3">
        <div className="flex justify-between items-center border-b border-slate-900 pb-2">
          <h3 className="font-bold text-slate-200 text-xs sm:text-xs font-mono uppercase tracking-widest flex items-center gap-2">
            <Apple className="w-4 h-4 text-lime-400" /> REGISTRO DE HOY
          </h3>
          <span className="text-[10px] text-slate-500 font-mono uppercase">{todayEntries.length} alimentos</span>
        </div>

        {todayEntries.length === 0 ? (
          <div className="text-center py-12 bg-slate-950 border border-dashed border-slate-800 rounded-none">
            <p className="text-slate-400 text-xs font-mono">HOY NO TIENES ALIMENTOS REGISTRADOS.</p>
            <p className="text-[10px] text-slate-500 mt-1 font-mono uppercase tracking-tight">¡Añade productos predefinidos o raciones de tus comidas!</p>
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
    </div>
  );
}
