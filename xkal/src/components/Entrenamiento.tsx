import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  Dumbbell, 
  Play, 
  Clock, 
  ChevronRight, 
  ChevronDown, 
  ChevronUp, 
  Check, 
  AlertCircle, 
  Search, 
  Info, 
  CornerDownRight, 
  BookOpen,
  ClipboardList,
  Footprints
} from 'lucide-react';
import { Exercise, Routine, RoutineExercise, LoggedWorkout, LoggedExercise, LoggedSet, UserConfig } from '../types';

interface EntrenamientoProps {
  exercises: Exercise[];
  routines: Routine[];
  todayWorkouts: LoggedWorkout[];
  onCreateExercise: (name: string, category: string, notes?: string) => void;
  onUpdateExercise: (exercise: Exercise) => void;
  onDeleteExercise: (id: string) => void;
  onCreateRoutine: (name: string, description: string, exercises: RoutineExercise[]) => void;
  onUpdateRoutine: (routine: Routine) => void;
  onDeleteRoutine: (id: string) => void;
  onLogWorkout: (name: string, duration: number, exercises: LoggedExercise[]) => void;
  onDeleteLogWorkout: (id: string) => void;
  config: UserConfig;
  todaySteps?: number;
  onUpdateSteps: (steps: number) => void;
  onShowToast?: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export default function Entrenamiento({
  exercises = [],
  routines = [],
  todayWorkouts = [],
  onCreateExercise,
  onUpdateExercise,
  onDeleteExercise,
  onCreateRoutine,
  onUpdateRoutine,
  onDeleteRoutine,
  onLogWorkout,
  onDeleteLogWorkout,
  config,
  todaySteps,
  onUpdateSteps,
  onShowToast
}: EntrenamientoProps) {
  // Navigation inside Entrenamiento Tab
  const [subTab, setSubTab] = useState<'hoy' | 'rutinas' | 'ejercicios'>('hoy');

  // Steps tracking state
  const [stepsInput, setStepsInput] = useState((todaySteps ?? 0).toString());
  const [isUpdatingSteps, setIsUpdatingSteps] = useState(false);

  React.useEffect(() => {
    setStepsInput((todaySteps ?? 0).toString());
  }, [todaySteps]);

  // Exercise database states
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [exerciseName, setExerciseName] = useState('');
  const [exerciseCategory, setExerciseCategory] = useState('Pecho');
  const [exerciseNotes, setExerciseNotes] = useState('');
  const [exerciseSearch, setExerciseSearch] = useState('');

  // Routine creator states
  const [showAddRoutine, setShowAddRoutine] = useState(false);
  const [routineName, setRoutineName] = useState('');
  const [routineDescription, setRoutineDescription] = useState('');
  const [routineExercises, setRoutineExercises] = useState<Omit<RoutineExercise, 'id'>[]>([]);
  // Temp exercise for routine composer
  const [composerSelectedEx, setComposerSelectedEx] = useState('');
  const [composerSets, setComposerSets] = useState('3');
  const [composerReps, setComposerReps] = useState('10');
  const [composerWeight, setComposerWeight] = useState('0');
  const [composerRestTime, setComposerRestTime] = useState('60');

  // Active workout logging flow states
  const [activeSession, setActiveSession] = useState<{
    name: string;
    duration: string;
    exercises: {
      exerciseId: string;
      name: string;
      restTime?: number;
      sets: { 
        reps: string; 
        weight: string;
        actualRest?: number;
        targetRest?: number;
      }[];
    }[];
  } | null>(null);

  // Rest Timer State
  const [restTimer, setRestTimer] = useState<{ exIdx: number; setIdx: number } | null>(null);
  const [restTimerSeconds, setRestTimerSeconds] = useState(0);

  // Interval timer effect specifically for rest timer
  React.useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (restTimer) {
      interval = setInterval(() => {
        setRestTimerSeconds(prev => prev + 1);
      }, 1000);
    } else {
      setRestTimerSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [restTimer]);

  // Stopwatch state
  const [timerActive, setTimerActive] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);

  // Interval timer effect
  React.useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (timerActive) {
      interval = setInterval(() => {
        setTimerSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (interval) clearInterval(interval);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerActive]);

  // Format seconds to HH:MM:SS or MM:SS
  const formatTime = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return [
      hrs > 0 ? String(hrs).padStart(2, '0') : null,
      String(mins).padStart(2, '0'),
      String(secs).padStart(2, '0')
    ].filter(Boolean).join(':');
  };

  const [expandedLoggedId, setExpandedLoggedId] = useState<string | null>(null);

  // Filter exercises
  const filteredExercises = exercises.filter(ex => 
    ex.name.toLowerCase().includes(exerciseSearch.toLowerCase()) ||
    ex.category.toLowerCase().includes(exerciseSearch.toLowerCase())
  );

  // Exercise category list
  const categories = ['Pecho', 'Espalda', 'Piernas', 'Hombros', 'Brazos', 'Core', 'Cardio', 'Otros'];

