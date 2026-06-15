import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Search, Trash2, Edit3, PlusCircle, Utensils, X } from 'lucide-react';
import { Product, Recipe, RecipeIngredient, UserConfig } from '../types';

interface RecetasTabProps {
  products: Product[];
  recipes: Recipe[];
  config: UserConfig;
  onCreateRecipe: (name: string, portions: number, ingredients: RecipeIngredient[], servingName?: string) => void;
  onUpdateRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (id: string) => void;
  onLogRecipeFromCatalog: (recipe: Recipe, servings: number) => void;
  onShowToast?: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export default function RecetasTab({
  products,
  recipes,
  onCreateRecipe,
  onUpdateRecipe,
  onDeleteRecipe,
  onLogRecipeFromCatalog,
  onShowToast,
}: RecetasTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);

  const [name, setName] = useState('');
  const [portions, setPortions] = useState('1');
  const [servingName, setServingName] = useState('ración');
  const [ingredientsList, setIngredientsList] = useState<RecipeIngredient[]>([]);

  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [ingredientQty, setIngredientQty] = useState('1');

  const [quickAddPortions, setQuickAddPortions] = useState<{ [id: string]: string }>({});

  const filteredRecipes = recipes.filter(r =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredProductsForForm = products
    .filter(p => p.name.toLowerCase().includes(productSearchQuery.toLowerCase()))
    .slice(0, 6);

  const selectedProduct = products.find(p => p.id === selectedProductId);

  const openCreateForm = () => {
    setEditingRecipe(null);
    setName('');
    setPortions('1');
    setServingName('ración');
    setIngredientsList([]);
    setProductSearchQuery('');
    setSelectedProductId('');
    setIngredientQty('1');
    setIsFormOpen(true);
  };

  const openEditForm = (recipe: Recipe) => {
    setEditingRecipe(recipe);
    setName(recipe.name);
    setPortions(recipe.portions.toString());
    setServingName(recipe.servingName || 'ración');
    setIngredientsList(recipe.ingredients);
    setProductSearchQuery('');
    setSelectedProductId('');
    setIngredientQty('1');
    setIsFormOpen(true);
  };

  const handleAddIngredient = () => {
    const prod = products.find(p => p.id === selectedProductId);
    if (!prod) return;
    const qty = parseFloat(ingredientQty);
    if (!qty || qty <= 0) return;

    const existingIndex = ingredientsList.findIndex(i => i.productId === selectedProductId);
    if (existingIndex >= 0) {
      const updated = [...ingredientsList];
      updated[existingIndex] = { ...updated[existingIndex], servings: updated[existingIndex].servings + qty };
      setIngredientsList(updated);
    } else {
      setIngredientsList([...ingredientsList, {
        productId: prod.id,
        name: prod.name,
        calories: prod.calories,
        protein: prod.protein,
        servingName: prod.servingName,
        servings: qty,
      }]);
    }
    setSelectedProductId('');
    setProductSearchQuery('');
    setIngredientQty('1');
  };

  const handleRemoveIngredient = (idx: number) => {
    setIngredientsList(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || ingredientsList.length === 0) return;
    const portVal = Math.max(1, Math.round(parseFloat(portions) || 1));
    if (editingRecipe) {
      onUpdateRecipe({ ...editingRecipe, name, portions: portVal, servingName: servingName || 'ración', ingredients: ingredientsList });
    } else {
      onCreateRecipe(name, portVal, ingredientsList, servingName || 'ración');
    }
    setIsFormOpen(false);
  };

  const getPortionMacros = (recipe: Recipe) => {
    const totalCal = recipe.ingredients.reduce((s, i) => s + i.calories * i.servings, 0);
    const totalProt = recipe.ingredients.reduce((s, i) => s + i.protein * i.servings, 0);
    return {
      cal: Math.round(totalCal / recipe.portions),
      prot: Math.round(totalProt / recipe.portions),
    };
  };

  const formTotalCal = Math.round(ingredientsList.reduce((s, i) => s + i.calories * i.servings, 0));
  const formTotalProt = Math.round(ingredientsList.reduce((s, i) => s + i.protein * i.servings, 0));
  const portionsNum = Math.max(1, parseFloat(portions) || 1);

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingRecipe(null);
    setName('');
    setPortions('1');
    setServingName('ración');
    setIngredientsList([]);
    setProductSearchQuery('');
    setSelectedProductId('');
  };

