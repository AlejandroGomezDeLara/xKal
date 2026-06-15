import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  Check, 
  Sparkles, 
  PlusCircle, 
  AlertCircle, 
  Utensils, 
  Info, 
  ChevronDown, 
  ChevronUp 
} from 'lucide-react';
import { Product, Recipe, RecipeIngredient, UserConfig } from '../types';

const PREDEFINED_RECIPES_TEMPLATES: {
  name: string;
  portions: number;
  servingName: string;
  tag: 'sabroso' | 'fit' | 'neutral';
  ingredients: { name: string; calories: number; protein: number; servings: number }[];
}[] = [
  {
    name: "Tortitas de Avena y Plátano Sabrosas",
    portions: 1,
    servingName: "plato",
    tag: "sabroso",
    ingredients: [
      { name: "Copo de avena entero", calories: 370, protein: 13, servings: 0.8 },
      { name: "Huevo entero mediano", calories: 140, protein: 12, servings: 1.5 },
      { name: "Plátano maduro", calories: 95, protein: 1.2, servings: 1 },
      { name: "Miel pura de abeja", calories: 60, protein: 0.1, servings: 0.5 }
    ]
  },
  {
    name: "Pasta Carbonara Fit Alta en Proteína",
    portions: 2,
    servingName: "ración",
    tag: "sabroso",
    ingredients: [
      { name: "Pasta integral de trigo", calories: 340, protein: 12, servings: 1.5 },
      { name: "Tiras de pechuga de pollo", calories: 120, protein: 26, servings: 2 },
      { name: "Yogur griego natural 0%", calories: 60, protein: 10, servings: 1.5 },
      { name: "Queso parmesano rallado", calories: 400, protein: 35, servings: 0.3 }
    ]
  },
  {
    name: "Fajitas de Pollo y Vegetales",
    portions: 2,
    servingName: "plato",
    tag: "fit",
    ingredients: [
      { name: "Pechuga de pollo fileteada", calories: 110, protein: 23, servings: 2.5 },
      { name: "Tortillas de trigo integral", calories: 180, protein: 5, servings: 3 },
      { name: "Pimientos y cebolla", calories: 40, protein: 1, servings: 2 },
      { name: "Salsa de yogur aromatizada", calories: 45, protein: 2, servings: 1 }
    ]
  },
  {
    name: "Cuscús Limpio con Atún y Aguacate",
    portions: 1,
    servingName: "ración",
    tag: "neutral",
    ingredients: [
      { name: "Sémola de trigo (Cuscús)", calories: 350, protein: 12, servings: 0.8 },
      { name: "Atún claro en agua escurrido", calories: 116, protein: 26, servings: 1 },
      { name: "Medio aguacate maduro", calories: 160, protein: 2, servings: 0.5 },
      { name: "Tomate cereza fresco", calories: 18, protein: 0.8, servings: 1.2 }
    ]
  }
];

