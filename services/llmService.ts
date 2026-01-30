import { CandidateProfile, Turn, FeedbackData } from "../types";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
// Using the stable alias to ensure availability
const MODEL_NAME = "llama-3.3-70b-versatile";

// Fallback key provided by user for immediate usage
const DEFAULT_API_KEY = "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";

const getApiKey = () => {
  // 1. Try Local Storage (Manual override takes precedence if user entered one previously)
  const localKey = localStorage.getItem('groq_api_key');
  if (localKey && localKey.length > 0) return localKey;

  // 2. Try Environment Variable
  try {
    // Accessing process.env safely
    // @ts-ignore
    const envKey = typeof process !== 'undefined' ? process.env.API_KEY : undefined;
    if (envKey && envKey !== 'undefined' && envKey.length > 0) return envKey;
  } catch (e) {
    // Ignore ReferenceError
  }

  // 3. Use Default/Hardcoded Key
  return DEFAULT_API_KEY;
};

/**
 * Helper to call Groq API with retries
 */
async function callGroq(messages: any[], temperature = 0.7, jsonMode = false) {
  let apiKey: string;
  try {
    apiKey = getApiKey();
  } catch (e: any) {
    if (e.message === "MISSING_KEY") {
        throw new Error("API Key is missing. Please enter one.");
    }
    throw e;
  }
  
  const MAX_RETRIES = 3;
  let lastError: any;

  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      const response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: MODEL_NAME,
          messages: messages,
          temperature: temperature,
          max_tokens: 4096,
          response_format: jsonMode ? { type: "json_object" } : undefined
        })
      });

      if (!response.ok) {
        const status = response.status;
        
        // Handle Rate Limits - Retry
        if (status === 429) {
          console.warn(`Rate limit hit (Attempt ${i + 1}/${MAX_RETRIES}). Retrying...`);
          await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1))); // Exponential backoff
          continue;
        }

        // Handle Invalid Key - No Retry
        if (status === 401) {
          localStorage.removeItem('groq_api_key');
          throw new Error("INVALID_KEY");
        }
        
        // Other errors
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `API Error: ${status}`);
      }

      const data = await response.json();
      return data.choices[0]?.message?.content || "";

    } catch (error: any) {
      lastError = error;
      
      // If network error (Failed to fetch), retry
      if (error.message === 'Failed to fetch' || error.name === 'TypeError') {
        if (i < MAX_RETRIES - 1) {
             console.warn(`Network error (Attempt ${i + 1}/${MAX_RETRIES}). Retrying...`);
             await new Promise(resolve => setTimeout(resolve, 1000));
             continue;
        }
        throw new Error("Network Error: Could not connect to AI service. Please check your internet.");
      }

      // If it's a logic error (INVALID_KEY), stop retrying
      if (error.message === 'INVALID_KEY' || error.message.includes('API Key')) {
          throw error;
      }
      
      // For other API errors (500s etc), retry a bit?
      if (i < MAX_RETRIES - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
      }
    }
  }

  throw lastError || new Error("Unknown error occurred during API call");
}

/**
 * AGENT 1: OBSERVER (The Brain & Fact Checker)
 */
export const runObserverAgent = async (
  history: Turn[],
  latestUserMessage: string,
  profile: CandidateProfile
): Promise<string> => {
  const currentTurnNum = history.length + 1;

  const systemInstruction = `
    ВЫ - АГЕНТ №1: НАБЛЮДАТЕЛЬ (OBSERVER).
    Ваша роль: "Скрытая рефлексия" и проверка фактов. Вы пишете только мысли, которые попадут в лог.
    
    Кандидат: ${profile.name} (${profile.grade} ${profile.position}).

    ЗАДАЧИ ПРОВЕРКИ (DYNAMIC TESTING):
    1. ПРОВЕРКА ФАКТОВ (Hallucination): Если кандидат использует вымышленные термины.
    2. ПОИСК ПРОТИВОРЕЧИЙ: Если кандидат противоречит своим прошлым ответам.
    3. ROLE REVERSAL: Если кандидат перехватывает инициативу и задает вопрос — дай инструкцию Интервьюеру.
    
    ФОРМАТ ВЫВОДА (Plain Text):
    Дай четкую инструкцию Интервьюеру. Без markdown, без лишних слов.
  `;

  const contextStr = history.map(t => 
    `Интервьюер: ${t.agent_visible_message}\nКандидат: ${t.user_message}`
  ).join('\n\n');

  const messages = [
    { role: "system", content: systemInstruction },
    { role: "user", content: `ИСТОРИЯ ДИАЛОГА:\n${contextStr}\n\nТЕКУЩИЙ ХОД: #${currentTurnNum}\nОТВЕТ КАНДИДАТА: "${latestUserMessage}"\n\nДай инструкцию для Интервьюера.` }
  ];

  return await callGroq(messages, 0.2);
};