  return (
    <div className="space-y-4">

      {/* Modal: Create / Edit recipe */}
      <AnimatePresence>
        {isFormOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center"
            onClick={closeForm}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.15 }}
              className="w-full max-w-lg max-h-[85vh] overflow-y-auto bg-slate-900 border border-slate-800 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              {/* Modal header */}
              <div className="p-4 border-b border-slate-800 flex justify-between items-center sticky top-0 bg-slate-900 z-10">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-lime-400">
                  {editingRecipe ? 'Editar receta' : 'Nueva receta'}
                </h3>
                <button onClick={closeForm} className="text-slate-500 hover:text-slate-300 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal body */}
              <form onSubmit={handleSubmit} className="p-4 space-y-4">
                <input
                  type="text"
                  placeholder="Nombre del plato (ej. Tortitas de avena)"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-lime-400"
                  required
                  autoFocus
                />

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Número de raciones</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={portions}
                      onChange={e => setPortions(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-sm text-slate-100 font-mono focus:outline-none focus:border-lime-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Unidad (ej. ración, plato)</label>
                    <input
                      type="text"
                      value={servingName}
                      onChange={e => setServingName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-lime-400"
                    />
                  </div>
                </div>

                {/* Ingredient list */}
                {ingredientsList.length > 0 && (
                  <div className="bg-slate-950 border border-slate-800 divide-y divide-slate-800">
                    {ingredientsList.map((ing, idx) => (
                      <div key={idx} className="flex items-center justify-between px-3 py-2">
                        <div className="flex-1 min-w-0">
                          <span className="text-xs font-bold text-slate-200 truncate block">{ing.name}</span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            x{ing.servings} · {Math.round(ing.calories * ing.servings)} kcal · {Math.round(ing.protein * ing.servings)}g prot
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveIngredient(idx)}
                          className="ml-3 text-slate-500 hover:text-rose-400 transition cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add ingredient */}
                <div className="space-y-2">
                  <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Añadir ingrediente</label>
                  {products.length === 0 ? (
                    <p className="text-xs text-slate-500 font-mono">Primero crea alimentos en la pestaña "Alimentos Base".</p>
                  ) : (
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
                        <input
                          type="text"
                          placeholder="Buscar alimento base..."
                          value={productSearchQuery}
                          onChange={e => { setProductSearchQuery(e.target.value); setSelectedProductId(''); }}
                          className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-lime-400"
                        />
                      </div>

                      {productSearchQuery && !selectedProductId && (
                        <div className="border border-slate-800 bg-slate-950 divide-y divide-slate-800 max-h-36 overflow-y-auto">
                          {filteredProductsForForm.length === 0 ? (
                            <p className="px-3 py-2 text-[10px] text-slate-500 font-mono">Sin resultados</p>
                          ) : filteredProductsForForm.map(p => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => { setSelectedProductId(p.id); setProductSearchQuery(p.name); }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 transition"
                            >
                              <span className="block text-xs font-bold text-slate-200">{p.name}</span>
                              <span className="text-[10px] text-slate-500 font-mono">{p.calories} kcal · {p.protein}g prot / {p.servingName || 'unidad'}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {selectedProductId && selectedProduct && (
                        <div className="flex gap-2 items-center">
                          <div className="flex-1 px-3 py-2 bg-slate-950 border border-lime-400/30 text-[10px] text-lime-400 font-mono truncate">
                            {selectedProduct.name} · {selectedProduct.calories} kcal/{selectedProduct.servingName || 'u'}
                          </div>
                          <input
                            type="number"
                            step="any"
                            min="0.01"
                            value={ingredientQty}
                            onChange={e => setIngredientQty(e.target.value)}
                            className="w-16 h-9 text-center bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 focus:outline-none"
                            placeholder="cant"
                          />
                          <button
                            type="button"
                            onClick={handleAddIngredient}
                            className="h-9 px-3 bg-slate-800 hover:bg-lime-400 text-slate-200 hover:text-slate-950 border border-slate-700 text-xs font-bold uppercase transition cursor-pointer"
                          >
                            + Añadir
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Macro summary */}
                {ingredientsList.length > 0 && (
                  <div className="flex gap-4 px-3 py-2.5 bg-slate-950 border border-slate-800 text-xs font-mono">
                    <div>
                      <span className="text-slate-500 block text-[9px] uppercase">Total receta</span>
                      <span className="text-slate-200 font-bold">{formTotalCal} kcal · {formTotalProt}g prot</span>
                    </div>
                    <div className="border-l border-slate-800 pl-4">
                      <span className="text-slate-500 block text-[9px] uppercase">Por {servingName || 'ración'}</span>
                      <span className="text-lime-400 font-bold">{Math.round(formTotalCal / portionsNum)} kcal · {Math.round(formTotalProt / portionsNum)}g prot</span>
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="px-4 py-2 bg-slate-950 border border-slate-800 text-xs font-mono text-slate-400 hover:text-slate-200 transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={ingredientsList.length === 0}
                    className="px-4 py-2 bg-lime-400 hover:bg-lime-300 disabled:opacity-30 text-slate-950 text-xs font-black uppercase tracking-wider transition cursor-pointer"
                  >
                    {editingRecipe ? 'Guardar cambios' : 'Crear receta'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Buscar receta..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-lime-400"
          />
        </div>
        <button
          onClick={openCreateForm}
          className="flex items-center gap-1.5 px-4 py-2 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-black uppercase tracking-wider transition cursor-pointer shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          Nueva
        </button>
      </div>

      {/* Recipe list */}
      <div className="space-y-2">
        {filteredRecipes.length === 0 ? (
          <div className="text-center py-12 bg-slate-950 border border-dashed border-slate-800">
            <Utensils className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-slate-400 text-xs font-mono uppercase">Sin recetas guardadas.</p>
            <p className="text-[10px] text-slate-500 mt-1 font-mono">Crea tu primera receta con el botón "Nueva".</p>
          </div>
        ) : (
          filteredRecipes.map(recipe => {
            const { cal, prot } = getPortionMacros(recipe);
            return (
              <div key={recipe.id} className="bg-slate-900 border border-slate-800 p-4 hover:border-slate-700 transition">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-bold text-slate-100 text-sm uppercase tracking-tight">{recipe.name}</h4>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                      {cal} kcal · {prot}g prot / {recipe.servingName || 'ración'} · {recipe.ingredients.length} ingredientes
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => openEditForm(recipe)}
                      className="p-1.5 text-slate-400 hover:text-lime-400 transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => { if (confirm(`¿Eliminar "${recipe.name}"?`)) onDeleteRecipe(recipe.id); }}
                      className="p-1.5 text-slate-500 hover:text-rose-400 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-slate-400 font-mono uppercase font-bold">Raciones:</label>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      value={quickAddPortions[recipe.id] || '1'}
                      onChange={e => setQuickAddPortions(prev => ({ ...prev, [recipe.id]: e.target.value }))}
                      className="w-14 h-7 text-center bg-slate-950 border border-slate-800 text-xs font-mono font-bold text-slate-200 focus:outline-none"
                    />
                  </div>
                  <button
                    onClick={() => onLogRecipeFromCatalog(recipe, parseFloat(quickAddPortions[recipe.id] || '1') || 1)}
                    className="flex items-center gap-1 py-1.5 px-3 bg-slate-950 hover:bg-lime-400 text-slate-200 hover:text-slate-950 border border-slate-800 hover:border-lime-400 transition text-[10px] font-mono font-bold uppercase tracking-widest cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Añadir hoy
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
