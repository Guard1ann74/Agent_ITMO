export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface Turn {
  turn_id: number;
  agent_visible_message: string; // <вопрос_агента>
  user_message: string;          // <ответ_пользователя_на_вопрос_агента>
  internal_thoughts: string;     // [Observer]: ... \n [Interviewer]: ...
}

export interface FeedbackData {
  grade: string;
  hiringRecommendation: string;
  confidenceScore: number;
  confirmedSkills: string[];
  knowledgeGaps: { topic: string; correctAnswer: string }[];
  softSkills: {
    clarity: string;
    honesty: string;
    engagement: string;
  };
  roadmap: string[];
}

export interface InterviewSession {
  participant_name: string; // Ваше ФИО
  turns: Turn[];
  final_feedback?: string; // Строка с фидбеком или сериализованный JSON
}

export interface CandidateProfile {
  name: string;
  position: string;
  grade: 'Junior' | 'Middle' | 'Senior';
  experience: string;
}

export enum InterviewState {
  CONFIG = 'CONFIG',
  ACTIVE = 'ACTIVE',
  GENERATING_FEEDBACK = 'GENERATING_FEEDBACK',
  FINISHED = 'FINISHED'
}