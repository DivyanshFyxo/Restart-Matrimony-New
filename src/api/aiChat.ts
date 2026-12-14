import { extractApiData } from '@/api/client/apiResponse';
import { chatbotClient as _chatbotClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';

function getClient() {
  if (!_chatbotClient) throw new Error('AI chatbot service is not configured');
  return _chatbotClient;
}

export type AiLanguage = 'english' | 'hindi';

export interface AiHelloResponse {
  sessionId: string;
  userId: string;
  userName: string;
  message: string;
}

export interface AiQuestionOption {
  value: string;
  label: string;
}

export type AiQuestionType = 'single_select' | 'likert' | 'rating_scale' | 'text';

export interface AiQuestion {
  id?: string;
  key: string;
  /** The question text — API field is "label" */
  label: string;
  /** API field is "inputType" */
  inputType: AiQuestionType;
  options?: AiQuestionOption[];
  description?: string | null;
  hint?: string;
  meta?: Record<string, unknown>;
}

export interface AiQuestionsProgress {
  /** Number of questions answered so far — API field is "answered" */
  answered: number;
  total: number;
  percentage: number;
}

export interface AiNextQuestionResponse {
  sessionId: string;
  question?: AiQuestion | null;
  progress?: AiQuestionsProgress;
  /** API returns "completed" (not isComplete) */
  completed?: boolean;
  message?: string | null;
}

export interface AiAnswer {
  questionKey: string;
  value?: string;
}

export interface RestartMeterAssessment {
  score: number;
  maxScore: number;
  percentage: number;
  dimensions?: Record<string, number>;
  summary?: string;
  readinessLevel?: string;
}

export interface AiProfileSummary {
  summary: string;
  traits?: string[];
  compatibilityNotes?: string;
}

export const aiChatApi = {
  async hello(language: AiLanguage = 'english', sessionId?: string): Promise<AiHelloResponse> {
    const response = await getClient().post<unknown>(API_ENDPOINTS.AI.HELLO, {
      language,
      ...(sessionId ? { sessionId } : {}),
    });
    return extractApiData(response.data) as AiHelloResponse;
  },

  async nextQuestion(
    sessionId: string,
    language: AiLanguage = 'english',
    answer?: AiAnswer,
  ): Promise<AiNextQuestionResponse> {
    const response = await getClient().post<unknown>(API_ENDPOINTS.AI.QUESTIONS_NEXT, {
      sessionId,
      language,
      ...(answer ? { answer } : {}),
    });
    return extractApiData(response.data) as AiNextQuestionResponse;
  },

  async skipQuestion(
    sessionId: string,
    questionKey: string,
    language: AiLanguage = 'english',
  ): Promise<AiNextQuestionResponse> {
    const response = await getClient().post<unknown>(API_ENDPOINTS.AI.QUESTIONS_NEXT, {
      sessionId,
      language,
      skip: true,
      answer: { questionKey },
    });
    return extractApiData(response.data) as AiNextQuestionResponse;
  },

  async getProgress(): Promise<AiQuestionsProgress> {
    const response = await getClient().get<unknown>(API_ENDPOINTS.AI.QUESTIONS_PROGRESS);
    return extractApiData(response.data) as AiQuestionsProgress;
  },

  async getAssessment(force = false): Promise<RestartMeterAssessment> {
    const response = await getClient().get<unknown>(
      `${API_ENDPOINTS.AI.RESTART_METER_ASSESSMENT}?force=${force}`,
    );
    return extractApiData(response.data) as RestartMeterAssessment;
  },

  async getRestartMeterScore(): Promise<RestartMeterAssessment> {
    const response = await getClient().get<unknown>(API_ENDPOINTS.AI.RESTART_METER_SCORE);
    return extractApiData(response.data) as RestartMeterAssessment;
  },

  async getProfileSummary(regenerate = false): Promise<AiProfileSummary> {
    const response = await getClient().post<unknown>(API_ENDPOINTS.AI.PROFILE_SUMMARY, {
      regenerate,
    });
    return extractApiData(response.data) as AiProfileSummary;
  },
};
