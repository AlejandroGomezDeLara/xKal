import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Search, Trash2, Edit3, PlusCircle, ShoppingBag, X } from 'lucide-react';
import { Product, Recipe, RecipeIngredient, UserConfig } from '../types';
import RecetasTab from './RecetasTab';

interface ProductosProps {
  products: Product[];
  recipes: Recipe[];
  config: UserConfig;
  onCreateProduct: (name: string, calories: number, protein: number, servingName?: string) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onLogFromCatalog: (product: Product, servings: number) => void;
  onCreateRecipe: (name: string, portions: number, ingredients: RecipeIngredient[], servingName?: string) => void;
  onUpdateRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (id: string) => void;
  onLogRecipeFromCatalog: (recipe: Recipe, servings: number) => void;
  onShowToast?: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export default function Productos({
  products,
  recipes,
  config,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onLogFromCatalog,
  onCreateRecipe,
  onUpdateRecipe,
  onDeleteRecipe,
  onLogRecipeFromCatalog,
  onShowToast
}: ProductosProps) {
  const [activeCatalog, setActiveCatalog] = useState<'alimentos' | 'recetas'>('alimentos');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Create / Edit states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [servingName, setServingName] = useState('');

  // Servings picker for quick add
  const [quickAddServings, setQuickAddServings] = useState<{ [productId: string]: string }>({});

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleOpenCreateForm = () => {
    setEditingProduct(null);
    setName('');
    setCalories('');
    setProtein('');
    setServingName('100g');
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (product: Product) => {
    setEditingProduct(product);
    setName(product.name);
    setCalories(product.calories.toString());
    setProtein(product.protein.toString());
    setServingName(product.servingName || 'unidad');
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !calories) return;

    const kcal = parseFloat(calories);
    const prot = parseFloat(protein) || 0;

    if (editingProduct) {
      onUpdateProduct({ ...editingProduct, name, calories: kcal, protein: prot, servingName: servingName || 'unidad' });
    } else {
      onCreateProduct(name, kcal, prot, servingName || 'unidad');
    }
    closeForm();
  };

  const handleAddToday = (product: Product) => {
    const multStr = quickAddServings[product.id] || '1';
    const mult = parseFloat(multStr) || 1;
    onLogFromCatalog(product, mult);
  };

  const handleServingMultiplierChange = (productId: string, val: string) => {
    setQuickAddServings(prev => ({
      ...prev,
      [productId]: val
    }));
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setName('');
    setCalories('');
    setProtein('');
    setServingName('');
    setEditingProduct(null);
  };

  return (
    <div className="space-y-6">

      {/* Modal: Create / Edit product */}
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
              className="w-full max-w-lg bg-slate-900 border border-slate-800 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-4 border-b border-slate-800 flex justify-between items-center">
                <h3 className="font-bold font-mono text-xs uppercase tracking-wider text-slate-100">
                  {editingProduct ? 'Editar alimento' : 'Nuevo alimento'}
                </h3>
                <button onClick={closeForm} className="text-slate-500 hover:text-slate-200 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Nombre</label>
                    <input
                      type="text"
                      placeholder="Ej. filete de ternera"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-lime-400"
                      required
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Porción base</label>
                    <input
                      type="text"
                      placeholder="Ej. 100g, unidad, cucharada"
                      value={servingName}
                      onChange={e => setServingName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-lime-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Calorías (kcal)</label>
                    <input
                      type="number"
                      placeholder="0"
                      value={calories}
                      onChange={e => setCalories(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-lime-400"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Proteínas (g)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="0"
                      value={protein}
                      onChange={e => setProtein(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-lime-400"
                    />
                  </div>
                </div>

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
                    className="px-4 py-2 bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-xs uppercase tracking-wider transition cursor-pointer"
                  >
                    {editingProduct ? 'Guardar cambios' : 'Crear alimento'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sleek Switch Selector Component */}
      <div className="grid grid-cols-2 bg-slate-950 p-1 border border-slate-800">
        <button
          onClick={() => setActiveCatalog('alimentos')}
          className={`py-2 text-center text-xs font-mono font-bold uppercase tracking-wider transition cursor-pointer ${
            activeCatalog === 'alimentos'
              ? 'bg-lime-400 text-slate-950 font-black'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Alimentos Base
        </button>
        <button
          onClick={() => setActiveCatalog('recetas')}
          className={`py-2 text-center text-xs font-mono font-bold uppercase tracking-wider transition cursor-pointer ${
            activeCatalog === 'recetas'
              ? 'bg-lime-400 text-slate-950 font-black'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Recetas / Platos ({recipes.length})
        </button>
      </div>

      {activeCatalog === 'recetas' ? (
        <RecetasTab
          products={products}
          recipes={recipes}
          config={config}
          onCreateRecipe={onCreateRecipe}
          onUpdateRecipe={onUpdateRecipe}
          onDeleteRecipe={onDeleteRecipe}
          onLogRecipeFromCatalog={onLogRecipeFromCatalog}
          onShowToast={onShowToast}
        />
      ) : (
        <div className="space-y-6">
          {/* Search Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="Buscar en tus productos predefinidos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-none text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-lime-400 focus:ring-1 focus:ring-lime-400"
              />
            </div>

            <button
              onClick={handleOpenCreateForm}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-lime-400 hover:bg-lime-300 text-slate-950 rounded-none text-xs font-black uppercase tracking-wider transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-slate-950" />
              Nuevo Alimento
            </button>
          </div>

          {/* Catalog Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredProducts.length === 0 ? (
              <div className="col-span-full text-center py-16 bg-slate-950 border border-dashed border-slate-800 rounded-none">
                <ShoppingBag className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-slate-400 text-xs font-mono uppercase tracking-wider">No se encontraron productos predefinidos.</p>
                <p className="text-[10px] text-slate-500 mt-1 font-mono uppercase">Crea un Alimento nuevo para acelerar tus registros.</p>
              </div>
            ) : (
              filteredProducts.map(product => (
                <div
                  key={product.id}
                  className="bg-slate-900 border border-slate-800 rounded-none p-4 flex flex-col justify-between gap-3 hover:border-slate-700 transition"
                >
                  {/* Top Row: Food Details */}
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-100 text-sm uppercase tracking-tight">{product.name}</h4>
                      <span className="text-[10px] text-slate-400 font-mono uppercase block mt-0.5">
                        Porción: <strong className="text-slate-300 font-bold">{product.servingName || 'unidad'}</strong>
                      </span>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleOpenEditForm(product)}
                        className="p-1.5 text-slate-400 hover:text-lime-400 hover:bg-slate-950 border border-transparent hover:border-slate-800 rounded-none transition"
                        title="Editar producto"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`¿Eliminar ${product.name} de tus productos predefinidos?`)) {
                            onDeleteProduct(product.id);
                          }
                        }}
                        className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-950 border border-transparent hover:border-slate-800 rounded-none transition"
                        title="Eliminar producto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Middle Row: Nutritional values pill badges */}
                  <div className="flex gap-2">
                    <span className="px-2.5 py-1 bg-slate-950 text-lime-400 border border-slate-850 text-[10px] font-mono font-bold rounded-none flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-lime-400 rounded-none" /> {product.calories} kcal
                    </span>
                    <span className="px-2.5 py-1 bg-slate-950 text-slate-300 border border-slate-850 text-[10px] font-mono font-bold rounded-none flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-slate-500 rounded-none" /> {product.protein}g proteína
                    </span>
                  </div>

                  {/* Bottom Row: Quick Log today Servings action panel */}
                  <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] text-slate-400 font-mono uppercase font-bold">Cant:</label>
                      <input
                        type="number"
                        step="0.25"
                        min="0.1"
                        value={quickAddServings[product.id] || '1'}
                        onChange={(e) => handleServingMultiplierChange(product.id, e.target.value)}
                        className="w-14 h-7 text-center bg-slate-950 border border-slate-800 rounded-none text-xs font-mono font-bold text-slate-200 focus:outline-none"
                      />
                    </div>

                    <button
                      onClick={() => handleAddToday(product)}
                      className="py-1.5 px-3 bg-slate-950 hover:bg-lime-400 text-slate-200 hover:text-slate-950 border border-slate-800 hover:border-lime-400 transition rounded-none text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Añadir hoy
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>
      )}
    </div>
  );
}