interface RecetasTabProps {
  products: Product[];
  recipes: Recipe[];
  config: UserConfig;
  onCreateRecipe: (name: string, portions: number, ingredients: RecipeIngredient[], servingName?: string, tag?: 'sabroso' | 'fit' | 'neutral') => void;
  onUpdateRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (id: string) => void;
  onLogRecipeFromCatalog: (recipe: Recipe, servings: number) => void;
  onShowToast?: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export default function RecetasTab({
  products,
  recipes,
  config,
  onCreateRecipe,
  onUpdateRecipe,
  onDeleteRecipe,
  onLogRecipeFromCatalog,
  onShowToast
}: RecetasTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [subView, setSubView] = useState<'catalogo' | 'recomendaciones'>('catalogo');
  
  // Create / Edit states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);

  // Form core states
  const [name, setName] = useState('');
  const [portions, setPortions] = useState('1');
  const [servingName, setServingName] = useState('ración');
  const [ingredientsList, setIngredientsList] = useState<RecipeIngredient[]>([]);
  const [tag, setTag] = useState<'sabroso' | 'fit' | 'neutral'>('fit');

  // Adding single ingredient states inside form
  const [selectedProductId, setSelectedProductId] = useState('');
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [ingredientQty, setIngredientQty] = useState('1');
  const [ingredientMeasureMode, setIngredientMeasureMode] = useState<'servings' | 'grams'>('servings');

  // Multiplier state for quick adding portions from cards
  const [quickAddPortions, setQuickAddPortions] = useState<{ [recipeId: string]: string }>({});

  // Collapsed state for recipe card ingredients list preview
  const [collapsedRecipes, setCollapsedRecipes] = useState<{ [recipeId: string]: boolean }>({});

  // Recommendations mechanics
  const [refreshCount, setRefreshCount] = useState(0);

  const getTodaySeed = () => {
    const today = new Date();
    return today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  };

  const getGramReference = (serving?: string) => {
    if (!serving) return null;
    const trimmed = serving.trim();

    // Allow plain numeric values like "100" to mean "100 grams".
    if (/^\d+(?:[.,]\d+)?$/.test(trimmed)) {
      const parsed = parseFloat(trimmed.replace(',', '.'));
      return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    }

    const match = trimmed.match(/(\d+(?:[.,]\d+)?)\s*g/i);
    if (!match) return null;
    const parsed = parseFloat(match[1].replace(',', '.'));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  };

  const getRecommendations = () => {
    const sabrosas = recipes.filter(r => r.tag === 'sabroso');
    const fits = recipes.filter(r => r.tag === 'fit' || !r.tag);
    const neutrals = recipes.filter(r => r.tag === 'neutral');

    if (sabrosas.length === 0 && fits.length === 0 && neutrals.length === 0) {
      return null;
    }

    const seed = getTodaySeed() + refreshCount;

    // Pick 1 sabrosa
    let sabrosaMeal: Recipe | null = null;
    if (sabrosas.length > 0) {
      sabrosaMeal = sabrosas[seed % sabrosas.length];
    }

    // Pick 1 fit
    let fitMeal: Recipe | null = null;
    if (fits.length > 0) {
      fitMeal = fits[(seed + 1) % fits.length];
    } else if (neutrals.length > 0) {
      fitMeal = neutrals[(seed + 1) % neutrals.length];
    }

    // Pick 1 other (neutral or fit)
    let otherMeal: Recipe | null = null;
    const remaining = [...fits, ...neutrals].filter(r => !fitMeal || r.id !== fitMeal.id);
    if (remaining.length > 0) {
      otherMeal = remaining[(seed + 2) % remaining.length];
    }

    return {
      sabrosa: sabrosaMeal,
      fit: fitMeal,
      other: otherMeal
    };
  };

  const handleImportTemplate = (tpl: typeof PREDEFINED_RECIPES_TEMPLATES[0]) => {
    const ingredients: RecipeIngredient[] = tpl.ingredients.map(ing => ({
      productId: 'prod-tpl-' + Math.random().toString(36).substring(2, 6),
      name: ing.name,
      calories: ing.calories,
      protein: ing.protein,
      servingName: 'g',
      servings: ing.servings
    }));
    
    onCreateRecipe(tpl.name, tpl.portions, ingredients, tpl.servingName, tpl.tag);
  };

  const filteredRecipes = recipes.filter(r =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleOpenCreateForm = () => {
    setEditingRecipe(null);
    setName('');
    setPortions('1');
    setServingName('ración');
    setIngredientsList([]);
    setTag('fit');
    setSelectedProductId(products[0]?.id || '');
    setProductSearchQuery('');
    setIngredientQty('1');
    setIngredientMeasureMode('servings');
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (recipe: Recipe) => {
    setEditingRecipe(recipe);
    setName(recipe.name);
    setPortions(recipe.portions.toString());
    setServingName(recipe.servingName || 'ración');
    setIngredientsList(recipe.ingredients);
    setTag(recipe.tag || 'fit');
    setSelectedProductId(products[0]?.id || '');
    setProductSearchQuery('');
    setIngredientQty('1');
    setIngredientMeasureMode('servings');
    setIsFormOpen(true);
  };

  const handleAddIngredient = () => {
    if (!selectedProductId) return;
    const qty = parseFloat(ingredientQty);
    if (!qty || qty <= 0) return;

    const prod = products.find(p => p.id === selectedProductId);
    if (!prod) return;

    let normalizedServings = qty;
    if (ingredientMeasureMode === 'grams') {
      const gramReference = getGramReference(prod.servingName);
      if (!gramReference) return;
      normalizedServings = qty / gramReference;
    }

    // Check if ingredient already added, then combine, else add new
    const existingIndex = ingredientsList.findIndex(ing => ing.productId === selectedProductId);
    if (existingIndex >= 0) {
      const updated = [...ingredientsList];
      updated[existingIndex] = {
        ...updated[existingIndex],
        servings: updated[existingIndex].servings + normalizedServings
      };
      setIngredientsList(updated);
    } else {
      const newIng: RecipeIngredient = {
        productId: prod.id,
        name: prod.name,
        calories: prod.calories,
        protein: prod.protein,
        servingName: prod.servingName,
        servings: normalizedServings
      };
      setIngredientsList([...ingredientsList, newIng]);
    }

    setIngredientQty('1');
  };

  const handleRemoveIngredient = (index: number) => {
    setIngredientsList(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmitRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || ingredientsList.length === 0) return;

    const portVal = Math.max(1, Math.round(parseFloat(portions) || 1));

    if (editingRecipe) {
      onUpdateRecipe({
        ...editingRecipe,
        name,
        portions: portVal,
        servingName: servingName || 'ración',
        ingredients: ingredientsList,
        tag: tag || 'fit'
      });
    } else {
      onCreateRecipe(name, portVal, ingredientsList, servingName || 'ración', tag || 'fit');
    }

    setIsFormOpen(false);
    setName('');
    setPortions('1');
    setServingName('ración');
    setIngredientsList([]);
    setEditingRecipe(null);
  };

  const handleLogRecipe = (recipe: Recipe) => {
    const pStr = quickAddPortions[recipe.id] || '1';
    const pVal = parseFloat(pStr) || 1;
    onLogRecipeFromCatalog(recipe, pVal);
  };

  const handlePortionChange = (recipeId: string, val: string) => {
    setQuickAddPortions(prev => ({
      ...prev,
      [recipeId]: val
    }));
  };

  const toggleRecipeCollapse = (recipeId: string) => {
    setCollapsedRecipes(prev => ({
      ...prev,
      [recipeId]: !prev[recipeId]
    }));
  };

  // Helper macro calculators for the active wizard form
  const formTotalCal = Math.round(
    ingredientsList.reduce((sum, ing) => sum + (ing.calories * ing.servings), 0)
  );
  const formTotalProt = Math.round(
    ingredientsList.reduce((sum, ing) => sum + (ing.protein * ing.servings), 0)
  );

  const formPortionsNum = Math.max(1, parseFloat(portions) || 1);
  const formPerPortionCal = Math.round(formTotalCal / formPortionsNum);
  const formPerPortionProt = Math.round(formTotalProt / formPortionsNum);

  const targetMaintenance = config.maintenance || 2000;
  const targetCalories = Math.round(
    config.goal === 'deficit'
      ? targetMaintenance - config.adjustmentValue
      : config.goal === 'superavit'
      ? targetMaintenance + config.adjustmentValue
      : targetMaintenance
  );

  const recs = getRecommendations();
  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const filteredProductsForRecipe = products
    .filter((product) =>
      product.name.toLowerCase().includes(productSearchQuery.toLowerCase()),
    )
    .slice(0, 8);
  const selectedProductGramReference = getGramReference(selectedProduct?.servingName);
  const gramsModeUnavailable = ingredientMeasureMode === 'grams' && !selectedProductGramReference;

  // Helper helper to calculate recipe-wide specs
  const getRecipePortionMacros = (rec: Recipe) => {
    const totalCal = rec.ingredients.reduce((sum, ing) => sum + (ing.calories * ing.servings), 0);
    const totalProt = rec.ingredients.reduce((sum, ing) => sum + (ing.protein * ing.servings), 0);
    return {
      totalCal,
      totalProt,
      perPortionCal: Math.round(totalCal / rec.portions),
      perPortionProt: Math.round(totalProt / rec.portions)
    };
  };

  return (
    <div className="space-y-6">
      {/* Sub-tab navigation bar */}
      <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 border border-slate-850">
        <button
          onClick={() => { setSubView('catalogo'); setIsFormOpen(false); }}
          className={`py-2 text-center text-xs font-mono font-bold uppercase tracking-wider transition cursor-pointer ${
            subView === 'catalogo'
              ? 'bg-slate-900 border border-slate-800 text-lime-400 font-extrabold'
              : 'text-slate-500 hover:text-slate-350 bg-transparent border border-transparent'
          }`}
        >
          📂 Tus Recetas / Catálogo ({recipes.length})
        </button>
        <button
          onClick={() => { setSubView('recomendaciones'); setIsFormOpen(false); }}
          className={`py-2 text-center text-xs font-mono font-bold uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-2 ${
            subView === 'recomendaciones'
              ? 'bg-slate-900 border border-slate-800 text-orange-400 font-extrabold'
              : 'text-slate-505 hover:text-orange-350 bg-transparent border border-transparent'
          }`}
        >
          🎯 Recomendaciones del Día
          <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
        </button>
      </div>

      {subView === 'catalogo' ? (
        <>
          {/* Search Recipe Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="Buscar recetas guardadas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-none text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-lime-400"
              />
            </div>

            <button
              onClick={handleOpenCreateForm}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-lime-400 hover:bg-lime-300 text-slate-950 rounded-none text-xs font-black uppercase tracking-wider transition cursor-pointer shrink-0"
            >
              <PlusCircle className="w-4 h-4 text-slate-950" />
              Nueva Receta
            </button>
          </div>

          {/* Wizard Form: Create/Edit Recipe */}
          {isFormOpen && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-none p-5 shadow-2xl space-y-5"
            >
              <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
                <h3 className="font-bold font-mono text-xs uppercase tracking-wider text-lime-400">
                  {editingRecipe ? 'WIZARD: EDITAR RECETA DE COMPOSICIÓN' : 'WIZARD: CREAR NUEVA RECETA COMPUESTA'}
                </h3>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="text-[10px] font-mono uppercase tracking-widest text-slate-500 hover:text-slate-300 transition"
                >
                  Cancelar
                </button>
              </div>

              <form onSubmit={handleSubmitRecipe} className="space-y-5">
                {/* Base parameters */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[9px] text-slate-400 font-bold font-mono uppercase tracking-wider mb-1">Nombre del Plato / Receta</label>
                    <input
                      type="text"
                      placeholder="Ej. Tortitas Proteicas de Avena, Ensalada de Pollo"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-none text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-lime-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold font-mono uppercase tracking-wider mb-1">Número de Raciones</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      placeholder="Ej. 1, 2, 4"
                      value={portions}
                      onChange={(e) => setPortions(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-none text-xs text-slate-100 font-mono focus:outline-none focus:border-lime-400"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold font-mono uppercase tracking-wider mb-1">Unidad de Medida (ración)</label>
                    <input
                      type="text"
                      placeholder="Ej. ración, trozo, plato, vaso"
                      value={servingName}
                      onChange={(e) => setServingName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-none text-xs text-slate-100 focus:outline-none focus:border-lime-400"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold font-mono uppercase tracking-wider mb-1">Estilo / Etiqueta de la Receta</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTag('fit')}
                        className={`py-1.5 text-center text-[9px] font-mono uppercase font-bold tracking-wider border cursor-pointer transition ${
                          tag === 'fit'
                            ? 'bg-lime-400 border-lime-400 text-slate-950 font-black'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-205'
                        }`}
                      >
                        🥦 Fit (Normal)
                      </button>
                      <button
                        type="button"
                        onClick={() => setTag('sabroso')}
                        className={`py-1.5 text-center text-[9px] font-mono uppercase font-bold tracking-wider border cursor-pointer transition ${
                          tag === 'sabroso'
                            ? 'bg-orange-500 border-orange-500 text-slate-950 font-black'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-205'
                        }`}
                      >
                        🔥 Sabroso
                      </button>
                      <button
                        type="button"
                        onClick={() => setTag('neutral')}
                        className={`py-1.5 text-center text-[9px] font-mono uppercase font-bold tracking-wider border cursor-pointer transition ${
                          tag === 'neutral'
                            ? 'bg-slate-805 border-slate-700 text-slate-200 font-extrabold'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-205'
                        }`}
                      >
                        ⚖️ Neutral
                      </button>
                    </div>
                  </div>
                </div>

                <p className="text-[9.5px] text-slate-500 font-mono italic">
                  * Las macros se dividirán equitativamente entre las raciones indicadas. Las recetas <strong className="text-orange-400">Sabroso</strong> se utilizan para dar adherencia y disfrute a la dieta.
                </p>

                {/* Live Ingredients List currently in drafts */}
                <div className="border border-slate-800 p-4 bg-slate-950/40 rounded-none space-y-3">
                  <span className="block text-[10px] text-slate-400 font-bold font-mono uppercase tracking-wider border-b border-slate-800 pb-1.5">
                    Ingredientes Añadidos: ({ingredientsList.length})
                  </span>

                  {ingredientsList.length === 0 ? (
                    <div className="py-6 text-center text-xs font-mono text-slate-600 uppercase">
                      Aún sin ingredientes. Añade alimentos abajo para componer el plato.
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {ingredientsList.map((ing, idx) => {
                        const ingCals = Math.round(ing.calories * ing.servings);
                        const ingProts = Math.round(ing.protein * ing.servings);
                        return (
                          <div key={idx} className="flex justify-between items-center text-xs font-mono p-2 bg-slate-900 border border-slate-850">
                            <div className="truncate pr-4 flex-1">
                              <span className="font-bold text-slate-200">{ing.name}</span>
                              <span className="text-lime-400 ml-2 font-semibold">x{ing.servings} {ing.servingName || 'unidad'}</span>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-[10px] text-slate-450">{ingCals} kcal | {ingProts}g prot</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveIngredient(idx)}
                                className="text-rose-500 hover:text-rose-400 p-1 bg-slate-950 hover:bg-slate-800 border border-transparent hover:border-slate-850 rounded-none"
                                title="Quitar ingrediente"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Add Ingredient Section */}
                <div className="bg-slate-950 p-4 border border-slate-800 rounded-none">
                  <label className="block text-[10px] text-lime-400 font-bold font-mono uppercase tracking-wider mb-2">Componer plato: Buscar producto</label>
                  
                  {products.length === 0 ? (
                    <p className="text-xs text-slate-500 font-mono">No tienes productos creados. Añade primero ingredientes base en la pestaña "Alimentos".</p>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setIngredientMeasureMode('servings')}
                          className={`py-2 text-center text-[10px] font-mono font-bold uppercase tracking-wider border transition ${
                            ingredientMeasureMode === 'servings'
                              ? 'bg-lime-400 border-lime-400 text-slate-950'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          Cantidad
                        </button>
                        <button
                          type="button"
                          onClick={() => setIngredientMeasureMode('grams')}
                          className={`py-2 text-center text-[10px] font-mono font-bold uppercase tracking-wider border transition ${
                            ingredientMeasureMode === 'grams'
                              ? 'bg-lime-400 border-lime-400 text-slate-950'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          Gramos
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3 items-stretch">
                        <div className="flex-1 space-y-2">
                          <div className="relative">
                            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                            <input
                              type="text"
                              value={productSearchQuery}
                              onChange={(e) => setProductSearchQuery(e.target.value)}
                              placeholder="Buscar alimento base..."
                              className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-none text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-lime-400"
                            />
                          </div>

                          {selectedProduct && (
                            <div className="border border-lime-400/30 bg-lime-400/5 px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-slate-200">
                              Seleccionado: <span className="text-lime-400 font-bold">{selectedProduct.name}</span> ({selectedProduct.calories} kcal / {selectedProduct.protein}g prot / {selectedProduct.servingName || 'unidad'})
                            </div>
                          )}

                          {productSearchQuery.trim() && (
                            <div className="max-h-48 overflow-y-auto border border-slate-800 bg-slate-900">
                              {filteredProductsForRecipe.length === 0 ? (
                                <div className="px-3 py-3 text-[10px] font-mono uppercase tracking-wider text-slate-500">
                                  Sin resultados
                                </div>
                              ) : (
                                filteredProductsForRecipe.map((product) => (
                                  <button
                                    key={product.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedProductId(product.id);
                                      setProductSearchQuery('');
                                    }}
                                    className={`w-full text-left px-3 py-2 border-b border-slate-800 last:border-b-0 text-xs transition ${
                                      selectedProductId === product.id
                                        ? 'bg-lime-400/10 text-lime-400'
                                        : 'text-slate-200 hover:bg-slate-800'
                                    }`}
                                  >
                                    <span className="block font-bold">{product.name}</span>
                                    <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-500">
                                      {product.calories} kcal | {product.protein}g prot | {product.servingName || 'unidad'}
                                    </span>
                                  </button>
                                ))
                              )}
                            </div>
                          )}
                        </div>

                        <div className="w-full sm:w-28 flex items-center gap-2">
                          <span className="text-[10px] font-mono text-slate-455 uppercase font-black">
                            {ingredientMeasureMode === 'grams' ? 'Gr:' : 'Cant:'}
                          </span>
                          <input
                            type="number"
                            step="0.05"
                            min="0.05"
                            placeholder={ingredientMeasureMode === 'grams' ? '150' : '1.25'}
                            value={ingredientQty}
                            onChange={(e) => setIngredientQty(e.target.value)}
                            className="w-full h-10 bg-slate-900 border border-slate-850 text-center text-xs font-mono text-slate-100"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={handleAddIngredient}
                          disabled={!selectedProductId || gramsModeUnavailable}
                          className="h-10 px-4 bg-slate-900 hover:bg-lime-400 text-slate-300 hover:text-slate-950 disabled:opacity-40 disabled:hover:bg-slate-900 disabled:hover:text-slate-300 font-mono font-bold uppercase text-[10px] tracking-widest border border-slate-800 hover:border-lime-400 transition"
                        >
                          + Añadir
                        </button>
                      </div>

                      <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                        {ingredientMeasureMode === 'grams'
                          ? selectedProductGramReference
                            ? `Conversión activa: ${selectedProductGramReference}g = 1 porción base de ${selectedProduct.name}.`
                            : 'Este producto no tiene una medida base en gramos. Cambia a cantidad o usa un producto con base tipo 100g.'
                          : 'Cantidad usa la porción base guardada del producto.'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Live Nutrient Summary */}
                <div className="bg-slate-950 p-4 border border-slate-800 rounded-none flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-500 font-bold font-mono tracking-widest uppercase block">MACROS TOTALES DE LA RECETA</span>
                    <p className="text-sm font-mono font-bold text-slate-200">
                      {formTotalCal} kcal <span className="text-slate-550">/</span> {formTotalProt}g proteínas
                    </p>
                  </div>

                  <div className="p-3 bg-slate-900 border border-slate-850 rounded-none text-right flex-1 sm:max-w-xs">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <span className="text-[9.5px] text-lime-400 font-mono uppercase font-black">METRICAS POR {servingName.toUpperCase()}</span>
                      <span className="text-[10px] text-slate-400 font-mono">({portions} raciones)</span>
                    </div>
                    <div className="text-md sm:text-base font-black font-mono text-slate-100">
                      {formPerPortionCal} <span className="text-xs text-slate-400 font-light">kcal</span> <span className="text-slate-600">|</span> {formPerPortionProt} <span className="text-xs text-slate-400 font-light">g prot</span>
                    </div>
                  </div>
                </div>

                {/* Form actions */}
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-none text-xs font-mono font-bold uppercase tracking-widest text-slate-400"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={ingredientsList.length === 0}
                    className="px-4 py-2 bg-lime-400 disabled:opacity-30 disabled:hover:bg-lime-400 hover:bg-lime-300 text-slate-950 font-black rounded-none text-xs uppercase tracking-wider"
                  >
                    {editingRecipe ? 'Guardar Cambios' : 'Crear Receta'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* Compiled Recipes Catalog Grid */}
          <div className="grid grid-cols-1 gap-4">
            {filteredRecipes.length === 0 ? (
              <div className="text-center py-16 bg-slate-950 border border-dashed border-slate-800 rounded-none">
                <AlertCircle className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-slate-400 text-xs font-mono uppercase tracking-wider">No se encontraron recetas guardadas.</p>
                <p className="text-[10px] text-slate-505 mt-1 font-mono uppercase">Crea tu primera receta compuesta pulsando "Nueva Receta" o importa una en la pestaña de Recomendaciones.</p>
              </div>
            ) : (
              filteredRecipes.map(recipe => {
                const { perPortionCal, perPortionProt, totalCal, totalProt } = getRecipePortionMacros(recipe);
                const isCollapsed = collapsedRecipes[recipe.id] !== false;

                return (
                  <div 
                    key={recipe.id}
                    className="bg-slate-900 border border-slate-800 rounded-none p-5 space-y-4 hover:border-slate-705 transition p-5"
                  >
                    {/* Recipe top row: titles & controls */}
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-slate-100 text-sm uppercase tracking-tight flex items-center gap-2 flex-wrap">
                          {recipe.name}
                          {recipe.tag === 'sabroso' ? (
                            <span className="px-1.5 py-0.5 bg-orange-500/10 border border-orange-500/30 text-orange-400 font-mono text-[8px] uppercase font-black tracking-wider leading-none">
                              🔥 Sabroso
                            </span>
                          ) : recipe.tag === 'neutral' ? (
                            <span className="px-1.5 py-0.5 bg-slate-800 border border-slate-705 text-slate-400 font-mono text-[8px] uppercase font-black tracking-wider leading-none">
                              ⚖️ Neutral
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 bg-lime-400/10 border border-lime-400/30 text-lime-400 font-mono text-[8px] uppercase font-black tracking-wider leading-none">
                              🥦 Fit
                            </span>
                          )}
                        </h4>
                        <span className="text-[10px] text-slate-500 font-mono uppercase block mt-1">
                          Composición total: <strong className="text-slate-450 font-mono font-semibold">{recipe.portions} {recipe.servingName || 'raciones'}</strong>
                        </span>
                      </div>

                      <div className="flex gap-1.5 shrink-0">
                        <button
                          onClick={() => handleOpenEditForm(recipe)}
                          className="p-1.5 text-slate-400 hover:text-lime-400 hover:bg-slate-950 border border-transparent hover:border-slate-800 rounded-none transition"
                          title="Editar receta"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`¿Eliminar la receta "${recipe.name}"? Los alimentos registrados hoy seguirán en el diario.`)) {
                              onDeleteRecipe(recipe.id);
                            }
                          }}
                          className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-950 border border-transparent hover:border-slate-800 rounded-none transition"
                          title="Eliminar receta"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Main statistics */}
                    <div className="grid grid-cols-2 gap-3.5">
                      <div className="bg-slate-950 p-3 border border-slate-850">
                        <span className="text-[8px] text-lime-400 font-bold font-mono uppercase tracking-widest block mb-1">CADA {recipe.servingName?.toUpperCase() || 'RACIÓN'} (Promedio)</span>
                        <div className="text-md font-black font-mono text-slate-100">
                          {perPortionCal} <span className="text-[11px] font-normal text-slate-500">kcal</span>
                        </div>
                        <p className="text-[9.5px] text-slate-400 font-mono uppercase mt-0.5">{perPortionProt}g proteínas</p>
                      </div>

                      <div className="bg-slate-950/40 p-3 border border-slate-850/60 flex flex-col justify-center">
                        <span className="text-[8px] text-slate-500 font-bold font-mono uppercase tracking-widest block mb-1">PLATO COMPLETO TOTAL</span>
                        <div className="text-sm font-bold font-mono text-slate-300">
                          {totalCal} <span className="text-[10px] font-normal text-slate-500">kcal</span>
                        </div>
                        <p className="text-[9px] text-slate-455 font-mono uppercase mt-0.5">{totalProt}g proteínas</p>
                      </div>
                    </div>

                    {/* Collapsible ingredients drawer list */}
                    <div className="border-t border-slate-800/80 pt-1">
                      <button 
                        onClick={() => toggleRecipeCollapse(recipe.id)}
                        className="w-full flex items-center justify-between text-[10px] font-mono text-slate-400 hover:text-slate-200 py-1"
                      >
                        <span>INGREDIENTES ({recipe.ingredients.length})</span>
                        <div className="flex items-center gap-1 text-slate-500">
                          <span className="text-[9px]">{isCollapsed ? 'MOSTRAR' : 'OCULTAR'}</span>
                          {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                        </div>
                      </button>

                      <AnimatePresence>
                        {!isCollapsed && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden bg-slate-950/40 p-2 border border-slate-850 mt-1"
                          >
                            <div className="space-y-1">
                              {recipe.ingredients.map((ing, idx) => (
                                <div key={idx} className="flex justify-between text-[10px] font-mono text-slate-450 py-0.5">
                                  <span className="truncate max-w-xs">{ing.name}</span>
                                  <span className="text-slate-500">
                                    {ing.servings} ración - {Math.round(ing.calories * ing.servings)} kcal / {Math.round(ing.protein * ing.servings)}g
                                  </span>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Log portion entry controls panel */}
                    <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <label className="text-[10px] text-slate-400 font-mono uppercase font-bold">Ración:</label>
                        <input
                          type="number"
                          step="0.25"
                          min="0.1"
                          value={quickAddPortions[recipe.id] || '1'}
                          onChange={(e) => handlePortionChange(recipe.id, e.target.value)}
                          className="w-14 h-7 text-center bg-slate-950 border border-slate-800 rounded-none text-xs font-mono font-bold text-slate-200 focus:outline-none"
                        />
                      </div>

                      <button
                        onClick={() => handleLogRecipe(recipe)}
                        className="py-1.5 px-3 bg-slate-950 hover:bg-lime-400 text-slate-200 hover:text-slate-950 border border-slate-800 hover:border-lime-400 transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Añadir Plato
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Macro details advice */}
          <div className="bg-slate-950/80 p-4 rounded-none border border-slate-900 flex gap-3 items-start">
            <Info className="w-5 h-5 text-lime-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <h5 className="text-[10px] font-mono uppercase tracking-wider font-bold text-slate-200">Platos y Recetas Compuestas</h5>
              <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                Las recetas te permiten fusionar múltiples alimentos en un solo registro cómodo. Perfecto para preparaciones complejas de varias porciones — simplemente especifica los ingredientes totales para elaborar el lote completo, y luego consume el porcentaje que decidas en cada momento (porciones).
              </p>
            </div>
          </div>
        </>
      ) : (
        /* Recommendations Tab View */
        <div className="space-y-6">
          {/* Daily Advice banner */}
          <div className="bg-slate-900 border border-slate-800 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-orange-400" />
              <h4 className="font-bold font-mono text-xs uppercase tracking-widest text-orange-400">Objetivo del Plan de Hoy: {targetCalories} kcal</h4>
            </div>
            <p className="text-xs text-slate-350 leading-relaxed font-sans">
              Para cumplir tu meta diaria de manera saludable, te recomendamos estructurar tu alimentación combinando platos densos en nutrientes (<span className="text-lime-400 font-bold">Fit</span>) con al menos una opción más estimulante (<span className="text-orange-400 font-bold">Sabrosa</span>) que evite la ansiedad y mantenga la adherencia a largo plazo.
            </p>
          </div>

          {/* Core Daily Selection menu */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-[10px] font-mono uppercase tracking-wider font-black text-slate-300">Sugerencia Especial para hoy</span>
              <button
                onClick={() => setRefreshCount(prev => prev + 1)}
                className="text-[9px] font-mono uppercase tracking-widest text-slate-455 hover:text-orange-400 border border-slate-800 hover:border-orange-500/30 px-2 py-1 bg-slate-950 transition cursor-pointer"
              >
                🔄 Ver otra combinación
              </button>
            </div>

            {!recs ? (
              <div className="bg-slate-950 border border-slate-850 p-6 text-center space-y-2">
                <p className="text-xs text-slate-450 font-mono uppercase tracking-wider">Aún no tienes recetas catalogadas en tu recetario para construir un menú diario.</p>
                <p className="text-[11px] text-slate-500">Importa instantáneamente alguna de nuestras recetas populares recomendadas abajo para activar este panel.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Sabroso portion block */}
                  <div className="bg-slate-950 border border-slate-850 p-4 space-y-3 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[8px] font-mono font-bold uppercase tracking-widest text-orange-400 bg-orange-500/10 border border-orange-500/30 px-2 py-0.5">🔥 Comida de Disfrute / Sabrosa</span>
                      </div>
                      
                      {recs.sabrosa ? (
                        <div className="space-y-2 pt-1">
                          <h5 className="font-extrabold text-sm uppercase text-slate-100">{recs.sabrosa.name}</h5>
                          <div className="flex gap-4 text-xs font-mono text-slate-400">
                            <span>{getRecipePortionMacros(recs.sabrosa).perPortionCal} kcal</span>
                            <span className="text-slate-650">|</span>
                            <span>{getRecipePortionMacros(recs.sabrosa).perPortionProt}g proteínas</span>
                          </div>
                        </div>
                      ) : (
                        <div className="py-6 text-center">
                          <p className="text-[10px] text-slate-500 font-mono uppercase">Sin comida de etiqueta "Sabroso" guardada.</p>
                          <p className="text-[9px] text-slate-550 mt-1">¡Crea o etiqueta una receta para habilitar esta casilla, o importa una abajo!</p>
                        </div>
                      )}
                    </div>

                    {recs.sabrosa && (
                      <button
                        onClick={() => {
                          onLogRecipeFromCatalog(recs.sabrosa!, 1);
                        }}
                        className="w-full py-1.5 bg-orange-500 hover:bg-orange-400 text-slate-950 font-black font-mono text-[9px] uppercase tracking-widest transition cursor-pointer"
                      >
                        + Registrar 1 ración en el diario
                      </button>
                    )}
                  </div>

                  {/* Healthy Fit block */}
                  <div className="bg-slate-950 border border-slate-850 p-4 space-y-3 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[8px] font-mono font-bold uppercase tracking-widest text-lime-400 bg-lime-450/10 border border-lime-450/20 px-2 py-0.5">🥦 Comida Balanceada / Fit o Neutral</span>
                      </div>
                      
                      {recs.fit ? (
                        <div className="space-y-2 pt-1">
                          <h5 className="font-extrabold text-sm uppercase text-slate-100">{recs.fit.name}</h5>
                          <div className="flex gap-4 text-xs font-mono text-slate-400">
                            <span>{getRecipePortionMacros(recs.fit).perPortionCal} kcal</span>
                            <span className="text-slate-650">|</span>
                            <span>{getRecipePortionMacros(recs.fit).perPortionProt}g proteínas</span>
                          </div>
                        </div>
                      ) : (
                        <div className="py-6 text-center">
                          <p className="text-[10px] text-slate-500 font-mono">No tienes platos marcados como Fit.</p>
                        </div>
                      )}
                    </div>

                    {recs.fit && (
                      <button
                        onClick={() => {
                          onLogRecipeFromCatalog(recs.fit!, 1);
                        }}
                        className="w-full py-1.5 bg-lime-400 hover:bg-lime-300 text-slate-950 font-black font-mono text-[9px] uppercase tracking-widest transition cursor-pointer"
                      >
                        + Registrar 1 ración en el diario
                      </button>
                    )}
                  </div>
                </div>

                {/* Combined statistics review of the daily balance */}
                {(() => {
                  const m1Cal = recs.sabrosa ? getRecipePortionMacros(recs.sabrosa).perPortionCal : 0;
                  const m1Prot = recs.sabrosa ? getRecipePortionMacros(recs.sabrosa).perPortionProt : 0;
                  const m2Cal = recs.fit ? getRecipePortionMacros(recs.fit).perPortionCal : 0;
                  const m2Prot = recs.fit ? getRecipePortionMacros(recs.fit).perPortionProt : 0;

                  const combinedCal = m1Cal + m2Cal;
                  const combinedProt = m1Prot + m2Prot;

                  const coveragePercent = Math.round((combinedCal * 100) / targetCalories);

                  return (
                    <div className="bg-slate-900 border border-slate-800 p-4 rounded-none flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div className="space-y-1">
                        <span className="text-[9px] font-mono text-slate-450 uppercase tracking-wider block">ANÁLISIS DE COMBINACIÓN PLAN SUGERIDO</span>
                        <p className="text-sm font-semibold text-slate-200">
                          Total raciones combinadas: <strong className="text-lime-400 font-mono">{combinedCal} kcal</strong> y <strong className="text-lime-400 font-mono">{combinedProt}g de proteínas</strong>
                        </p>
                      </div>

                      <div className="px-3 py-1.5 bg-slate-950 border border-slate-850 rounded-none text-right shrink-0">
                        <span className="text-[9px] font-mono text-slate-400 block uppercase">Cubre el:</span>
                        <span className="text-base font-black font-mono text-orange-400">{coveragePercent}% <span className="text-[10px] font-normal text-slate-455">del total diario ({targetCalories} kcal)</span></span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Preset templates list for easy starter pack */}
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-2">
              <h5 className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-300">💡 Recetas Populares Sabor/Fit listas para importar</h5>
              <p className="text-[11px] text-slate-500 mt-1 font-sans">Importa estas recetas predefinidas diseñadas por nutricionistas en un solo clic para agregarlas a tu catálogo personal.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PREDEFINED_RECIPES_TEMPLATES.map((tpl, i) => {
                const totalCal = tpl.ingredients.reduce((s, ing) => s + (ing.calories * ing.servings), 0);
                const totalProt = tpl.ingredients.reduce((s, ing) => s + (ing.protein * ing.servings), 0);
                const perPortionCal = Math.round(totalCal / tpl.portions);
                const perPortionProt = Math.round(totalProt / tpl.portions);

                // Check if recipe with same name already imported
                const isImported = recipes.some(r => r.name.toLowerCase() === tpl.name.toLowerCase());

                return (
                  <div key={i} className="bg-slate-900 border border-slate-800 p-4 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <h6 className="font-bold text-xs uppercase text-slate-105">{tpl.name}</h6>
                        
                        {tpl.tag === 'sabroso' ? (
                          <span className="text-[8px] font-mono text-orange-400 bg-orange-500/10 border border-orange-500/30 px-1 rounded-none uppercase tracking-wide leading-none py-0.5 shrink-0">Sabroso</span>
                        ) : tpl.tag === 'neutral' ? (
                          <span className="text-[8px] font-mono text-slate-400 bg-slate-800 border border-slate-700 px-1 rounded-none uppercase tracking-wide leading-none py-0.5 shrink-0">Neutral</span>
                        ) : (
                          <span className="text-[8px] font-mono text-lime-400 bg-lime-450/10 border border-lime-400/20 px-1 rounded-none uppercase tracking-wide leading-none py-0.5 shrink-0">Fit</span>
                        )}
                      </div>

                      <div className="text-[10px] font-mono text-slate-450 space-y-0.5 bg-slate-950 p-2">
                        <p className="font-bold text-slate-350">Macros por {tpl.servingName || 'ración'}:</p>
                        <p className="text-slate-200">🔥 {perPortionCal} kcal | 🍖 {perPortionProt}g proteínas ({tpl.portions} ración)</p>
                      </div>

                      <div className="text-[10px] text-slate-500 font-mono">
                        <p className="font-bold underline mb-1">Ingredientes:</p>
                        <ul className="list-disc list-inside space-y-0.5">
                          {tpl.ingredients.slice(0, 3).map((ing, k) => (
                            <li key={k} className="truncate">{ing.name} (x{ing.servings})</li>
                          ))}
                          {tpl.ingredients.length > 3 && <li className="italic text-[9px] list-none pl-3 text-slate-600">+ {tpl.ingredients.length - 3} ingredientes más...</li>}
                        </ul>
                      </div>
                    </div>

                    <button
                      onClick={() => handleImportTemplate(tpl)}
                      disabled={isImported}
                      className={`w-full py-2 font-mono text-[9px] uppercase tracking-widest font-bold transition flex items-center justify-center gap-1 cursor-pointer select-none ${
                        isImported
                          ? 'bg-slate-950 text-slate-60) border border-dashed border-slate-850 cursor-not-allowed'
                          : 'bg-slate-950 hover:bg-lime-450 text-slate-300 hover:text-slate-950 border border-slate-800 hover:border-lime-400'
                      }`}
                    >
                      {isImported ? '✓ Ya importada' : '+ Importar al Recetario'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
