import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Settings, Check, Flame, Trophy, Scale, ShieldAlert, Sparkles, AlertCircle, Dumbbell, User } from 'lucide-react';
import { UserConfig, GoalType } from '../types';

interface AjustesProps {
  config: UserConfig;
  onUpdateConfig: (newConfig: UserConfig) => void;
  onShowToast?: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export default function Ajustes({ config, onUpdateConfig, onShowToast }: AjustesProps) {
  const [maintenance, setMaintenance] = useState(config.maintenance.toString());
  const [goal, setGoal] = useState<GoalType>(config.goal);
  const [adjustmentValue, setAdjustmentValue] = useState(config.adjustmentValue.toString());
  const [proteinTarget, setProteinTarget] = useState(config.proteinTarget.toString());
  const [weight, setWeight] = useState(config.weight.toString());
  const [stepsGoal, setStepsGoal] = useState((config.stepsGoal || 10000).toString());

  const [savedSuccess, setSavedSuccess] = useState(false);

  // Computations for real-time target preview
  const mVal = parseFloat(maintenance) || 0;
  const aVal = parseFloat(adjustmentValue) || 0;
  const computedTargetCalories = goal === 'deficit'
    ? mVal - aVal
    : goal === 'superavit'
      ? mVal + aVal
      : mVal;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const parsedMaintenance = Math.round(parseFloat(maintenance)) || 2000;
    const parsedAdjustment = Math.round(parseFloat(adjustmentValue)) || 300;
    const parsedProtein = Math.round(parseFloat(proteinTarget)) || 120;
    const parsedWeight = parseFloat(weight) || 75;
    const parsedSteps = Math.round(parseFloat(stepsGoal)) || 10000;

    onUpdateConfig({
      maintenance: parsedMaintenance,
      goal,
      adjustmentValue: parsedAdjustment,
      proteinTarget: parsedProtein,
      weight: Math.round(parsedWeight * 10) / 10,
      stepsGoal: parsedSteps
    });

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
    }, 2500);
  };

  // Protein calculator recommendations based on weight
  const currentWeightNum = parseFloat(weight) || config.weight;
  const recProteinMin = Math.round(currentWeightNum * 1.6);
  const recProteinMax = Math.round(currentWeightNum * 2.2);

  return (
    <div className="space-y-6">
      {/* Real-time calculated target preview helper card */}
      <div className="bg-slate-950 border border-slate-800 p-5 rounded-none relative overflow-hidden">
        <h4 className="text-[10px] font-mono text-lime-400 font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-lime-400" /> Presupuesto Objetivo Calculado
        </h4>

        <div className="flex justify-between items-baseline">
          <div>
            <span className="text-4xl font-mono font-black text-slate-100">{computedTargetCalories}</span>
            <span className="text-xs text-slate-400 ml-1.5 font-mono uppercase">kcal diarias</span>
          </div>

          <div className="text-right">
            <span className="text-sm font-bold font-mono text-lime-400">{proteinTarget}g</span>
            <p className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">Proteínas meta</p>
          </div>
        </div>

        <p className="text-[11px] text-slate-450 mt-3 leading-relaxed">
          Tu ingesta meta se actualiza basándote en un mantenimiento de <strong className="text-slate-200 font-semibold">{maintenance} kcal</strong> ajustadas por un {goal === 'deficit' ? 'déficit' : goal === 'superavit' ? 'superávit' : 'mantenimiento'} de <strong className="text-slate-200 font-semibold">{goal === 'mantenimiento' ? '0' : adjustmentValue} kcal</strong>.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Goal Selector pills */}
        <div className="space-y-2">
          <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
            Tu Meta de Control
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'deficit', label: 'Déficit', desc: 'Perder Grasa' },
              { id: 'mantenimiento', label: 'Mantener', desc: 'Mismo Peso' },
              { id: 'superavit', label: 'Superávit', desc: 'Ganar Músculo' },
            ].map(item => {
              const isActive = goal === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setGoal(item.id as GoalType)}
                  className={`p-3 rounded-none border text-center transition cursor-pointer ${
                    isActive
                      ? 'bg-lime-400 border-lime-400 text-slate-950'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <span className={`block text-xs font-mono font-bold uppercase tracking-wider ${isActive ? 'text-slate-950 font-black' : 'text-slate-200'}`}>
                    {item.label}
                  </span>
                  <span className={`text-[8px] font-mono uppercase block mt-0.5 ${isActive ? 'text-slate-900' : 'text-slate-500'}`}>{item.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Maintenance Calories & Adjustment Values */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
              Calorías Mantenimiento (kcal)
            </label>
            <input
              type="number"
              value={maintenance}
              onChange={(e) => setMaintenance(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-lime-400 rounded-none text-xs sm:text-sm text-slate-200 focus:outline-none"
              placeholder="Ej. 2200"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className={`block text-[10px] font-mono font-bold uppercase tracking-wider ${goal === 'mantenimiento' ? 'text-slate-600' : 'text-slate-400'}`}>
              Ajuste de Meta (kcal)
            </label>
            <input
              type="number"
              value={adjustmentValue}
              onChange={(e) => setAdjustmentValue(e.target.value)}
              disabled={goal === 'mantenimiento'}
              className="w-full px-3.5 py-2.5 bg-slate-950 disabled:opacity-30 border border-slate-800 focus:border-lime-400 rounded-none text-xs sm:text-sm text-slate-200 focus:outline-none"
              placeholder="Ej. 400"
              required
            />
          </div>
        </div>

        {/* Protein Target, Reference Weight & Steps Goal */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
              Meta de Proteínas Base (g)
            </label>
            <input
              type="number"
              value={proteinTarget}
              onChange={(e) => setProteinTarget(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-lime-400 rounded-none text-xs sm:text-sm text-slate-200 focus:outline-none"
              placeholder="Ej. 130"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
              Tu Peso Actual Base (kg)
            </label>
            <input
              type="number"
              step="0.1"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-lime-400 rounded-none text-xs sm:text-sm text-slate-200 focus:outline-none"
              placeholder="Ej. 78.5"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
              Meta de Pasos Diarios
            </label>
            <input
              type="number"
              value={stepsGoal}
              onChange={(e) => setStepsGoal(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-lime-400 rounded-none text-xs sm:text-sm text-slate-200 focus:outline-none"
              placeholder="Ej. 10000"
              required
            />
          </div>
        </div>

        {/* Micro advice section */}
        <div className="bg-slate-900 p-4 border border-slate-800 rounded-none space-y-1.5">
          <h5 className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
            <Dumbbell className="w-3.5 h-3.5 text-lime-400" /> Consejos personalizados para proteínas
          </h5>
          <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
            Para un peso de <strong className="text-slate-200 font-bold">{currentWeightNum} kg</strong>, el requerimiento diario recomendado para optimizar retención de masa muscular o hipertrofia oscila entre <strong className="text-lime-400 font-mono">{recProteinMin}g</strong> y <strong className="text-lime-400 font-mono">{recProteinMax}g</strong> (basado en un rango de 1.6g a 2.2g por kg).
          </p>
        </div>

        {/* Submit */}
        <div className="flex items-center gap-4 pt-3">
          <button
            type="submit"
            className="flex-1 py-3.5 bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-xs tracking-widest uppercase rounded-none shadow-lg transition duration-150 cursor-pointer text-center"
          >
            Guardar Configuración
          </button>
        </div>

        {savedSuccess && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3 bg-slate-950 text-lime-400 border border-lime-500/20 rounded-none text-xs font-mono uppercase font-bold text-center flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4 text-lime-400" /> CONFIGURACIÓN GUARDADA Y METAS RECALCULADAS CON ÉXITO
          </motion.div>
        )}
      </form>
    </div>
  );
}
