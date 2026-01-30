import { GoogleGenAI, Type } from "@google/genai";
import { CandidateProfile, Turn, FeedbackData } from "../types";

const MODEL_NAME = "gemini-3-flash-preview"; 

const getAi = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }
  return new GoogleGenAI({ apiKey });
};

/**
 * AGENT 1: OBSERVER (The Brain & Fact Checker)
 */
export const runObserverAgent = async (
  history: Turn[],
  latestUserMessage: string,
  profile: CandidateProfile
): Promise<string> => {
  const ai = getAi();
  
  const currentTurnNum = history.length + 1;

  const systemInstruction = `
    ВЫ - АГЕНТ №1: НАБЛЮДАТЕЛЬ (OBSERVER).
    Ваша роль: "Скрытая рефлексия" и проверка фактов. Вы пишете только мысли, которые попадут в лог.
    
    Кандидат: ${profile.name} (${profile.grade} ${profile.position}).

    ЗАДАЧИ ПРОВЕРКИ (DYNAMIC TESTING):
    1. ПРОВЕРКА ФАКТОВ (Hallucination): Если кандидат использует вымышленные термины, библиотеки (напр. Python 4.0) — отметь это.
    2. ПОИСК ПРОТИВОРЕЧИЙ: Если кандидат противоречит своим прошлым ответам — отметь это.
    3. ROLE REVERSAL: Если кандидат перехватывает инициативу и задает вопрос — дай инструкцию Интервьюеру ответить.
    4. DEEP TECH: Если кандидат уходит в глубокие детали — оцени, не "забалтывает" ли он тему.
    
    ФОРМАТ ВЫВОДА (Plain Text):
    Дай четкую инструкцию Интервьюеру, опираясь на анализ.
    Пример: "Кандидат плавает в теме индексов. Спроси про B-Tree." или "Это галлюцинация. Поправь его."
  `;

  const contextStr = history.map(t => 
    `Интервьюер: ${t.agent_visible_message}\nКандидат: ${t.user_message}`
  ).join('\n\n');

  const prompt = `
    ИСТОРИЯ ДИАЛОГА:
    ${contextStr}
    
    ТЕКУЩИЙ ХОД: #${currentTurnNum}
    ОТВЕТ КАНДИДАТА: "${latestUserMessage}"
    
    Сформируй мысль [Observer] и инструкцию для Интервьюера.
  `;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: { systemInstruction, temperature: 0.2 } 
  });

  return response.text || "Продолжай интервью согласно плану.";
};

/**
 * AGENT 2: INTERVIEWER (The Voice)
 * Now generates THOUGHTS + RESPONSE.
 */
export const runInterviewerAgent = async (
  history: Turn[],
  latestUserMessage: string,
  observerThought: string,
  profile: CandidateProfile
): Promise<{ thought: string; message: string }> => {
  const ai = getAi();

  const systemInstruction = `
    ВЫ - АГЕНТ №2: ИНТЕРВЬЮЕР (INTERVIEWER).
    Ваша роль: Ведение технического интервью.
    
    ВАЖНО: Вы должны сначала подумать (сформировать стратегию ответа), а потом ответить.
    
    ВХОДНЫЕ ДАННЫЕ:
    - Инструкция от Наблюдателя (Observer): Ей нужно следовать БЕСПРЕКОСЛОВНО.
    
    ФОРМАТ ВЫВОДА (СТРОГИЙ):
    THOUGHT: <ваши мысли: как вы поняли инструкцию Наблюдателя и какой вопрос выберете>
    RESPONSE: <текст ответа кандидату>
  `;

  const contextStr = history.map(t => 
    `Я (Интервьюер): ${t.agent_visible_message}\nКандидат: ${t.user_message}`
  ).join('\n\n');

  const prompt = `
    ИСТОРИЯ:
    ${contextStr}
    
    КАНДИДАТ: "${latestUserMessage}"
    
    >>> ИНСТРУКЦИЯ ОТ НАБЛЮДАТЕЛЯ:
    ${observerThought}
    
    Сгенерируй THOUGHT и RESPONSE.
  `;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: { systemInstruction, temperature: 0.7 } 
  });

  const text = response.text || "";
  
  // Parse output
  const thoughtMatch = text.match(/THOUGHT:([\s\S]*?)(?=RESPONSE:|$)/i);
  const responseMatch = text.match(/RESPONSE:([\s\S]*)/i);

  return {
    thought: thoughtMatch ? thoughtMatch[1].trim() : "Следую инструкции наблюдателя.",
    message: responseMatch ? responseMatch[1].trim() : text.replace(/THOUGHT:[\s\S]*?RESPONSE:/i, '').trim()
  };
};

/**
 * Initial Greeting
 */
export const generateGreeting = async (profile: CandidateProfile): Promise<string> => {
  const ai = getAi();
  const prompt = `
    Ты - Агент-Интервьюер.
    Кандидат: ${profile.name}, ${profile.position}.
    Поздоровайся и задай первый вопрос по его опыту (${profile.experience}).
    Не пиши никаких тегов типа RESPONSE. Просто текст приветствия.
  `;
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt
  });
  return response.text || "Привет! Расскажи о своем опыте.";
};

/**
 * AGENT 3: HIRING MANAGER (The Judge)
 */
export const generateFeedback = async (
  history: Turn[],
  profile: CandidateProfile
): Promise<FeedbackData> => {
  const ai = getAi();

  const historyText = history.map(t => 
    `Ход ${t.turn_id}:
    Интервьюер: ${t.agent_visible_message}
    Кандидат: ${t.user_message}
    Логи агентов: ${t.internal_thoughts}`
  ).join('\n---\n');

  const prompt = `
    ВЫ - АГЕНТ №3: НАНИМАЮЩИЙ МЕНЕДЖЕР (HIRING MANAGER).
    Изучи логи интервью и прими решение.
    
    Кандидат: ${profile.name}, ${profile.grade}.
    
    ЛОГИ:
    ${historyText}
    
    Верни JSON с финальным решением.
  `;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          grade: { type: Type.STRING },
          hiringRecommendation: { type: Type.STRING },
          confidenceScore: { type: Type.NUMBER },
          confirmedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          knowledgeGaps: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT,
              properties: {
                topic: { type: Type.STRING },
                correctAnswer: { type: Type.STRING }
              } 
            } 
          },
          softSkills: {
            type: Type.OBJECT,
            properties: {
              clarity: { type: Type.STRING },
              honesty: { type: Type.STRING },
              engagement: { type: Type.STRING }
            }
          },
          roadmap: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
      }
    }
  });

  try {
    const text = response.text || "{}";
    const parsed = JSON.parse(text);
    return {
        grade: parsed.grade || "Unknown",
        hiringRecommendation: parsed.hiringRecommendation || "No Hire",
        confidenceScore: parsed.confidenceScore || 0,
        confirmedSkills: parsed.confirmedSkills || [],
        knowledgeGaps: parsed.knowledgeGaps || [],
        softSkills: parsed.softSkills || {},
        roadmap: parsed.roadmap || []
    } as FeedbackData;
  } catch (e) {
    console.error("JSON Parse Error", e);
    throw new Error("Feedback generation failed");
  }
};