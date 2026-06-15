import React, { useState } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, Calendar, Trophy, Sparkles, Scale, Percent, Zap, RefreshCw, BarChart2, Flame } from 'lucide-react';
import { DailyLog, UserConfig } from '../types';
import { fromDateKey, getPastDateRange } from '../utils/dates';
import { createEmptyDailyLog } from '../utils/logs';

interface ProgresoProps {
  config: UserConfig;
  allLogs: DailyLog[]; // including mock history
  todayWeight?: number;
  onUpdateWeight: (weight: number) => void;
  onShowToast?: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export default function Progreso({ config, allLogs, todayWeight, onUpdateWeight, onShowToast }: ProgresoProps) {
  const [activeTab, setActiveTab] = useState<'weekly' | 'monthly'>('weekly');

  // Weight form states
  const [weightInput, setWeightInput] = useState(todayWeight?.toString() || config.weight.toString());
  const [isUpdatingWeight, setIsUpdatingWeight] = useState(false);

  React.useEffect(() => {
    if (todayWeight !== undefined) {
      setWeightInput(todayWeight.toString());
    }
  }, [todayWeight]);

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weightInput);
    if (!isNaN(w) && w > 20) {
      onUpdateWeight(w);
      setIsUpdatingWeight(false);
    }
  };

  // Determine target calories based on active config
  const targetCalories = config.goal === 'deficit' 
    ? config.maintenance - config.adjustmentValue 
    : config.goal === 'superavit' 
      ? config.maintenance + config.adjustmentValue 
      : config.maintenance;

  const periodDays = activeTab === 'weekly' ? 7 : 30;
  const periodLabel = activeTab === 'weekly' ? '7d' : '30d';
  const logsByDate = new Map(allLogs.map((log) => [log.date, log]));
  const activeLogs = getPastDateRange(periodDays).map(
    (date) => logsByDate.get(date) ?? createEmptyDailyLog(date),
  );

  // Calculate Metrics
  const caloriesByDay = activeLogs.map((log) => ({
    log,
    calories: log.entries.reduce((sum, entry) => sum + entry.calories, 0),
    protein: log.entries.reduce((sum, entry) => sum + entry.protein, 0),
  }));
  const daysWithCalories = caloriesByDay.filter((day) => day.calories > 0);
  const totalCal = daysWithCalories.reduce((sum, day) => sum + day.calories, 0);
  const totalProt = daysWithCalories.reduce((sum, day) => sum + day.protein, 0);
  const avgCalories = daysWithCalories.length > 0 ? Math.round(totalCal / daysWithCalories.length) : 0;
  const avgProtein = daysWithCalories.length > 0 ? Math.round(totalProt / daysWithCalories.length) : 0;
  const proteinCompliance = config.proteinTarget > 0 ? Math.round((avgProtein / config.proteinTarget) * 100) : 0;

  // Weights
  const weightLogs = activeLogs.filter((log) => typeof log.weight === 'number');
  const weights = weightLogs.map((log) => log.weight as number).filter((weight) => weight > 0);
  const avgWeight = weights.length > 0 ? Math.round((weights.reduce((sum, w) => sum + w, 0) / weights.length) * 10) / 10 : config.weight;
  
  const initialWeight = weights.length > 0 ? weights[0] : config.weight;
  const currentWeight = weights.length > 0 ? weights[weights.length - 1] : config.weight;
  const weightChange = Math.round((currentWeight - initialWeight) * 10) / 10;

  // Physical activity & steps logic
  const daysWithSteps = activeLogs.filter(log => log.steps !== undefined).length;
  const totalSteps = activeLogs.reduce((sum, log) => sum + (log.steps || 0), 0);
  const avgSteps = daysWithSteps > 0 ? Math.round(totalSteps / daysWithSteps) : 0;

  const totalWorkouts = activeLogs.reduce((sum, log) => sum + (log.workouts?.length || 0), 0);

  // Target compliance: How many days were within +/- 150 calories of target (or below/above appropriately depending on deficit/superavit goals)
  const complianceDays = caloriesByDay.filter(({ calories }) => {
    if (calories === 0) return false;
    
    if (config.goal === 'deficit') {
      return calories <= targetCalories + 100;
    } else if (config.goal === 'superavit') {
      return calories >= targetCalories - 100;
    } else {
      return Math.abs(calories - targetCalories) <= 150;
    }
  }).length;

  const compliancePercentage = daysWithCalories.length > 0 ? Math.round((complianceDays / daysWithCalories.length) * 100) : 0;

  // SVGs Charting Utilities
  const chartHeight = 130;
  const chartWidth = 320;
  const paddingX = 35;
  const paddingY = 20;

  // Prepare points for Weight Trend Line
  const maxWeightVal = weights.length > 0 ? Math.max(...weights) + 1 : config.weight + 1;
  const minWeightVal = weights.length > 0 ? Math.min(...weights) - 1 : config.weight - 1;
  const weightRange = maxWeightVal - minWeightVal || 1;

  const weightPoints = weightLogs.map((log, index) => {
    const weightVal = log.weight as number;
    const x = paddingX + (index / (weightLogs.length - 1 || 1)) * (chartWidth - paddingX * 2);
    const y = paddingY + (1 - (weightVal - minWeightVal) / weightRange) * (chartHeight - paddingY * 2);
    return { x, y, date: log.date, weight: weightVal };
  });

  const weightPolylinePath = weightPoints.map(p => `${p.x},${p.y}`).join(' ');

  // Prepare data for Calories bar chart
  const dayTotalsCal = caloriesByDay.map((day) => day.calories);
  const maxDayCal = Math.max(...dayTotalsCal, targetCalories, 2000);

  return (
    <div className="space-y-6">
      {/* Modern weight tracker widget */}
      <div className="bg-slate-950 p-4 rounded-none border border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 w-10 h-10 bg-slate-900 rounded-none border border-slate-800 text-lime-400 flex items-center justify-center">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-200">PESO DE HOY</h4>
            <p className="text-[10px] text-slate-400">Registrar tu peso diario para analizar tu progreso</p>
          </div>
        </div>

        {isUpdatingWeight ? (
          <form onSubmit={handleSaveWeight} className="flex gap-2 items-center">
            <input
              type="number"
              step="0.1"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              className="w-18 h-8 text-center bg-slate-950 border border-lime-400 rounded-none text-slate-100 text-sm font-bold font-mono focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-lime-400 hover:bg-lime-300 text-slate-950 rounded-none text-xs font-black uppercase tracking-wider transition cursor-pointer"
            >
              Ok
            </button>
          </form>
        ) : (
          <button
            onClick={() => setIsUpdatingWeight(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-none text-slate-200 text-xs font-mono font-bold uppercase transition"
          >
            {todayWeight ? `${todayWeight} kg` : '-- kg'}
            <span className="text-lime-400 hover:underline ml-1 text-[10px] font-mono tracking-widest">EDITAR</span>
          </button>
        )}
      </div>

      {/* Visual Navigation Tabs */}
      <div className="bg-slate-950 p-1 rounded-none flex border border-slate-800">
        <button
          onClick={() => setActiveTab('weekly')}
          className={`flex-1 py-2.5 text-center text-xs font-mono font-bold uppercase tracking-widest transition cursor-pointer ${
            activeTab === 'weekly'
              ? 'bg-lime-400 text-slate-950 shadow-none font-black'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Últimos 7 días
        </button>
        <button
          onClick={() => setActiveTab('monthly')}
          className={`flex-1 py-2.5 text-center text-xs font-mono font-bold uppercase tracking-widest transition cursor-pointer ${
            activeTab === 'monthly'
              ? 'bg-lime-400 text-slate-950 shadow-none font-black'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Últimos 30 días
        </button>
      </div>

      {/* KPI statistics cards block */}
      <div className="grid grid-cols-2 gap-4">
        {/* Card 1: Consumo Calórico Promedio */}
        <div className="bg-slate-900 p-4 border border-slate-800 rounded-none relative overflow-hidden">
          <div className="flex items-center gap-2 text-slate-400 text-[10px] font-mono uppercase mb-1">
            <Flame className="w-4 h-4 text-lime-400" /> Kcal Promedio
          </div>
          <div className="text-xl font-black text-slate-100 flex items-baseline gap-1">
            {avgCalories}
            <span className="text-xs font-normal text-slate-500 font-mono">kcal/día</span>
          </div>
          <p className="text-[10px] text-slate-550 font-mono uppercase mt-1">
            {daysWithCalories.length === 0
              ? 'Sin días registrados todavía'
              : avgCalories > targetCalories 
              ? `+${avgCalories - targetCalories} kcal que tu meta` 
              : `-${targetCalories - avgCalories} kcal de tu meta`}
          </p>
        </div>

        {/* Card 2: Proteínas Promedio */}
        <div className="bg-slate-900 p-4 border border-slate-800 rounded-none relative overflow-hidden">
          <div className="flex items-center gap-2 text-slate-400 text-[10px] font-mono uppercase mb-1">
            <Zap className="w-4 h-4 text-lime-400" /> Prot Promedio
          </div>
          <div className="text-xl font-black text-slate-100 flex items-baseline gap-1">
            {avgProtein}
            <span className="text-xs font-normal text-slate-500 font-mono">g/día</span>
          </div>
          <p className="text-[10px] text-lime-400 font-mono uppercase mt-1">
            CUMPLIMIENTO: {proteinCompliance}% de meta
          </p>
        </div>

        {/* Card 3: Cumplimiento de Límites */}
        <div className="bg-slate-900 p-4 border border-slate-800 rounded-none relative overflow-hidden">
          <div className="flex items-center gap-2 text-slate-400 text-[10px] font-mono uppercase mb-1">
            <Trophy className="w-4 h-4 text-lime-400" /> Adherencia
          </div>
          <div className="text-xl font-black text-slate-100 flex items-baseline gap-1">
            {compliancePercentage}%
            <span className="text-xs font-normal text-slate-500 font-mono"> de días</span>
          </div>
          <p className="text-[10px] text-slate-550 font-mono uppercase mt-1">
            {complianceDays} de {daysWithCalories.length} días registrados en rango
          </p>
        </div>

        {/* Card 4: Peso medio y Variación */}
        <div className="bg-slate-900 p-4 border border-slate-800 rounded-none relative overflow-hidden">
          <div className="flex items-center gap-2 text-slate-400 text-[10px] font-mono uppercase mb-1">
            <Scale className="w-4 h-4 text-lime-400" /> Tendencia Peso
          </div>
          <div className="text-xl font-black text-slate-100 flex items-baseline gap-1">
            {avgWeight}
            <span className="text-xs font-normal text-slate-500 font-mono">kg</span>
          </div>
          <p className={`text-[10px] font-mono uppercase mt-1 ${weightChange < 0 ? 'text-lime-400' : weightChange > 0 ? 'text-rose-400' : 'text-slate-500'}`}>
            VARIACIÓN: {weightChange > 0 ? `+${weightChange}` : weightChange} kg total
          </p>
        </div>
      </div>

      {/* Main Calories Bar Chart */}
      <div className="bg-slate-950 border border-slate-800 rounded-none p-5 space-y-4">
        <div className="flex justify-between items-center text-xs">
          <div>
            <h4 className="font-bold text-slate-100 text-xs sm:text-xs font-mono uppercase tracking-wider">Ingesta de Calorías por Día</h4>
            <span className="text-[10px] text-slate-500 font-mono block mt-1 uppercase">Línea discontinua indica tu objetivo ({targetCalories} kcal)</span>
          </div>
          <span className="text-[9px] bg-slate-900 border border-slate-800 font-mono text-lime-400 px-2 py-1 rounded-none uppercase tracking-widest">Historial</span>
        </div>

        {daysWithCalories.length === 0 ? (
          <div className="h-32 flex items-center justify-center text-slate-500 text-xs font-mono uppercase">
            Sin datos calóricos suficientes para dibujar gráfica.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <div className="min-w-[300px]">
              <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto">
                {/* Horizontal reference grids */}
                <line x1={paddingX} y1={paddingY} x2={chartWidth - paddingX} y2={paddingY} className="stroke-slate-800/50" strokeWidth={1} strokeDasharray="3 3" />
                <line x1={paddingX} y1={chartHeight / 2} x2={chartWidth - paddingX} y2={chartHeight / 2} className="stroke-slate-800/40" strokeWidth={1} strokeDasharray="3 3" />
                <line x1={paddingX} y1={chartHeight - paddingY} x2={chartWidth - paddingX} y2={chartHeight - paddingY} className="stroke-slate-800/70" strokeWidth={1} />

                {/* Target Calories horizontal reference line */}
                {(() => {
                  const targetY = chartHeight - paddingY - (targetCalories / maxDayCal) * (chartHeight - paddingY * 2);
                  return (
                    <g>
                      <line
                        x1={paddingX}
                        y1={targetY}
                        x2={chartWidth - paddingX}
                        y2={targetY}
                        className="stroke-lime-400"
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                      />
                      <text x={chartWidth - paddingX + 2} y={targetY + 3} className="fill-lime-400 text-[8px] font-mono font-bold uppercase">
                        Meta
                      </text>
                    </g>
                  );
                })()}

                {/* Bars for daily calories */}
                {caloriesByDay.map(({ log, calories: dayCal }, index) => {
                  const barWidth = activeTab === 'weekly' ? 16 : 6;
                  const x = paddingX + (index / (activeLogs.length - 1 || 1)) * (chartWidth - paddingX * 2.4) - barWidth / 2 + 5;
                  
                  // Calculate dynamic Y
                  const barHeight = (dayCal / maxDayCal) * (chartHeight - paddingY * 2);
                  const y = chartHeight - paddingY - barHeight;

                  // Label color depending if they complied
                  const isDayComplied = config.goal === 'deficit' ? dayCal <= targetCalories : dayCal >= targetCalories;

                  return (
                    <g key={log.date} className="group">
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={Math.max(barHeight, 2)}
                        rx={0}
                        className={`${dayCal === 0 ? 'fill-slate-800' : isDayComplied ? 'fill-lime-400 hover:fill-lime-300' : 'fill-rose-500 hover:fill-rose-400'} transition cursor-pointer`}
                      />
                      
                      {/* Floating tooltip simulation */}
                      <text
                        x={x + barWidth / 2}
                        y={Math.max(y - 3, 10)}
                        textAnchor="middle"
                        className="fill-slate-300 text-[7px] font-mono opacity-0 group-hover:opacity-100 font-bold transition duration-150"
                      >
                        {dayCal}
                      </text>

                      {/* Day of the week bottom labels */}
                      {((activeTab === 'weekly') || (activeTab === 'monthly' && index % 5 === 0)) && (
                        <text
                          x={x + barWidth / 2}
                          y={chartHeight - 6}
                          textAnchor="middle"
                          className="fill-slate-500 text-[7px] font-mono font-bold uppercase"
                        >
                          {(() => {
                            const d = fromDateKey(log.date);
                            if (activeTab === 'weekly') {
                              const daysNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
                              return daysNames[d.getDay()];
                            } else {
                              return `${d.getDate()}/${d.getMonth() + 1}`;
                            }
                          })()}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Weight progression trendline */}
      <div className="bg-slate-950 border border-slate-800 rounded-none p-5 space-y-4">
        <div className="flex justify-between items-center text-xs">
          <div>
            <h4 className="font-bold text-slate-100 text-xs sm:text-xs font-mono uppercase tracking-wider">Evolución de Peso</h4>
            <p className="text-[10px] text-slate-500 font-mono block mt-1 uppercase">Variación real en Kg durante este periodo</p>
          </div>
          <span className="text-[9px] bg-slate-900 border border-slate-800 font-mono text-lime-400 px-2 py-1 rounded-none uppercase tracking-widest">Peso</span>
        </div>

        {weights.length < 2 ? (
          <div className="h-32 flex items-center justify-center text-slate-500 text-xs font-mono uppercase">
            Introduce tu peso hoy y días futuros para pintar el gráfico de tendencia.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <div className="min-w-[300px]">
              <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto">
                <line x1={paddingX} y1={paddingY} x2={chartWidth - paddingX} y2={paddingY} className="stroke-slate-800/40" strokeWidth={1} strokeDasharray="2 2" />
                <line x1={paddingX} y1={chartHeight - paddingY} x2={chartWidth - paddingX} y2={chartHeight - paddingY} className="stroke-slate-800/60" strokeWidth={1} />

                {/* Connecting lines */}
                <path
                  d={`M ${weightPolylinePath}`}
                  fill="none"
                  className="stroke-lime-400"
                  strokeWidth={2}
                  strokeLinecap="square"
                />

                {/* Points */}
                {weightPoints.map((point, index) => (
                  <g key={point.date} className="group">
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={3.5}
                      className="fill-slate-950 stroke-lime-400 hover:fill-lime-450 cursor-pointer transition"
                      strokeWidth={1.5}
                    />
                    
                    {/* Weight badge values */}
                    <text
                      x={point.x}
                      y={point.y - 6}
                      textAnchor="middle"
                      className="fill-lime-400 text-[7px] font-bold font-mono opacity-0 group-hover:opacity-100 transition"
                    >
                      {point.weight}
                    </text>

                    {/* Date label */}
                    {((activeTab === 'weekly') || (activeTab === 'monthly' && index % 6 === 0)) && (
                      <text
                        x={point.x}
                        y={chartHeight - 6}
                        textAnchor="middle"
                        className="fill-slate-500 text-[6.5px] font-mono font-bold"
                      >
                        {(() => {
                          const dateParts = point.date.split('-');
                          return `${dateParts[2]}/${dateParts[1]}`;
                        })()}
                      </text>
                    )}
                  </g>
                ))}
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Activity & Workout consistency bento card */}
      <div className="bg-slate-950 border border-slate-800 rounded-none p-5 space-y-4">
        <div className="flex justify-between items-center text-xs">
          <div>
            <h4 className="font-bold text-slate-100 text-xs font-mono uppercase tracking-wider">Actividad y Consistencia</h4>
            <span className="text-[10px] text-slate-500 font-mono block mt-1 uppercase">Métricas de hábitos para el periodo seleccionado</span>
          </div>
          <span className="text-[9px] bg-slate-900 border border-slate-800 font-mono text-lime-400 px-2 py-1 rounded-none uppercase tracking-widest">ACTIVIDAD</span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-900/60 p-3.5 border border-slate-800/80">
            <span className="text-[9px] text-slate-400 font-mono uppercase tracking-widest block mb-1">PROMEDIO DE PASOS:</span>
            <div className="text-lg font-black font-mono text-slate-105 flex items-baseline gap-1 my-1">
              {avgSteps.toLocaleString('es-ES')}
              <span className="text-[9px] font-normal text-slate-500 font-mono">pasos/día</span>
            </div>
            {config.stepsGoal && (
              <span className="text-[9px] text-lime-400 font-mono uppercase tracking-widest block font-bold">
                {Math.round((avgSteps / config.stepsGoal) * 100)}% de tu meta
              </span>
            )}
          </div>

          <div className="bg-slate-900/60 p-3.5 border border-slate-800/80">
            <span className="text-[9px] text-slate-400 font-mono uppercase tracking-widest block mb-1">ENTRENAMIENTOS REALIZADOS:</span>
            <div className="text-lg font-black font-mono text-slate-105 flex items-baseline gap-1 my-1">
              {totalWorkouts}
              <span className="text-[9px] font-normal text-slate-500 font-mono">últimos {periodLabel}</span>
            </div>
            <span className="text-[9px] text-slate-500 font-mono uppercase tracking-widest block">
              Sesiones guardadas
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