/**
 * AGENT 2: INTERVIEWER (The Voice)
 */
export const runInterviewerAgent = async (
  history: Turn[],
  latestUserMessage: string,
  observerThought: string,
  profile: CandidateProfile
): Promise<{ thought: string; message: string }> => {
  
  const systemInstruction = `
    ВЫ - АГЕНТ №2: ИНТЕРВЬЮЕР (INTERVIEWER).
    Ваша роль: Ведение технического интервью.
    
    ВХОДНЫЕ ДАННЫЕ:
    - Инструкция от Наблюдателя (Observer): Ей нужно следовать БЕСПРЕКОСЛОВНО.
    
    ФОРМАТ ВЫВОДА (JSON):
    {
      "thought": "ваши мысли",
      "message": "текст ответа кандидату"
    }
  `;

  const contextStr = history.map(t => 
    `Я (Интервьюер): ${t.agent_visible_message}\nКандидат: ${t.user_message}`
  ).join('\n\n');

  const messages = [
    { role: "system", content: systemInstruction },
    { role: "user", content: `ИСТОРИЯ:\n${contextStr}\n\nКАНДИДАТ: "${latestUserMessage}"\n\n>>> ИНСТРУКЦИЯ ОТ НАБЛЮДАТЕЛЯ: ${observerThought}\n\nСгенерируй JSON ответ.` }
  ];

  const responseText = await callGroq(messages, 0.6, true);

  try {
    const parsed = JSON.parse(responseText);
    return {
      thought: parsed.thought || "Thinking...",
      message: parsed.message || "..."
    };
  } catch (e) {
    console.warn("Failed to parse JSON from Interviewer", responseText);
    return {
      thought: "Parsing error",
      message: responseText
    };
  }
};

/**
 * Initial Greeting
 */
export const generateGreeting = async (profile: CandidateProfile): Promise<string> => {
  const messages = [
    { role: "system", content: `Ты - технический интервьюер. Кандидат: ${profile.name}, ${profile.position}. Опыт: ${profile.experience}.` },
    { role: "user", content: "Поздоровайся и задай первый вопрос по его опыту. Кратко." }
  ];
  return await callGroq(messages, 0.7);
};

/**
 * AGENT 3: HIRING MANAGER (The Judge)
 */
export const generateFeedback = async (
  history: Turn[],
  profile: CandidateProfile
): Promise<FeedbackData> => {
  const historyText = history.map(t => 
    `Ход ${t.turn_id}:
    Интервьюер: ${t.agent_visible_message}
    Кандидат: ${t.user_message}
    Логи агентов: ${t.internal_thoughts}`
  ).join('\n---\n');

  const systemInstruction = `
    ВЫ - НАНИМАЮЩИЙ МЕНЕДЖЕР.
    Изучи логи интервью и прими решение.
    Верни JSON с полями: grade, hiringRecommendation (Hire/No Hire/Strong Hire), confidenceScore (number), confirmedSkills (array), knowledgeGaps (array of {topic, correctAnswer}), softSkills ({clarity, honesty, engagement}), roadmap (array).
  `;

  const messages = [
    { role: "system", content: systemInstruction },
    { role: "user", content: `ЛОГИ:\n${historyText}\n\nСформируй JSON отчет для кандидата ${profile.name} (${profile.grade}).` }
  ];

  const responseText = await callGroq(messages, 0.4, true);

  try {
    return JSON.parse(responseText) as FeedbackData;
  } catch (e) {
    console.error("JSON Parse Error in Feedback", e);
    throw new Error("Failed to generate feedback report");
  }
};