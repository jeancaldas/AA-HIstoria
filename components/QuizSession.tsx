
import React, { useState, useEffect, useRef } from 'react';
import { Question, StudyMode } from '../types';
import { questionBank } from '../questions_db';

interface QuizSessionProps {
  mode: StudyMode;
  selectedTheme?: string;
  userPerformance?: Record<string, { correct: number, total: number }>;
  onStop: (sessionStats: any) => void;
}

const QuizSession: React.FC<QuizSessionProps> = ({ mode, selectedTheme, userPerformance, onStop }) => {
  const [queue, setQueue] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [showAbortConfirm, setShowAbortConfirm] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<any>(null);

  const [sessionStats, setSessionStats] = useState({
    total: 0,
    correct: 0,
    wrong: 0,
    xpGained: 0,
    maxConsecutive: 0,
    currentStreak: 0,
    recoverySuccess: 0,
    modeUsed: mode,
    topics: {} as Record<string, { correct: number, total: number }>
  });

  // Inicialização e Embaralhamento
  useEffect(() => {
    // 1. Embaralhamento inicial do banco completo para garantir aleatoriedade total
    let base = [...questionBank].sort(() => Math.random() - 0.5);
    
    if (mode === StudyMode.BANCO_TOTAL) {
      // Usa todas
    } else if (mode === StudyMode.TEMA && selectedTheme) {
      base = base.filter(q => q.category === selectedTheme);
    } else if (mode === StudyMode.ERROS) {
      base = base.filter(q => q.difficulty !== 'fácil');
    } else if (mode === StudyMode.REVISAO_INTELIGENTE) {
      const errors = base.filter(q => q.difficulty !== 'fácil').sort(() => 0.5 - Math.random());
      const news = base.filter(q => q.difficulty === 'fácil').sort(() => 0.5 - Math.random());
      base = [...errors.slice(0, 12), ...news.slice(0, 8)];
    } else if (mode === StudyMode.TEMPESTADE) {
      base = base.slice(0, 10);
    } else if (mode === StudyMode.PROVA) {
      base = base.slice(0, 20);
    }

    // 2. Segundo embaralhamento após o filtro para quebrar sequências de categorias se houver
    const randomized = base.sort(() => Math.random() - 0.5).map(q => ({
      ...q,
      srsData: { incorrectCount: 0, consecutiveCorrect: 0, nextAppearanceIndex: -1 }
    }));

    setQueue(randomized);
    setTimeLeft(mode === StudyMode.TEMPESTADE ? 15 : mode === StudyMode.PROVA ? 90 : 0);
  }, [mode, selectedTheme]);

  useEffect(() => {
    if ((mode === StudyMode.TEMPESTADE || mode === StudyMode.PROVA) && !isAnswered && !showAbortConfirm && queue.length > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [currentIndex, isAnswered, showAbortConfirm, queue]);

  const handleAutoSubmit = () => {
    if (selectedOption === null) setSelectedOption(-1);
    handleSubmit(true);
  };

  const handleSubmit = (auto: boolean = false) => {
    const currentQuestion = queue[currentIndex];
    if (!currentQuestion || (selectedOption === null && !auto)) return;
    
    clearInterval(timerRef.current);
    const isCorrect = selectedOption === currentQuestion.correctAnswer;
    const isRecovery = (currentQuestion.srsData?.incorrectCount || 0) > 0 || mode === StudyMode.REVISAO_INTELIGENTE;
    
    processLogic(isCorrect, isRecovery, currentQuestion);

    if (mode === StudyMode.PROVA) {
       handleNext();
    } else {
       setIsAnswered(true);
    }
  };

  const processLogic = (isCorrect: boolean, isRecovery: boolean, currentQuestion: Question) => {
    const cat = currentQuestion.category;
    const newTopics = { ...sessionStats.topics };
    if (!newTopics[cat]) newTopics[cat] = { correct: 0, total: 0 };
    newTopics[cat].total += 1;
    if (isCorrect) newTopics[cat].correct += 1;

    let xp = isCorrect ? (isRecovery ? 15 : 10) : 0;
    if (isCorrect && mode === StudyMode.TEMPESTADE) xp *= 2;
    
    const newStreak = isCorrect ? sessionStats.currentStreak + 1 : 0;
    if (isCorrect && newStreak % 5 === 0) xp += 20;

    setSessionStats(prev => ({
      ...prev,
      correct: isCorrect ? prev.correct + 1 : prev.correct,
      wrong: !isCorrect ? prev.wrong + 1 : prev.wrong,
      total: prev.total + 1,
      xpGained: prev.xpGained + xp,
      currentStreak: newStreak,
      maxConsecutive: Math.max(prev.maxConsecutive, newStreak),
      recoverySuccess: (isCorrect && isRecovery) ? prev.recoverySuccess + 1 : prev.recoverySuccess,
      topics: newTopics
    }));

    if (!isCorrect && (mode === StudyMode.TUTOR || mode === StudyMode.BANCO_TOTAL)) {
      let updated = { ...currentQuestion };
      updated.srsData = updated.srsData || { incorrectCount: 0, consecutiveCorrect: 0, nextAppearanceIndex: -1 };
      updated.srsData.incorrectCount += 1;
      const nq = [...queue];
      const gap = updated.srsData.incorrectCount === 1 ? 7 : 15;
      if (currentIndex + gap < nq.length) {
        nq.splice(currentIndex + gap, 0, updated);
        setQueue(nq);
      }
    }
  };

  const handleNext = () => {
    if (currentIndex < queue.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimeLeft(mode === StudyMode.TEMPESTADE ? 15 : mode === StudyMode.PROVA ? 90 : 0);
    } else {
      onStop(sessionStats);
    }
  };

  const currentQuestion = queue[currentIndex];

  if (queue.length === 0) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="animate-spin text-indigo-600 text-4xl"><i className="fas fa-circle-notch"></i></div>
    </div>
  );

  if (!currentQuestion) return (
    <div className="max-w-3xl mx-auto p-12 text-center bg-white rounded-[40px] shadow-xl mt-10 border-b-8 border-indigo-600">
      <div className="text-6xl mb-6">⚓</div>
      <h2 className="text-3xl font-black text-slate-800 mb-4">Missão Finalizada!</h2>
      <button onClick={() => onStop(sessionStats)} className="bg-indigo-600 text-white px-10 py-4 rounded-[20px] font-black text-xl shadow-lg hover:bg-indigo-700 transition-colors">ABRIR DEBRIEFING</button>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto pb-40 px-4 relative">
      {/* Overlay de Confirmação de Saída */}
      {showAbortConfirm && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-[40px] p-10 max-w-sm w-full text-center shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-3xl flex items-center justify-center text-3xl mx-auto mb-6">
              <i className="fas fa-exclamation-triangle"></i>
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-2">Abortar Missão?</h3>
            <p className="text-slate-500 font-medium mb-8 text-sm">Seu progresso e XP ganhos até agora serão salvos no relatório.</p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={() => {
                  clearInterval(timerRef.current);
                  onStop(sessionStats);
                }} 
                className="w-full py-4 bg-rose-500 text-white rounded-2xl font-black shadow-lg shadow-rose-100 active:scale-95 transition-transform"
              >
                SIM, ENCERRAR AGORA
              </button>
              <button 
                onClick={() => setShowAbortConfirm(false)} 
                className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-black active:scale-95 transition-transform"
              >
                NÃO, CONTINUAR PATRULHA
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-8">
        <div className="flex gap-3">
          <div className="bg-white px-4 py-2 rounded-2xl shadow-sm border-b-4 border-indigo-200">
             <p className="text-[8px] font-black text-slate-400 uppercase">Operação</p>
             <p className="font-black text-indigo-600 text-xs">{mode.replace('_', ' ')}</p>
          </div>
          {timeLeft > 0 && (
            <div className={`px-4 py-2 rounded-2xl shadow-sm border-b-4 ${timeLeft < 5 ? 'bg-red-50 border-red-200 text-red-600 animate-pulse' : 'bg-white border-slate-200 text-slate-700'}`}>
               <p className="text-[8px] font-black uppercase opacity-50">Timer</p>
               <p className="font-black text-xs">{timeLeft}s</p>
            </div>
          )}
        </div>
        
        <div className="flex items-center gap-3">
            <div className="hidden sm:flex gap-3">
                <div className="bg-white px-4 py-2 rounded-2xl shadow-sm border-b-4 border-emerald-200">
                   <p className="text-[8px] font-black text-slate-400 uppercase">XP</p>
                   <p className="font-black text-emerald-600 text-xs">+{sessionStats.xpGained}</p>
                </div>
            </div>
            <button 
              onClick={() => setShowAbortConfirm(true)}
              className="bg-rose-500 hover:bg-rose-600 text-white w-12 h-12 rounded-2xl shadow-lg flex items-center justify-center transition-all active:scale-90"
              title="Encerrar Missão"
            >
              <i className="fas fa-power-off text-lg"></i>
            </button>
        </div>
      </div>

      <div className="bg-white rounded-[40px] p-8 md:p-12 shadow-2xl border-2 border-slate-100 relative overflow-hidden transition-all duration-300">
        <div className="flex justify-between mb-8 items-start">
          <span className="px-4 py-1.5 bg-slate-100 text-slate-500 rounded-xl text-[9px] font-black uppercase tracking-widest border border-slate-200">{currentQuestion.category}</span>
          <span className="text-[10px] font-black text-slate-300 uppercase">Vetor {currentIndex + 1} / {queue.length}</span>
        </div>

        <h2 className="text-xl md:text-2xl font-black text-slate-800 mb-10 leading-tight">{currentQuestion.question}</h2>

        <div className="grid gap-4">
          {currentQuestion.options.map((option, idx) => {
            let style = "border-slate-200 hover:border-indigo-200";
            if (isAnswered) {
              if (idx === currentQuestion.correctAnswer) style = "border-emerald-500 bg-emerald-50 text-emerald-900 ring-4 ring-emerald-100";
              else if (idx === selectedOption) style = "border-red-500 bg-red-50 text-red-900";
              else style = "opacity-30 border-slate-100 grayscale";
            } else if (selectedOption === idx) {
              style = "border-indigo-600 bg-indigo-50 ring-4 ring-indigo-100";
            }

            return (
              <button key={idx} disabled={isAnswered} onClick={() => setSelectedOption(idx)} className={`w-full text-left p-5 rounded-2xl border-2 transition-all flex items-center gap-5 ${style}`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${selectedOption === idx ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                  {String.fromCharCode(65 + idx)}
                </div>
                <span className="font-bold text-slate-700 leading-snug">{option}</span>
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div className="mt-8 p-6 bg-slate-900 rounded-[30px] text-white animate-in slide-in-from-bottom-4">
            <p className="text-sm opacity-90 leading-relaxed font-medium">{currentQuestion.explanation}</p>
          </div>
        )}

        <div className="mt-10">
          {!isAnswered ? (
            <button onClick={() => handleSubmit(false)} disabled={selectedOption === null} className="w-full py-6 bg-indigo-600 disabled:opacity-30 text-white rounded-[25px] font-black text-xl shadow-xl active:scale-95 transition-transform">
              EFETUAR DISPARO
            </button>
          ) : (
            <button onClick={handleNext} className="w-full py-6 bg-emerald-600 text-white rounded-[25px] font-black text-xl shadow-xl hover:bg-emerald-700 active:scale-95 transition-transform">
              PRÓXIMO ALVO <i className="fas fa-chevron-right ml-2"></i>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuizSession;
