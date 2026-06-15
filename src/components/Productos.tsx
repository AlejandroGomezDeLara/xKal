import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Plus, Search, Trash2, Edit3, Check, Sparkles, PlusCircle, AlertCircle, ShoppingBag, Info } from 'lucide-react';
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

  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isFormOpen && formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [isFormOpen]);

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
      onUpdateProduct({
        ...editingProduct,
        name,
        calories: kcal,
        protein: prot,
        servingName: servingName || 'unidad'
      });
    } else {
      onCreateProduct(name, kcal, prot, servingName || 'unidad');
    }

    setIsFormOpen(false);
    setName('');
    setCalories('');
    setProtein('');
    setServingName('');
    setEditingProduct(null);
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

  return (
    <div className="space-y-6">
      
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

          {/* Form Dialog/Card */}
          {isFormOpen && (
            <motion.div
              ref={formRef}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-slate-900 border border-slate-800 rounded-none p-5 shadow-2xl relative"
            >
              <h3 className="font-bold font-mono text-xs uppercase tracking-wider text-slate-100 mb-4">
                {editingProduct ? 'EDITAR PRODUCTO PREDEFINIDO' : 'CREAR PRODUCTO PREDEFINIDO'}
              </h3>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Nombre</label>
                    <input
                      type="text"
                      placeholder="Ej. filete de ternera, queso batido"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-none text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-lime-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Medida/Porción base</label>
                    <input
                      type="text"
                      placeholder="Ej. 100, unidad, cucharada"
                      value={servingName}
                      onChange={(e) => setServingName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-none text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-lime-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Calorías por porción (kcal)</label>
                    <input
                      type="number"
                      placeholder="Valor"
                      value={calories}
                      onChange={(e) => setCalories(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-none text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-lime-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Proteínas por porción (g)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Valor"
                      value={protein}
                      onChange={(e) => setProtein(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-none text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-lime-400"
                    />
                  </div>
                </div>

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
                    className="px-4 py-2 bg-lime-400 hover:bg-lime-300 text-slate-950 font-black rounded-none text-xs uppercase tracking-wider"
                  >
                    {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}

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

          {/* Info card helpers */}
          <div className="bg-slate-950/80 p-4 rounded-none border border-slate-900 flex gap-3 items-start">
            <Info className="w-5 h-5 text-lime-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <h5 className="text-[10px] font-mono uppercase tracking-wider font-bold text-slate-200">¿Cómo funcionan los productos predefinidos?</h5>
              <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                Puedes predefinir los ingredientes y comidas que repites con frecuencia. Al añadirlos a tu diario desde el panel "Inicio" o desde aquí, simplemente multiplicas las raciones que consumes para calcular las calorías reales exactas instantáneamente.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