  // Handle Create Exercise Submission
  const handleCreateExerciseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exerciseName.trim()) return;
    onCreateExercise(exerciseName.trim(), exerciseCategory, exerciseNotes.trim() || undefined);
    setExerciseName('');
    setExerciseNotes('');
    setShowAddExercise(false);
  };

  // Add exercise to currently composing routine
  const handleAddExerciseToRoutineComposer = () => {
    if (!composerSelectedEx) return;
    const exObj = exercises.find(ex => ex.id === composerSelectedEx);
    if (!exObj) return;

    setRoutineExercises([
      ...routineExercises,
      {
        exerciseId: exObj.id,
        name: exObj.name,
        sets: parseInt(composerSets) || 3,
        reps: composerReps || '10',
        weight: parseFloat(composerWeight) || 0,
        restTime: parseInt(composerRestTime) || 60
      }
    ]);

    // reset builder inputs
    setComposerSets('3');
    setComposerReps('10');
    setComposerWeight('0');
    setComposerRestTime('60');
  };

  // Handle Create Routine Submission
  const handleCreateRoutineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!routineName.trim() || routineExercises.length === 0) return;

    const formattedExercises: RoutineExercise[] = routineExercises.map((re, index) => ({
      ...re,
      id: `re-${Date.now()}-${index}`
    }));

    onCreateRoutine(routineName.trim(), routineDescription.trim(), formattedExercises);
    setRoutineName('');
    setRoutineDescription('');
    setRoutineExercises([]);
    setShowAddRoutine(false);
  };

  // Start Session (prefilled from Routine or blank)
  const startNewSession = (routine?: Routine) => {
    setTimerActive(false);
    setTimerSeconds(0);
    setRestTimer(null);
    setRestTimerSeconds(0);
    if (routine) {
      setActiveSession({
        name: routine.name,
        duration: '60',
        exercises: routine.exercises.map(re => ({
          exerciseId: re.exerciseId,
          name: re.name,
          restTime: re.restTime || 60,
          sets: Array.from({ length: re.sets }).map(() => ({
            reps: re.reps || '10',
            weight: (re.weight || 0).toString()
          }))
        }))
      });
    } else {
      setActiveSession({
        name: 'Entrenamiento Libre',
        duration: '45',
        exercises: []
      });
    }
  };

  // Add Exercise to active target session
  const [sessionSelectedEx, setSessionSelectedEx] = useState('');
  const handleAddExerciseToActiveSession = () => {
    if (!activeSession || !sessionSelectedEx) return;
    const exObj = exercises.find(ex => ex.id === sessionSelectedEx);
    if (!exObj) return;

    // Check if food already added
    if (activeSession.exercises.some(e => e.exerciseId === exObj.id)) return;

    setActiveSession({
      ...activeSession,
      exercises: [
        ...activeSession.exercises,
        {
          exerciseId: exObj.id,
          name: exObj.name,
          restTime: 60,
          sets: [{ reps: '10', weight: '0' }]
        }
      ]
    });
    setSessionSelectedEx('');
  };

  // Set updates inside active session
  const updateSessionSet = (exIdx: number, setIdx: number, field: 'reps' | 'weight', val: string) => {
    if (!activeSession) return;
    const updatedExercises = [...activeSession.exercises];
    const updatedSets = [...updatedExercises[exIdx].sets];
    updatedSets[setIdx] = {
      ...updatedSets[setIdx],
      [field]: val
    };
    updatedExercises[exIdx] = {
      ...updatedExercises[exIdx],
      sets: updatedSets
    };
    setActiveSession({
      ...activeSession,
      exercises: updatedExercises
    });
  };

  const addSetToActiveSessionExercise = (exIdx: number) => {
    if (!activeSession) return;
    const updatedExercises = [...activeSession.exercises];
    const lastSet = updatedExercises[exIdx].sets[updatedExercises[exIdx].sets.length - 1] || { reps: '10', weight: '0' };
    updatedExercises[exIdx] = {
      ...updatedExercises[exIdx],
      sets: [...updatedExercises[exIdx].sets, { ...lastSet }]
    };
    setActiveSession({
      ...activeSession,
      exercises: updatedExercises
    });
  };

  const removeSetFromActiveSessionExercise = (exIdx: number, setIdx: number) => {
    if (!activeSession) return;
    const updatedExercises = [...activeSession.exercises];
    if (updatedExercises[exIdx].sets.length <= 1) return; // keep at least one
    updatedExercises[exIdx] = {
      ...updatedExercises[exIdx],
      sets: updatedExercises[exIdx].sets.filter((_, idx) => idx !== setIdx)
    };
    setActiveSession({
      ...activeSession,
      exercises: updatedExercises
    });
  };

  const removeExerciseFromActiveSession = (exIdx: number) => {
    if (!activeSession) return;
    setActiveSession({
      ...activeSession,
      exercises: activeSession.exercises.filter((_, idx) => idx !== exIdx)
    });
  };

  // Stopwatch/timer stop for a specific set in active exercise session
  const handleStopRestTimer = (exIdx: number, setIdx: number) => {
    if (!activeSession) return;
    const finalSeconds = restTimerSeconds;

    const updatedExercises = [...activeSession.exercises];
    const targetRestVal = updatedExercises[exIdx].restTime || 60;

    const updatedSets = [...updatedExercises[exIdx].sets];
    updatedSets[setIdx] = {
      ...updatedSets[setIdx],
      actualRest: finalSeconds,
      targetRest: targetRestVal
    };

    updatedExercises[exIdx] = {
      ...updatedExercises[exIdx],
      sets: updatedSets
    };

    setActiveSession({
      ...activeSession,
      exercises: updatedExercises
    });

    setRestTimer(null);
    setRestTimerSeconds(0);
  };

  const saveActiveSession = () => {
    if (!activeSession) return;
    if (activeSession.exercises.length === 0) {
      if (onShowToast) {
        onShowToast('Debes añadir al menos un ejercicio a la sesión.', 'error');
      } else {
        alert('Debes añadir al menos un ejercicio a la sesión.');
      }
      return;
    }

    const compiledExercises: LoggedExercise[] = activeSession.exercises.map((ex, idx) => ({
      id: `le-${Date.now()}-${idx}`,
      exerciseId: ex.exerciseId,
      name: ex.name,
      sets: ex.sets.map(s => ({
        reps: parseInt(s.reps) || 0,
        weight: parseFloat(s.weight) || 0,
        actualRest: s.actualRest,
        targetRest: s.targetRest
      }))
    }));

    onLogWorkout(
      activeSession.name,
      parseInt(activeSession.duration) || 45,
      compiledExercises
    );

    setTimerActive(false);
    setTimerSeconds(0);
    setRestTimer(null);
    setRestTimerSeconds(0);
    setActiveSession(null);
    setSubTab('hoy');
  };

  return (
    <div className="space-y-5">
      {/* Tab bar header */}
      <div className="grid grid-cols-3 p-1 bg-slate-900 border border-slate-800 rounded-none shadow-inner">
        <button
          onClick={() => { setSubTab('hoy'); }}
          className={`py-2 text-center text-[10px] font-mono font-bold uppercase tracking-wider transition cursor-pointer ${
            subTab === 'hoy' && !activeSession ? 'bg-lime-400 text-slate-950' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Sesiones ({todayWorkouts.length})
        </button>
        <button
          onClick={() => { setSubTab('rutinas'); }}
          className={`py-2 text-center text-[10px] font-mono font-bold uppercase tracking-wider transition cursor-pointer ${
            subTab === 'rutinas' && !activeSession ? 'bg-lime-400 text-slate-950' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Mis Rutinas ({routines.length})
        </button>
        <button
          onClick={() => { setSubTab('ejercicios'); }}
          className={`py-2 text-center text-[10px] font-mono font-bold uppercase tracking-wider transition cursor-pointer ${
            subTab === 'ejercicios' && !activeSession ? 'bg-lime-400 text-slate-950' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Ejercicios ({exercises.length})
        </button>
      </div>

      {/* ACTIVE WORKOUT LOGGING FLOW MODAL-LIKE DRAWER */}
      {activeSession ? (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-900 border border-lime-400/40 p-5 space-y-5 shadow-2xl relative"
        >
          <div className="absolute top-4 right-4 bg-lime-400/10 text-lime-400 border border-lime-400/20 text-[9px] font-mono uppercase tracking-widest px-2.5 py-0.5 rounded-none">
            En Proceso
          </div>

          <div className="space-y-1">
            <h3 className="font-mono text-[9px] text-lime-400 uppercase tracking-widest font-bold">REGISTRAR ENTRENAMIENTO</h3>
            <input 
              type="text"
              value={activeSession.name}
              onChange={(e) => setActiveSession({ ...activeSession, name: e.target.value })}
              className="bg-transparent border-b border-slate-800 text-slate-100 font-extrabold text-lg tracking-tight uppercase w-full focus:outline-none focus:border-lime-400 pb-1"
              placeholder="Nombre del entreno"
            />
          </div>

          {/* Detail Stopwatch Timer */}
          <div className="bg-slate-950 border border-slate-850 p-3.5 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-lime-400" />
                <span className="text-[10px] text-slate-300 font-mono font-bold uppercase tracking-wider">Cronómetro de Sesión</span>
              </div>
              {timerActive ? (
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] text-lime-400 font-mono uppercase tracking-widest font-bold">Activo</span>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-lime-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-lime-500"></span>
                  </span>
                </div>
              ) : (
                <span className="text-[9px] text-slate-500 font-mono uppercase tracking-widest">En Pausa</span>
              )}
            </div>

            <div className="flex items-center justify-between gap-4">
              {/* Digital display */}
              <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 font-mono text-2xl font-black text-slate-100 tracking-wider flex-1 text-center shadow-inner">
                {formatTime(timerSeconds)}
              </div>

              {/* Controls */}
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setTimerActive(!timerActive)}
                  className={`px-3 py-2 text-[10px] font-mono font-bold uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-1 ${
                    timerActive 
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/40' 
                      : 'bg-lime-400 text-slate-950 hover:bg-lime-300'
                  }`}
                >
                  {timerActive ? 'Pausar' : 'Iniciar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerActive(false);
                    setTimerSeconds(0);
                  }}
                  className="px-2.5 py-2 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 border border-slate-850 bg-slate-900 hover:text-slate-205 transition"
                >
                  Reiniciar
                </button>
              </div>
            </div>

            {/* Sync duration auto option */}
            <div className="flex items-center justify-between text-[9px] font-mono text-slate-550 border-t border-slate-900 pt-2.5">
              <span>TR_MINS: {Math.round(timerSeconds / 60)} MIN</span>
              <button
                type="button"
                onClick={() => {
                  const calculatedMins = Math.max(1, Math.round(timerSeconds / 60));
                  setActiveSession(prev => prev ? { ...prev, duration: calculatedMins.toString() } : null);
                }}
                disabled={timerSeconds < 30}
                className="text-[9px] text-lime-400 hover:underline uppercase font-bold disabled:text-slate-700 disabled:no-underline"
              >
                Actualizar Duración del Entreno ({Math.max(1, Math.round(timerSeconds / 60))} min)
              </button>
            </div>
          </div>

          {/* Duration & Global Details */}
          <div className="flex items-center gap-4 bg-slate-950 border border-slate-850 p-3">
            <div className="flex items-center gap-2 flex-1">
              <Clock className="w-4 h-4 text-slate-400" />
              <span className="text-[10px] font-mono text-slate-400 uppercase">DURACIÓN (MIN):</span>
            </div>
            <input 
              type="number"
              value={activeSession.duration}
              onChange={(e) => setActiveSession({ ...activeSession, duration: e.target.value })}
              className="bg-slate-900 border border-slate-800 text-xs text-center font-bold font-mono text-lime-400 w-16 px-1 py-1 focus:outline-none focus:border-lime-400"
            />
          </div>

          {/* Exercises within active workout session */}
          <div className="space-y-4">
            <h4 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest border-b border-slate-850 pb-1">EJERCICIOS REALIZADOS</h4>
            
            {activeSession.exercises.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-slate-800 bg-slate-950/30">
                <Dumbbell className="w-8 h-8 text-slate-600 mx-auto mb-2 opacity-50" />
                <p className="text-[10px] font-mono uppercase text-slate-500">No hay ejercicios en la lista aún</p>
              </div>
            ) : (
              <div className="space-y-4">
                {activeSession.exercises.map((se, exIdx) => {
                  const targetRest = se.restTime || 60;
                  return (
                    <div key={se.exerciseId} className="bg-slate-950 border border-slate-850 p-3.5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-none bg-slate-900 border border-slate-800 flex items-center justify-center text-[10px] text-slate-400 font-mono font-bold">
                            {exIdx + 1}
                          </span>
                          <h5 className="font-bold text-slate-100 text-xs uppercase tracking-wider">{se.name}</h5>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => removeExerciseFromActiveSession(exIdx)}
                          className="text-[10px] font-mono uppercase text-rose-450 hover:underline cursor-pointer"
                        >
                          Quitar
                        </button>
                      </div>

                      {/* Live target rest adjust */}
                      <div className="flex items-center justify-between bg-slate-900/60 border border-slate-850/40 px-2.5 py-1.5 text-[9px] font-mono text-slate-400">
                        <span className="flex items-center gap-1">⏱️ Descanso Objetivo Per-Serie:</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const updatedExercises = [...activeSession.exercises];
                              const currentRest = updatedExercises[exIdx].restTime || 60;
                              updatedExercises[exIdx] = {
                                ...updatedExercises[exIdx],
                                restTime: Math.max(10, currentRest - 10)
                              };
                              setActiveSession({ ...activeSession, exercises: updatedExercises });
                            }}
                            className="px-1.5 py-0.5 bg-slate-950 border border-slate-800 hover:text-white cursor-pointer"
                          >
                            -10s
                          </button>
                          <strong className="text-orange-400 font-bold bg-slate-950 px-2 py-0.5 border border-slate-850">{targetRest}s</strong>
                          <button
                            type="button"
                            onClick={() => {
                              const updatedExercises = [...activeSession.exercises];
                              const currentRest = updatedExercises[exIdx].restTime || 60;
                              updatedExercises[exIdx] = {
                                ...updatedExercises[exIdx],
                                restTime: currentRest + 10
                              };
                              setActiveSession({ ...activeSession, exercises: updatedExercises });
                            }}
                            className="px-1.5 py-0.5 bg-slate-950 border border-slate-800 hover:text-white cursor-pointer"
                          >
                            +10s
                          </button>
                        </div>
                      </div>

                      {/* Table-like headers for reps & weights and rest stopwatch */}
                      <div className="grid grid-cols-12 gap-1 px-1 text-center text-[8px] text-slate-500 font-mono uppercase font-bold tracking-wider">
                        <div className="col-span-1">SET</div>
                        <div className="col-span-3">REPS</div>
                        <div className="col-span-3">PESO (KG)</div>
                        <div className="col-span-4">CRONÓMETRO / DESCANSO</div>
                        <div className="col-span-1">ELIM</div>
                      </div>

                      {/* Set inputs */}
                      <div className="space-y-1.5">
                        {se.sets.map((set, setIdx) => {
                          const isTimerActiveForThis = restTimer?.exIdx === exIdx && restTimer?.setIdx === setIdx;
                          return (
                            <div key={setIdx} className={`grid grid-cols-12 gap-1 items-center text-center p-1 border ${isTimerActiveForThis ? 'bg-orange-500/10 border-orange-500/30 shadow-sm' : 'border-transparent'}`}>
                              {/* Set Index */}
                              <div className="col-span-1 text-xs font-mono font-bold text-slate-400">
                                {setIdx + 1}
                              </div>

                              {/* Reps Input */}
                              <div className="col-span-3">
                                <input 
                                  type="number"
                                  value={set.reps}
                                  onChange={(e) => updateSessionSet(exIdx, setIdx, 'reps', e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-800 text-center text-xs font-mono py-1 text-slate-100 focus:outline-none focus:border-lime-400"
                                  min="0"
                                />
                              </div>

                              {/* Weight Input */}
                              <div className="col-span-3">
                                <input 
                                  type="number"
                                  step="0.5"
                                  value={set.weight}
                                  onChange={(e) => updateSessionSet(exIdx, setIdx, 'weight', e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-800 text-center text-xs font-mono py-1 text-lime-400 focus:outline-none focus:border-lime-400"
                                  min="0"
                                />
                              </div>

                              {/* Stopwatch / Rest status */}
                              <div className="col-span-4">
                                {isTimerActiveForThis ? (
                                  <div className="flex flex-col items-center justify-center py-0.5 px-1 bg-orange-500/25 border border-orange-500/40 text-orange-400">
                                    <div className="flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-ping" />
                                      <span className="text-[10px] font-mono font-black">{restTimerSeconds}s</span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleStopRestTimer(exIdx, setIdx)}
                                      className="text-[7.5px] text-amber-300 hover:text-white font-mono uppercase underline font-bold leading-none mt-0.5 cursor-pointer"
                                    >
                                      Terminar
                                    </button>
                                  </div>
                                ) : set.actualRest !== undefined ? (
                                  (() => {
                                    const actual = set.actualRest;
                                    const diff = actual - targetRest;
                                    const diffStr = diff > 0 ? `+${diff}s` : diff < 0 ? `${diff}s` : 'OK';
                                    const isGood = actual <= targetRest || diff <= 5;
                                    return (
                                      <div className="flex flex-col items-center justify-center py-0.5 leading-none">
                                        <span className="text-[10px] font-black font-mono text-slate-100">{actual}s</span>
                                        <span className={`text-[7px] font-mono font-semibold uppercase tracking-tight mt-0.5 ${isGood ? 'text-lime-400 bg-lime-400/5' : 'text-amber-500 bg-amber-500/5'} px-1 border border-transparent`}>
                                          {diffStr} {isGood ? '🟢 OK' : '⚠️'}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setRestTimer({ exIdx, setIdx });
                                            setRestTimerSeconds(0);
                                          }}
                                          className="text-[6.5px] text-slate-500 hover:text-slate-300 font-mono uppercase underline leading-none mt-1"
                                        >
                                          Reiniciar
                                        </button>
                                      </div>
                                    );
                                  })()
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRestTimer({ exIdx, setIdx });
                                      setRestTimerSeconds(0);
                                    }}
                                    className="w-full py-1 text-[8px] bg-slate-900 hover:bg-slate-800 border border-slate-800 font-mono font-bold text-slate-300 uppercase tracking-wide flex items-center justify-center gap-1 cursor-pointer"
                                  >
                                    <Play className="w-2 h-2 text-lime-400 fill-lime-400" /> Comenzar
                                  </button>
                                )}
                              </div>

                              {/* Delete set */}
                              <div className="col-span-1 flex items-center justify-center">
                                <button 
                                  type="button"
                                  onClick={() => removeSetFromActiveSessionExercise(exIdx, setIdx)}
                                  className="text-slate-500 hover:text-rose-450 p-1 cursor-pointer"
                                  disabled={se.sets.length <= 1}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Add set trigger button */}
                      <button
                        type="button"
                        onClick={() => addSetToActiveSessionExercise(exIdx)}
                        className="w-full py-1 text-center bg-slate-900 hover:bg-slate-850 text-slate-400 text-[9px] font-mono uppercase font-bold border border-slate-850 tracking-widest cursor-pointer"
                      >
                        + Añadir Set
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Selector to append another exercise to this session */}
            <div className="bg-slate-950 p-3.5 border border-slate-850 space-y-2">
              <label className="block text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest">Añadir Otro Ejercicio</label>
              <div className="flex gap-2">
                <select 
                  value={sessionSelectedEx}
                  onChange={(e) => setSessionSelectedEx(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-800 text-xs px-2.5 py-2 text-slate-200 focus:outline-none focus:border-lime-400"
                >
                  <option value="">-- Seleccionar ejercicio --</option>
                  {exercises.map(ex => (
                    <option key={ex.id} value={ex.id}>{ex.name} ({ex.category})</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddExerciseToActiveSession}
                  disabled={!sessionSelectedEx}
                  className="px-3 bg-lime-400 text-slate-950 text-xs font-mono font-bold uppercase hover:bg-lime-300 disabled:opacity-40"
                >
                  Añadir
                </button>
              </div>
            </div>
          </div>

          {/* Save / Cancel buttons */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={() => {
                setTimerActive(false);
                setTimerSeconds(0);
                setActiveSession(null);
              }}
              className="py-2.5 bg-slate-950 border border-slate-850 text-slate-400 text-[10px] font-mono font-bold uppercase tracking-widest hover:text-slate-200"
            >
              Cancelar Entreno
            </button>
            <button
              onClick={saveActiveSession}
              className="py-2.5 bg-lime-400 text-slate-950 text-[10px] font-mono font-black uppercase tracking-widest hover:bg-lime-300 shadow-[1px_1px_0px_0px_#1e293b]"
            >
              Guardar Entreno
            </button>
          </div>
        </motion.div>
      ) : null}

      {/* HOY SUB-TAB: logged workouts today */}
      {subTab === 'hoy' && !activeSession && (
        <div className="space-y-4">
          {/* Daily Steps Bento-Style Card */}
          <div className="bg-slate-950 p-4 rounded-none border border-slate-800 space-y-3 shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 w-10 h-10 bg-slate-900 rounded-none border border-slate-800 text-lime-400 flex items-center justify-center">
                  <Footprints className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-200">PASOS DIARIOS</h4>
                  <p className="text-[10px] text-slate-400 font-mono">Meta: {(config.stepsGoal || 10000).toLocaleString('es-ES')} pasos</p>
                </div>
              </div>

              {isUpdatingSteps ? (
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const s = parseInt(stepsInput);
                  if (!isNaN(s) && s >= 0) {
                    onUpdateSteps(s);
                    setIsUpdatingSteps(false);
                  }
                }} className="flex gap-2 items-center">
                  <input
                    type="number"
                    value={stepsInput}
                    onChange={(e) => setStepsInput(e.target.value)}
                    className="w-20 h-8 text-center bg-slate-950 border border-lime-400 rounded-none text-slate-100 text-sm font-bold font-mono focus:outline-none"
                    autoFocus
                    min="0"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-lime-400 hover:bg-lime-300 text-slate-950 rounded-none text-xs font-black uppercase tracking-wider transition cursor-pointer"
                  >
                    Atacar
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black font-mono text-lime-400">
                    {(todaySteps ?? 0).toLocaleString('es-ES')}
                  </span>
                  <button
                    onClick={() => setIsUpdatingSteps(true)}
                    className="px-2.5 py-1 bg-slate-900 hover:bg-slate-850 text-[10px] font-mono font-bold uppercase border border-slate-800 text-slate-400 tracking-wider transition"
                  >
                    EDITAR
                  </button>
                </div>
              )}
            </div>

            {/* Steps Progress bar and quick increments */}
            <div className="space-y-2">
              {/* Progress bar */}
              <div className="w-full bg-slate-900 h-2 rounded-none overflow-hidden border border-slate-950">
                <motion.div 
                  className="bg-lime-400 h-full rounded-none"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(((todaySteps ?? 0) / (config.stepsGoal || 10000)) * 100, 100)}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
              </div>
              
              {/* Quick Increments */}
              <div className="flex gap-1 justify-end">
                <button
                  onClick={() => onUpdateSteps((todaySteps ?? 0) + 1000)}
                  className="px-2 py-1 bg-slate-900/60 hover:bg-slate-850 border border-slate-800/80 rounded-none text-[8px] font-mono text-slate-450 font-bold uppercase tracking-wider transition cursor-pointer"
                >
                  +1K Pasos
                </button>
                <button
                  onClick={() => onUpdateSteps((todaySteps ?? 0) + 3000)}
                  className="px-2 py-1 bg-slate-900/60 hover:bg-slate-850 border border-slate-800/80 rounded-none text-[8px] font-mono text-slate-450 font-bold uppercase tracking-wider transition cursor-pointer"
                >
                  +3K Pasos
                </button>
                <button
                  onClick={() => onUpdateSteps((todaySteps ?? 0) + 5000)}
                  className="px-2 py-1 bg-slate-900/60 hover:bg-slate-850 border border-slate-800/80 rounded-none text-[8px] font-mono text-slate-450 font-bold uppercase tracking-wider transition cursor-pointer"
                >
                  +5K Pasos
                </button>
                <button
                  onClick={() => onUpdateSteps(0)}
                  className="px-2 py-1 bg-slate-900/60 hover:bg-slate-850 hover:text-rose-400 border border-slate-800 rounded-none text-[8px] font-mono text-slate-505 font-bold uppercase tracking-wider transition cursor-pointer"
                  title="Reset"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center bg-slate-950/20 py-1">
            <div>
              <h3 className="font-bold text-sm tracking-tight text-white uppercase">ENTRENAMIENTOS DE HOY</h3>
              <p className="text-[10px] font-mono text-slate-500 uppercase">SESIONES GUARDADAS EN EL DIARIO ACTUAL</p>
            </div>
            
            <button
              onClick={() => { startNewSession(); }}
              className="px-3 py-1.5 bg-lime-400 hover:bg-lime-300 text-slate-950 text-[10px] font-mono font-black uppercase tracking-wider flex items-center gap-1 shadow-[1px_1px_0px_x_#1e293b]"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3px]" /> Registrar
            </button>
          </div>

          {todayWorkouts.length === 0 ? (
            <div className="border border-slate-900 bg-slate-900/10 p-8 text-center space-y-3">
              <ClipboardList className="w-10 h-10 text-slate-600 mx-auto opacity-40 animate-pulse" />
              <div>
                <p className="text-xs uppercase font-bold text-slate-400">Sin entrenamientos cargados hoy</p>
                <p className="text-[10px] font-mono text-slate-500 uppercase mt-1">INICIA UNA DE TUS RUTINAS o REGISTRA MANUALMENTE</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {todayWorkouts.map(workout => {
                const isExpanded = expandedLoggedId === workout.id;
                const totalSets = workout.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
                const exerciseCount = workout.exercises.length;

                return (
                  <div key={workout.id} className="bg-slate-900 border border-slate-800 rounded-none overflow-hidden relative">
                    <button 
                      onClick={() => setExpandedLoggedId(isExpanded ? null : workout.id)}
                      className="w-full text-left p-4 hover:bg-slate-850 transition duration-150 relative pointer-events-auto flex items-center justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Dumbbell className="w-4 h-4 text-lime-400" />
                          <h4 className="font-bold text-slate-200 text-sm uppercase tracking-wider">{workout.name}</h4>
                        </div>
                        <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400 uppercase">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-500" /> {workout.duration || 45} MIN
                          </span>
                          <span>•</span>
                          <span>{exerciseCount} EJER ({totalSets} SETS)</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            if (confirm('¿Deseas eliminar este registro de entrenamiento?')) {
                              onDeleteLogWorkout(workout.id);
                            }
                          }}
                          className="text-slate-500 hover:text-rose-450 p-1 bg-slate-950 border border-slate-850 hover:border-slate-800 transition"
                          title="Eliminar entreno"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </div>
                    </button>

                    {/* Expanded details container */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-slate-850 bg-slate-950 px-4 py-3 divide-y divide-slate-900/60"
                        >
                          {workout.exercises.map((ex, idx) => (
                            <div key={idx} className="py-2.5 first:pt-1 last:pb-1">
                              <div className="flex items-baseline gap-2">
                                <CornerDownRight className="w-3 h-3 text-lime-400" />
                                <span className="text-xs font-bold uppercase text-slate-200">{ex.name}</span>
                              </div>
                              
                              {/* Display completed sets details */}
                              <div className="flex gap-2 flex-wrap pl-5 mt-1.5">
                                {ex.sets.map((set, setIdx) => {
                                  const showRest = set.actualRest !== undefined;
                                  return (
                                    <span key={setIdx} className="bg-slate-900 border border-slate-850 text-[10px] font-mono py-1 px-2.5 text-slate-400">
                                      S{setIdx+1}: <strong className="text-slate-100">{set.reps}</strong> reps {set.weight ? `x ${set.weight}kg` : ''}
                                      {showRest && (
                                        <span className="ml-1 px-1 py-0.5 bg-orange-400/10 text-orange-400 rounded-none text-[9px] font-semibold">
                                          ⏱️ {set.actualRest}s {set.targetRest ? `/${set.targetRest}s` : ''}
                                        </span>
                                      )}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* RUTINAS SUB-TAB: Composing and managing templates */}
      {subTab === 'rutinas' && !activeSession && (
        <div className="space-y-4">
          {/* Header */}
          <div className="flex justify-between items-center bg-slate-950/20 py-1">
            <div>
              <h3 className="font-bold text-sm tracking-tight text-white uppercase">MIS RUTINAS</h3>
              <p className="text-[10px] font-mono text-slate-500 uppercase font-bold">PLANTILLAS COMPUESTAS DE ENTRENAMIENTOS</p>
            </div>
            
            {!showAddRoutine && (
              <button
                onClick={() => { setShowAddRoutine(true); }}
                className="px-3 py-1.5 bg-lime-400 hover:bg-lime-300 text-slate-950 text-[10px] font-mono font-black uppercase tracking-wider flex items-center gap-1 shadow-[1px_1px_0px_0px_#1e293b]"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3px]" /> Nueva Rutina
              </button>
            )}
          </div>

          {/* CREATE COMPOSER FIELD */}
          {showAddRoutine && (
            <motion.form 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              onSubmit={handleCreateRoutineSubmit}
              className="bg-slate-900 border border-slate-800 p-4 space-y-4 shadow-lg"
            >
              <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                <h4 className="font-mono text-[10px] font-bold text-lime-400 uppercase tracking-widest">DISEÑAR NUEVA RUTINA</h4>
                <button 
                  type="button"
                  onClick={() => { setShowAddRoutine(false); setRoutineExercises([]); }}
                  className="text-[9px] font-mono text-slate-400 uppercase hover:text-slate-200"
                >
                  Cancelar
                </button>
              </div>

              {/* Routine metadata inputs */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Nombre de la Rutina</label>
                  <input
                    type="text"
                    required
                    value={routineName}
                    onChange={(e) => setRoutineName(e.target.value)}
                    placeholder="ej. Fullbody A, Pecho y Tríceps, Cardio HIIT..."
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-none text-xs text-slate-100 focus:outline-none focus:border-lime-400"
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Descripción corta (opcional)</label>
                  <input
                    type="text"
                    value={routineDescription}
                    onChange={(e) => setRoutineDescription(e.target.value)}
                    placeholder="ej. Rutina pesada de fuerza e hipertrofia..."
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-none text-xs text-slate-100 focus:outline-none focus:border-lime-400"
                  />
                </div>
              </div>

              {/* Exercises added to routine composing list */}
              <div className="space-y-2 border border-slate-950 bg-slate-950/40 p-3">
                <span className="block text-[8px] text-slate-400 font-mono font-bold uppercase tracking-widest mb-1.5">EJERCICIOS COMPUESTOS INCLUIDOS</span>
                
                {routineExercises.length === 0 ? (
                  <p className="text-[10px] font-mono text-slate-500 uppercase py-2 text-center bg-slate-950 border border-slate-850">Añade ejercicios abajo para empezar</p>
                ) : (
                  <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                    {routineExercises.map((re, index) => (
                      <div key={index} className="flex items-center justify-between bg-slate-900 border border-slate-850 px-2 py-1.5 text-xs">
                        <div className="flex gap-1.5 items-center">
                          <span className="text-[10px] font-mono text-slate-400 font-bold bg-slate-950 px-1 border border-slate-850">{index + 1}</span>
                          <span className="font-semibold text-slate-200">{re.name}</span>
                          <span className="text-[9px] font-mono text-lime-400 bg-lime-400/10 px-1">{re.sets}x{re.reps} {re.weight ? `(${re.weight}kg)` : ''}</span>
                          <span className="text-[9px] font-mono text-orange-400 bg-orange-400/10 px-1">⏱️ {re.restTime || 60}s</span>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => setRoutineExercises(routineExercises.filter((_, i) => i !== index))}
                          className="text-rose-450 hover:text-rose-450 text-[10px] font-mono uppercase bg-transparent p-0.5"
                        >
                          Eliminar
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Adding drawer row to Composer list */}
                <div className="bg-slate-900 border border-slate-850 p-2.5 space-y-2.5 mt-2">
                  <select
                    value={composerSelectedEx}
                    onChange={(e) => setComposerSelectedEx(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-lime-400"
                  >
                    <option value="">-- Seleccionar Ejercicio --</option>
                    {exercises.map(ex => (
                      <option key={ex.id} value={ex.id}>{ex.name} ({ex.category})</option>
                    ))}
                  </select>

                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[8px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">Series</label>
                      <input 
                        type="number"
                        value={composerSets}
                        onChange={(e) => setComposerSets(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-center text-xs font-mono py-1 text-slate-350"
                        min="1"
                      />
                    </div>
                    <div>
                      <label className="block text-[8px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">Reps/Obj</label>
                      <input 
                        type="text"
                        value={composerReps}
                        onChange={(e) => setComposerReps(e.target.value)}
                        placeholder="ej. 10"
                        className="w-full bg-slate-950 border border-slate-800 text-center text-xs font-mono py-1 text-slate-350"
                      />
                    </div>
                    <div>
                      <label className="block text-[8px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">Peso Obj</label>
                      <input 
                        type="number"
                        value={composerWeight}
                        onChange={(e) => setComposerWeight(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-center text-xs font-mono py-1 text-lime-400"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="block text-[8px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">Descanso (s)</label>
                      <input 
                        type="number"
                        value={composerRestTime}
                        onChange={(e) => setComposerRestTime(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-center text-xs font-mono py-1 text-orange-400 focus:outline-none focus:border-orange-500"
                        min="0"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddExerciseToRoutineComposer}
                    disabled={!composerSelectedEx}
                    className="w-full py-1 bg-slate-950 hover:bg-slate-850 hover:text-slate-100 text-slate-400 border border-slate-800 text-[9px] font-mono font-bold uppercase tracking-widest disabled:opacity-30"
                  >
                    + Añadir Ejercicio a la Lista
                  </button>
                </div>
              </div>

              {/* Submit / Cancel composer */}
              <button
                type="submit"
                disabled={!routineName.trim() || routineExercises.length === 0}
                className="w-full py-2 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-mono font-black uppercase tracking-wider transition disabled:opacity-40 cursor-pointer"
              >
                Guardar Rutina Compuesta
              </button>
            </motion.form>
          )}

          {/* LIST OF SAVED ROUTINES */}
          {routines.length === 0 ? (
            <div className="border border-slate-900 bg-slate-900/10 p-8 text-center uppercase font-mono text-slate-500 text-[10px] space-y-1">
              <ClipboardList className="w-8 h-8 mx-auto opacity-30 mb-2" />
              <span>No tienes ninguna rutina creada</span>
            </div>
          ) : (
            <div className="space-y-4">
              {routines.map(routine => (
                <div key={routine.id} className="bg-slate-900 border border-slate-800 p-4 space-y-3 rounded-none relative">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1 flex-1">
                      <h4 className="font-black text-slate-200 text-sm uppercase tracking-wider">{routine.name}</h4>
                      {routine.description && <p className="text-xs text-slate-450 italic">{routine.description}</p>}
                    </div>

                    <button
                      onClick={() => { if (confirm(`¿Eliminar la rutina "${routine.name}"?`)) onDeleteRoutine(routine.id); }}
                      className="text-slate-500 hover:text-rose-450 p-1 bg-slate-950 border border-slate-850 transition"
                      title="Eliminar plantilla de rutina"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Exercise list snapshot inside card */}
                  <div className="bg-slate-950/60 p-2.5 border border-slate-850 space-y-1.5">
                    {routine.exercises.map((re, idx) => (
                      <div key={re.id || idx} className="text-[11px] flex gap-1.5 text-slate-350 justify-between font-mono">
                        <span className="font-sans font-semibold text-slate-300 flex gap-1 items-baseline">
                          <CornerDownRight className="w-3 h-3 text-lime-400 shrink-0" /> {re.name}
                        </span>
                        <span className="text-lime-400 font-bold bg-slate-900/80 px-1 border border-slate-850/80 shrink-0">
                          {re.sets} x {re.reps} {re.weight ? `(${re.weight}kg)` : ''}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Play Action */}
                  <button
                    onClick={() => startNewSession(routine)}
                    className="w-full py-2 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-mono font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950 stroke-[3px]" /> Iniciar Sesión de Entreno
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EJERCICIOS SUB-TAB: Database manager */}
      {subTab === 'ejercicios' && !activeSession && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-slate-950/20 py-1">
            <div>
              <h3 className="font-bold text-sm tracking-tight text-white uppercase">CATÁLOGO DE EJERCICIOS</h3>
              <p className="text-[10px] font-mono text-slate-500 uppercase font-bold text-slate-500">LISTA DE MOVIMIENTOS CARGADOS</p>
            </div>
            
            {!showAddExercise && (
              <button
                onClick={() => { setShowAddExercise(true); }}
                className="px-3 py-1.5 bg-lime-400 hover:bg-lime-300 text-slate-950 text-[10px] font-mono font-black uppercase tracking-wider flex items-center gap-1 shadow-[1px_1px_0px_0px_#1e293b]"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3px]" /> Nuevo Ejercicio
              </button>
            )}
          </div>

          {/* Form to insert new Custom Exercise */}
          {showAddExercise && (
            <motion.form 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              onSubmit={handleCreateExerciseSubmit}
              className="bg-slate-900 border border-slate-800 p-4 space-y-4 shadow-xl"
            >
              <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                <h4 className="font-mono text-[10px] font-bold text-lime-400 uppercase tracking-widest">NUEVO EJERCICIO EN CATÁLOGO</h4>
                <button 
                  type="button" 
                  onClick={() => setShowAddExercise(false)}
                  className="text-[9px] font-mono text-slate-400 uppercase hover:text-slate-200"
                >
                  Cancelar
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Nombre del Ejercicio (ej. Domindas, Sentadillas...)</label>
                  <input
                    type="text"
                    required
                    value={exerciseName}
                    onChange={(e) => setExerciseName(e.target.value)}
                    placeholder="Escribe el nombre del ejercicio..."
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-none text-xs text-slate-100 focus:outline-none focus:border-lime-400"
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Categoría muscular / Grupo</label>
                  <select
                    value={exerciseCategory}
                    onChange={(e) => setExerciseCategory(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-none text-xs text-slate-100 focus:outline-none focus:border-lime-400"
                  >
                    {categories.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">Instrucciones / Notas breves (opcional)</label>
                <input
                  type="text"
                  value={exerciseNotes}
                  onChange={(e) => setExerciseNotes(e.target.value)}
                  placeholder="ej. Trabajar tensión, codos a 45 grados, etc..."
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-none text-xs text-slate-100 focus:outline-none focus:border-lime-400"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-mono font-black uppercase tracking-wider transition cursor-pointer"
              >
                Insertar Ejercicio en Base de Datos
              </button>
            </motion.form>
          )}

          {/* Quick Search */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Filtrar por nombre o categoría de ejercicio..."
              value={exerciseSearch}
              onChange={(e) => setExerciseSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-none text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-lime-400"
            />
          </div>

          {/* RESULTS GRID OF EXERCISES */}
          <div className="max-h-96 overflow-y-auto space-y-1.5 pr-1 shadow-inner">
            {filteredExercises.length === 0 ? (
              <div className="p-8 text-center border border-slate-900 bg-slate-900/10 text-slate-500 text-xs font-mono uppercase">
                Ningún ejercicio coincide con tu búsqueda
              </div>
            ) : (
              filteredExercises.map(ex => (
                <div key={ex.id} className="p-3 bg-slate-900 hover:bg-slate-850/60 border border-slate-850 text-left transition flex items-center justify-between">
                  <div className="space-y-1 flex-1 min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold bg-slate-950 px-2 py-0.5 text-lime-400 border border-slate-800 shrink-0">
                        {ex.category}
                      </span>
                      <h4 className="font-bold text-slate-200 text-xs uppercase tracking-wider truncate">{ex.name}</h4>
                    </div>
                    {ex.notes && (
                      <p className="text-[10px] text-slate-400 font-mono italic leading-relaxed truncate">Notas: {ex.notes}</p>
                    )}
                  </div>
                  <button 
                    onClick={() => {
                      if (confirm(`¿Seguro que deseas eliminar el ejercicio "${ex.name}"? Se quitará del catálogo local.`)) {
                        onDeleteExercise(ex.id);
                      }
                    }}
                    className="text-slate-500 hover:text-rose-450 p-1.5 bg-slate-950 border border-slate-850 hover:border-slate-800 transition"
                    title="Eliminar de la base de datos"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Rest Timer Overlay */}
      <AnimatePresence>
        {restTimer && activeSession && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-between p-6 sm:p-10 select-none text-slate-100"
          >
            {/* Top info header */}
            <div className="w-full text-center space-y-2 mt-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-none border border-light/10 bg-lime-400/10 text-lime-400 text-xs font-mono font-bold uppercase tracking-widest">
                ⏱️ Descanso Activo
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-wider uppercase text-white">
                {activeSession.exercises[restTimer.exIdx]?.name || "Ejercicio"}
              </h2>
              <div className="text-sm font-mono text-slate-400 uppercase tracking-widest font-bold">
                Serie {restTimer.setIdx + 1} de {activeSession.exercises[restTimer.exIdx]?.sets?.length || 1} • Objetivo: {activeSession.exercises[restTimer.exIdx]?.restTime || 60}s
              </div>
            </div>

            {/* Giant Central Digital Timer display */}
            <div className="flex flex-col items-center justify-center space-y-6">
              <div className="relative flex items-center justify-center">
                {/* Decorative retro pulse ring */}
                <span className={`absolute inline-flex h-64 w-64 sm:h-80 sm:w-80 rounded-full opacity-10 border border-current ${
                  restTimerSeconds >= (activeSession.exercises[restTimer.exIdx]?.restTime || 60)
                    ? 'text-rose-500 animate-[ping_2s_infinite]'
                    : 'text-lime-400 animate-[ping_3s_infinite]'
                }`} />
                
                {/* Big dial circle */}
                <div className={`w-56 h-56 sm:w-72 sm:h-72 rounded-full border-4 flex flex-col items-center justify-center space-y-2 bg-slate-900/60 shadow-2xl transition duration-300 relative ${
                  restTimerSeconds >= (activeSession.exercises[restTimer.exIdx]?.restTime || 60)
                    ? 'border-rose-500 shadow-rose-500/20 bg-rose-950/20'
                    : 'border-lime-400 shadow-lime-400/20'
                }`}>
                  <span className="text-[10px] font-mono font-black uppercase text-slate-500 tracking-widest">CRONÓMETRO DETALLADO</span>
                  
                  {/* Big Number of seconds */}
                  <span className={`text-6xl sm:text-7.5xl font-sans font-black tracking-tight ${
                    restTimerSeconds >= (activeSession.exercises[restTimer.exIdx]?.restTime || 60)
                      ? 'text-rose-400 animate-pulse'
                      : 'text-lime-400'
                  }`}>
                    {restTimerSeconds}s
                  </span>

                  <span className="text-[12px] font-mono text-slate-400">
                    ({formatTime(restTimerSeconds)})
                  </span>
                </div>
              </div>

              {/* Status or alerts */}
              <div className="text-center h-10">
                {restTimerSeconds >= (activeSession.exercises[restTimer.exIdx]?.restTime || 60) ? (
                  <motion.div 
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className="space-y-1"
                  >
                    <p className="text-rose-400 font-extrabold text-sm uppercase tracking-wide">¡TIEMPO SE CUMPLIÓ!</p>
                    <p className="text-rose-500 font-mono text-[10px] uppercase font-black">
                      Overshot: +{restTimerSeconds - (activeSession.exercises[restTimer.exIdx]?.restTime || 60)}s
                    </p>
                  </motion.div>
                ) : (
                  <p className="text-slate-400 font-bold text-xs uppercase tracking-wider font-mono">
                    Siguiente esfuerzo en { (activeSession.exercises[restTimer.exIdx]?.restTime || 60) - restTimerSeconds }s
                  </p>
                )}
              </div>
            </div>

            {/* Bottom panel actions */}
            <div className="w-full max-w-md space-y-6 mb-4">
              {/* Target adjust buttons */}
              <div className="flex justify-between items-center bg-slate-900 border border-slate-800 p-3">
                <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest font-bold">Ajustar Objetivo:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const updatedExercises = [...activeSession.exercises];
                      const currentRest = updatedExercises[restTimer.exIdx].restTime || 60;
                      updatedExercises[restTimer.exIdx] = {
                        ...updatedExercises[restTimer.exIdx],
                        restTime: Math.max(10, currentRest - 10)
                      };
                      setActiveSession({ ...activeSession, exercises: updatedExercises });
                    }}
                    className="px-2.5 py-1 bg-slate-950 hover:bg-slate-850 hover:text-white border border-slate-800 text-[10px] font-mono font-bold cursor-pointer"
                  >
                    -10s
                  </button>
                  <span className="text-orange-400 font-mono font-black text-xs min-w-10 text-center">
                    {activeSession.exercises[restTimer.exIdx]?.restTime || 60}s
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const updatedExercises = [...activeSession.exercises];
                      const currentRest = updatedExercises[restTimer.exIdx].restTime || 60;
                      updatedExercises[restTimer.exIdx] = {
                        ...updatedExercises[restTimer.exIdx],
                        restTime: currentRest + 10
                      };
                      setActiveSession({ ...activeSession, exercises: updatedExercises });
                    }}
                    className="px-2.5 py-1 bg-slate-950 hover:bg-slate-850 hover:text-white border border-slate-800 text-[10px] font-mono font-bold cursor-pointer"
                  >
                    +10s
                  </button>
                </div>
              </div>

              {/* Big CTA start session */}
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => handleStopRestTimer(restTimer.exIdx, restTimer.setIdx)}
                  className="w-full py-4 bg-lime-400 hover:bg-lime-300 text-slate-950 text-sm font-black uppercase tracking-widest transition duration-155 flex items-center justify-center gap-2 cursor-pointer shadow-[0_4px_20px_rgba(163,230,53,0.25)]"
                >
                  <Play className="w-4 h-4 fill-current stroke-[3px]" /> EMPEZAR SERIE
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRestTimer(null);
                    setRestTimerSeconds(0);
                  }}
                  className="w-full py-2 bg-transparent text-slate-500 hover:text-slate-350 text-[10px] font-mono font-bold uppercase tracking-widest text-center"
                >
                  Cancelar Cronómetro
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
