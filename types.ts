
export interface Question {
  id: string;
  category: string;
  difficulty: 'fácil' | 'médio' | 'difícil';
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  srsData?: {
    incorrectCount: number;
    consecutiveCorrect: number;
    nextAppearanceIndex: number;
  };
}

export enum StudyMode {
  TUTOR = 'TUTOR',
  PROVA = 'PROVA',
  TEMPESTADE = 'TEMPESTADE',
  ERROS = 'ERROS',
  BANCO_TOTAL = 'BANCO_TOTAL',
  TEMA = 'TEMA',
  REVISAO_INTELIGENTE = 'REVISAO_INTELIGENTE'
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
}

export interface UserStats {
  xp: number;
  streak: number;
  correctAnswers: number;
  wrongAnswers: number;
  totalQuestions: number;
  rankName: string;
  unlockedAchievements: string[];
  topicPerformance?: Record<string, { correct: number, total: number }>;
}

export enum AppScreen {
  DASHBOARD = 'DASHBOARD',
  STUDY_SESSION = 'STUDY_SESSION'
}

export const RANKS = [
  { name: 'Recruta', minXp: 0 },
  { name: 'Marinheiro', minXp: 501 },
  { name: 'Cabo', minXp: 1501 },
  { name: '3º Sargento', minXp: 3001 },
  { name: '2º Sargento', minXp: 5001 },
  { name: '1º Sargento', minXp: 7501 },
  { name: 'Suboficial', minXp: 10001 },
  { name: 'Guarda-Marinha', minXp: 13001 },
  { name: '2º Tenente', minXp: 17001 },
  { name: '1º Tenente', minXp: 21001 },
  { name: 'Capitão-Tenente', minXp: 26001 },
  { name: 'Capitão de Fragata', minXp: 32001 },
  { name: 'Capitão de Mar e Guerra', minXp: 40001 },
  { name: 'Almirante de Esquadra', minXp: 48001 }
];

export const ALL_ACHIEVEMENTS: Achievement[] = [
  { id: 'riachuelo', title: 'Riachuelo', description: '11 acertos seguidos', icon: 'fa-trophy', unlocked: false },
  { id: 'mestre_mar', title: 'Mestre da Amazônia Azul', description: '100% em Direito do Mar', icon: 'fa-water', unlocked: false },
  { id: 'prosub', title: 'Engenheiro do PROSUB', description: 'Acertou todas de PNM/PROSUB', icon: 'fa-subway', unlocked: false },
  { id: 'doutrinario', title: 'Navegador Doutrinário', description: 'Estratégia sem erro', icon: 'fa-compass', unlocked: false },
  { id: 'sobrevivente', title: 'Sobrevivente de Dakar', description: 'Virar 2 erros e fechar simulado', icon: 'fa-shield-heart', unlocked: false },
  { id: 'tempestade', title: 'Modo Tempestade', description: '10/10 no tempo limite', icon: 'fa-bolt', unlocked: false }
];
