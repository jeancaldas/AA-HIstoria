
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getAITutorAdvice = async (userProgress: string, currentQuestion?: string) => {
  const prompt = `Você é o "EduBot", um tutor de estudos super motivador e inteligente. 
  O aluno está com o seguinte progresso: ${userProgress}. 
  Ele está atualmente vendo esta questão: ${currentQuestion || 'Nenhuma no momento'}.
  Dê um conselho de estudo curto (máximo 3 frases) e encorajador em Português.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Continue estudando! Cada passo te leva mais perto do seu objetivo.";
  }
};

export const explainConcept = async (concept: string) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Explique o conceito "${concept}" de forma simples para um estudante, usando analogias. Use Markdown.`,
    });
    return response.text;
  } catch (error) {
    return "Não consegui explicar esse conceito agora. Tente novamente mais tarde.";
  }
};
