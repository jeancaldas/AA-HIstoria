
import React, { useState, useEffect } from 'react';
import { AppScreen, UserStats, RANKS, ALL_ACHIEVEMENTS, StudyMode } from './types';
import StatsCard from './components/StatsCard';
import QuizSession from './components/QuizSession';
import { getAITutorAdvice } from './services/geminiService';
import { questionBank } from './questions_db';

const App: React.FC = () => {
  const [screen, setScreen] = useState<AppScreen>(AppScreen.DASHBOARD);
  const [selectedMode, setSelectedMode] = useState<StudyMode>(StudyMode.TUTOR);
  const [selectedTheme, setSelectedTheme] = useState<string | undefined>(undefined);
  const [stats, setStats] = useState<UserStats>(() => {
    const saved = localStorage.getItem('eduquest_stats');
    return saved ? JSON.parse(saved) : {
      xp: 0, streak: 1, correctAnswers: 0, wrongAnswers: 0, totalQuestions: 0, rankName: 'Recruta', unlockedAchievements: [], topicPerformance: {}
    };
  });
  
  const [aiAdvice, setAiAdvice] = useState<string>("Carregando diretrizes do comando...");
  const [sessionSummary, setSessionSummary] = useState<any>(null);

  const availableThemes = Array.from(new Set(questionBank.map(q => q.category)));

  useEffect(() => {
    localStorage.setItem('eduquest_stats', JSON.stringify(stats));
    const currentRank = [...RANKS].reverse().find(r => stats.xp >= r.minXp);
    if (currentRank && currentRank.name !== stats.rankName) {
      setStats(prev => ({ ...prev, rankName: currentRank.name }));
    }
  }, [stats]);

  useEffect(() => { refreshTutorAdvice(); }, []);

  const refreshTutorAdvice = async () => {
    const advice = await getAITutorAdvice(`Patente: ${stats.rankName}, XP: ${stats.xp}, Acertos: ${stats.correctAnswers}`);
    setAiAdvice(advice || "Navegue com precisão pelos estudos!");
  };

  const handleStopSession = (sessionData: any) => {
    const newUnlocked = [...stats.unlockedAchievements];
    if (sessionData.maxConsecutive >= 11 && !newUnlocked.includes('riachuelo')) newUnlocked.push('riachuelo');
    if (sessionData.modeUsed === StudyMode.TEMPESTADE && sessionData.correct === 10 && !newUnlocked.includes('tempestade')) newUnlocked.push('tempestade');
    
    const newTopicPerf = { ...(stats.topicPerformance || {}) };
    Object.entries(sessionData.topics).forEach(([topic, data]: [string, any]) => {
      if (!newTopicPerf[topic]) newTopicPerf[topic] = { correct: 0, total: 0 };
      newTopicPerf[topic].correct += data.correct;
      newTopicPerf[topic].total += data.total;
    });

    setStats(prev => ({
      ...prev,
      xp: prev.xp + sessionData.xpGained,
      correctAnswers: prev.correctAnswers + sessionData.correct,
      wrongAnswers: prev.wrongAnswers + sessionData.wrong,
      totalQuestions: prev.totalQuestions + sessionData.total,
      unlockedAchievements: newUnlocked,
      topicPerformance: newTopicPerf
    }));
    setSessionSummary(sessionData);
    setScreen(AppScreen.DASHBOARD);
  };

  const showGeneralStats = () => {
    // Simula um debriefing com os dados totais (/parar)
    setSessionSummary({
      correct: stats.correctAnswers,
      wrong: stats.wrongAnswers,
      total: stats.totalQuestions,
      xpGained: 0,
      topics: stats.topicPerformance || {}
    });
  };

  return (
    <div className="min-h-screen pb-24 md:pb-0 md:pl-20 bg-slate-50 font-sans">
      
      {sessionSummary && (
        <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-[40px] overflow-hidden shadow-2xl animate-in zoom-in-95 my-8">
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-8 text-white text-center">
              <h2 className="text-3xl font-black uppercase tracking-tighter">Relatório de Operações</h2>
              <p className="text-indigo-400 font-bold text-xs mt-1 uppercase tracking-widest">Patente: {stats.rankName}</p>
            </div>
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-4 gap-3 text-center">
                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
                  <p className="text-[9px] font-black text-slate-400 uppercase">Acertos</p>
                  <p className="text-xl font-black text-emerald-600">{sessionSummary.correct}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
                  <p className="text-[9px] font-black text-slate-400 uppercase">Falhas</p>
                  <p className="text-xl font-black text-rose-500">{sessionSummary.wrong}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
                  <p className="text-[9px] font-black text-slate-400 uppercase">XP Total</p>
                  <p className="text-xl font-black text-indigo-600">{stats.xp}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
                  <p className="text-[9px] font-black text-slate-400 uppercase">Precisão</p>
                  <p className="text-xl font-black text-slate-800">{sessionSummary.total > 0 ? Math.round((sessionSummary.correct/sessionSummary.total)*100) : 0}%</p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Estatísticas por Eixo</h4>
                {Object.entries(sessionSummary.topics).length > 0 ? Object.entries(sessionSummary.topics).map(([topic, data]: [string, any]) => (
                  <div key={topic} className="flex items-center gap-4">
                    <div className="flex-1">
                      <div className="flex justify-between mb-1">
                        <span className="text-xs font-bold text-slate-700">{topic}</span>
                        <span className="text-xs font-black text-indigo-600">{Math.round((data.correct/data.total)*100)}%</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500" style={{ width: `${(data.correct/data.total)*100}%` }}></div>
                      </div>
                    </div>
                  </div>
                )) : <p className="text-center py-4 text-slate-400 text-xs font-bold uppercase italic">Nenhum dado de eixo disponível ainda.</p>}
              </div>

              <button onClick={() => setSessionSummary(null)} className="w-full py-5 bg-indigo-600 text-white rounded-[25px] font-black shadow-xl shadow-indigo-100 active:scale-95 transition-transform">VOLTAR AO QG</button>
            </div>
          </div>
        </div>
      )}

      <nav className="fixed left-0 top-0 bottom-0 w-20 bg-white border-r border-slate-200 hidden md:flex flex-col items-center py-8 gap-8 z-20">
        <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg"><i className="fas fa-anchor"></i></div>
        <button onClick={() => {setScreen(AppScreen.DASHBOARD); setSessionSummary(null);}} className={`p-4 rounded-2xl transition-all ${screen === AppScreen.DASHBOARD ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-300 hover:text-indigo-400'}`}><i className="fas fa-columns text-xl"></i></button>
        <button onClick={showGeneralStats} className="p-4 rounded-2xl text-slate-300 hover:text-rose-500 transition-all"><i className="fas fa-chart-pie text-xl"></i></button>
      </nav>

      <main className="max-w-6xl mx-auto p-6 md:p-12">
        {screen === AppScreen.DASHBOARD && (
          <div className="space-y-12">
            <div className="bg-white p-10 rounded-[50px] shadow-sm border border-slate-100 flex flex-col md:flex-row items-center gap-10">
              <div className="w-32 h-32 bg-indigo-600 rounded-[45px] flex items-center justify-center text-white text-5xl shadow-2xl shrink-0"><i className="fas fa-medal"></i></div>
              <div className="flex-1 text-center md:text-left">
                <div className="flex flex-col md:flex-row md:items-center gap-2 mb-2">
                  <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[9px] font-black uppercase tracking-widest inline-block w-fit mx-auto md:mx-0">Comandante Ativo</span>
                  <p className="text-slate-400 font-bold text-xs uppercase">Progressão Naval</p>
                </div>
                <h1 className="text-5xl font-black text-slate-900 mb-5 tracking-tighter">{stats.rankName}</h1>
                <div className="max-w-md">
                   <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden border border-slate-100 mb-2 p-0.5">
                     <div className="h-full bg-gradient-to-r from-indigo-500 to-indigo-700 rounded-full transition-all duration-1000" style={{ width: `${Math.min(100, (stats.xp / 48001) * 100)}%` }}></div>
                   </div>
                   <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase">
                     <span>{stats.xp} XP</span>
                     <span>Próxima Patente</span>
                   </div>
                </div>
              </div>
              <button onClick={showGeneralStats} className="px-6 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 transition-colors flex items-center gap-2">
                <i className="fas fa-chart-line"></i> /PARAR
              </button>
            </div>

            <div className="bg-slate-900 rounded-[40px] p-8 text-white flex gap-6 items-center shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-125 transition-transform"><i className="fas fa-brain text-7xl"></i></div>
              <div className="w-16 h-16 bg-indigo-500 rounded-2xl flex items-center justify-center text-3xl shrink-0 shadow-lg shadow-indigo-500/30">🤖</div>
              <div className="flex-1">
                <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Diretrizes do EduBot</h4>
                <p className="text-lg font-medium italic opacity-90">"{aiAdvice}"</p>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-3">
                <i className="fas fa-tasks text-indigo-500"></i> Selecionar Operação Especial
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { id: StudyMode.TUTOR, name: 'Tutor SRS', icon: 'fa-graduation-cap', desc: 'Foco em aprendizado.', color: 'border-indigo-100' },
                  { id: StudyMode.BANCO_TOTAL, name: 'Banco Total', icon: 'fa-database', desc: '106 questões. Maratona.', color: 'border-slate-200' },
                  { id: StudyMode.REVISAO_INTELIGENTE, name: 'Revisão IA', icon: 'fa-brain', desc: '60% erros / 40% novos.', color: 'border-purple-200' },
                  { id: StudyMode.PROVA, name: 'Simulado', icon: 'fa-stopwatch', desc: '90s/questão. Sem dicas.', color: 'border-slate-200' },
                  { id: StudyMode.TEMPESTADE, name: 'Tempestade', icon: 'fa-bolt', desc: '15s/questão. XP DOBRADO!', color: 'border-amber-200' },
                  { id: StudyMode.TEMA, name: 'Por Eixo', icon: 'fa-layer-group', desc: 'Estudo direcionado.', color: 'border-emerald-200' },
                  { id: StudyMode.ERROS, name: 'Reforço', icon: 'fa-life-ring', desc: 'Somente pontos fracos.', color: 'border-rose-200' }
                ].map(m => (
                  <button key={m.id} onClick={() => {setSelectedMode(m.id); if(m.id !== StudyMode.TEMA) setSelectedTheme(undefined);}} className={`p-6 rounded-[35px] border-2 text-left transition-all relative overflow-hidden group ${selectedMode === m.id ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl scale-[1.03]' : 'bg-white border-slate-100 text-slate-600 hover:border-indigo-200 hover:shadow-md'}`}>
                    <i className={`fas ${m.icon} text-2xl mb-4 ${selectedMode === m.id ? 'text-white' : 'text-indigo-500 group-hover:scale-110 transition-transform'}`}></i>
                    <p className="font-black text-sm uppercase mb-1 tracking-tight">{m.name}</p>
                    <p className={`text-[10px] font-bold leading-tight ${selectedMode === m.id ? 'text-indigo-100' : 'text-slate-400'}`}>{m.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {selectedMode === StudyMode.TEMA && (
              <div className="bg-white p-8 rounded-[40px] border border-slate-100 animate-in fade-in slide-in-from-top-4">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Selecionar Vetor de Estudo</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {availableThemes.map(theme => (
                    <button key={theme} onClick={() => setSelectedTheme(theme)} className={`px-4 py-3 rounded-2xl text-xs font-black uppercase transition-all border-2 ${selectedTheme === theme ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg' : 'bg-slate-50 border-slate-100 text-slate-500 hover:border-emerald-200'}`}>
                      {theme}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button 
              onClick={() => setScreen(AppScreen.STUDY_SESSION)}
              disabled={selectedMode === StudyMode.TEMA && !selectedTheme}
              className="w-full py-10 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-30 text-white rounded-[50px] font-black text-3xl shadow-2xl shadow-indigo-100 transition-all hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-6"
            >
              <i className="fas fa-ship"></i> INICIAR OPERAÇÃO
            </button>

            <div className="bg-white rounded-[50px] p-10 border border-slate-100">
                <div className="flex justify-between items-end mb-8">
                  <div>
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Arsenal de Medalhas</h4>
                    <p className="text-xl font-black text-slate-800 tracking-tighter">Conquistas Navais</p>
                  </div>
                  <p className="text-[10px] font-black text-indigo-500 uppercase">{stats.unlockedAchievements.length} / {ALL_ACHIEVEMENTS.length} Desbloqueadas</p>
                </div>
                <div className="grid grid-cols-3 md:grid-cols-6 gap-8">
                  {ALL_ACHIEVEMENTS.map(ach => {
                    const isUnlocked = stats.unlockedAchievements.includes(ach.id);
                    return (
                      <div key={ach.id} className="flex flex-col items-center gap-3 group relative cursor-help">
                        <div className={`w-20 h-20 rounded-[30px] flex items-center justify-center text-3xl transition-all duration-500 ${isUnlocked ? 'bg-amber-100 text-amber-600 shadow-xl ring-4 ring-amber-50 rotate-3' : 'bg-slate-50 text-slate-200 grayscale opacity-40 hover:grayscale-0'}`}>
                          <i className={`fas ${ach.icon}`}></i>
                        </div>
                        <p className={`text-[10px] font-black uppercase text-center tracking-tighter ${isUnlocked ? 'text-slate-800' : 'text-slate-300'}`}>{ach.title}</p>
                      </div>
                    );
                  })}
                </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-12">
              <StatsCard label="Acertos" value={stats.correctAnswers} icon="fa-check-circle" color="bg-emerald-500" />
              <StatsCard label="Falhas" value={stats.wrongAnswers} icon="fa-times-circle" color="bg-rose-500" />
              <StatsCard label="Precisão" value={`${stats.totalQuestions > 0 ? Math.round((stats.correctAnswers/stats.totalQuestions)*100) : 0}%`} icon="fa-bullseye" color="bg-indigo-500" />
              <StatsCard label="XP" value={stats.xp} icon="fa-star" color="bg-amber-500" />
            </div>
          </div>
        )}

        {screen === AppScreen.STUDY_SESSION && (
          <QuizSession 
            mode={selectedMode} 
            selectedTheme={selectedTheme} 
            userPerformance={stats.topicPerformance}
            onStop={handleStopSession} 
          />
        )}
      </main>
    </div>
  );
};

export default App;
