import { extractApiData } from '@/api/client/apiResponse';
import { chatbotClient as _chatbotClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';
import { useAuthStore } from '@/store/authStore';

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
  /** Whether the user has completed all questions */
  completed: boolean;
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
  calculatedAt?: string;
}

/**
 * Raw payload of `GET /user/restart-meter/assessment`. The chatbot service
 * returns `overallScore` + a per-dimension percentage breakdown, while older
 * builds of the app expected `percentage` + a flat `dimensions` map.
 */
interface RawRestartMeterAssessment {
  score?: number;
  maxScore?: number;
  percentage?: number;
  overallScore?: number;
  readinessLevel?: string;
  readinessTier?: string;
  dimensions?: Record<string, number>;
  dimensionalBreakdown?: Record<
    string,
    number | { percentage?: number; compatibilityScore?: number }
  >;
  summary?: string;
  insights?: string[];
  calculatedAt?: string;
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function normalizeDimensions(
  raw: RawRestartMeterAssessment,
): Record<string, number> | undefined {
  if (raw.dimensions) return raw.dimensions;
  if (!raw.dimensionalBreakdown) return undefined;

  const dimensions: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw.dimensionalBreakdown)) {
    const pct =
      typeof value === 'number'
        ? value
        : (finiteNumber(value.percentage) ??
          finiteNumber(value.compatibilityScore));
    if (pct !== undefined) dimensions[key] = pct;
  }
  return dimensions;
}

function normalizeAssessment(
  raw: RawRestartMeterAssessment,
): RestartMeterAssessment {
  const percentage =
    finiteNumber(raw.percentage) ?? finiteNumber(raw.overallScore) ?? 0;

  return {
    score: finiteNumber(raw.score) ?? percentage,
    maxScore: finiteNumber(raw.maxScore) ?? 100,
    percentage,
    dimensions: normalizeDimensions(raw),
    summary:
      raw.summary ??
      raw.insights?.filter((line) => Boolean(line)).join('\n\n') ??
      undefined,
    readinessLevel:
      raw.readinessLevel === 'low' ||
      raw.readinessLevel === 'medium' ||
      raw.readinessLevel === 'high'
        ? raw.readinessLevel
        : undefined,
    calculatedAt: raw.calculatedAt,
  };
}

export interface CompatibilityDimension {
  compatibilityScore: number;
  userAScore: number;
  userBScore: number;
  weight: number;
  growthAreas?: string[];
  considerations?: string[];
}

export interface RestartMeterCompatibilityResult {
  userAId: string;
  userBId: string;
  overallScore: number;
  compatibilityTier: string;
  dimensionalBreakdown: Record<string, CompatibilityDimension>;
  calculatedAt?: string;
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
    return normalizeAssessment(
      extractApiData(response.data) as RawRestartMeterAssessment,
    );
  },

  async getRestartMeterScore(): Promise<RestartMeterAssessment> {
    // The score route is POST-only on the chatbot service (GET returns 404).
    // Body userId is the target profile; for the signed-in user's own meter
    // it is their own id (omitted when unknown — the token identifies them).
    const userId = useAuthStore.getState().user?.id;
    const response = await getClient().post<unknown>(API_ENDPOINTS.AI.RESTART_METER_SCORE, {
      ...(userId ? { userId } : {}),
      forceRecompute: false,
      dummyProfiles: false,
    });
    return normalizeAssessment(
      extractApiData(response.data) as RawRestartMeterAssessment,
    );
  },

  /** Compatibility score between the signed-in user and `userId`. */
  async getCompatibilityScore(
    userId: string,
    forceRecompute = false,
  ): Promise<RestartMeterCompatibilityResult> {
    const response = await getClient().post<unknown>(API_ENDPOINTS.AI.RESTART_METER_SCORE, {
      userId,
      forceRecompute,
      dummyProfiles: false,
    });
    return extractApiData(response.data) as RestartMeterCompatibilityResult;
  },

  async getProfileSummary(regenerate = false): Promise<AiProfileSummary> {
    const response = await getClient().post<unknown>(API_ENDPOINTS.AI.PROFILE_SUMMARY, {
      regenerate,
    });
    return extractApiData(response.data) as AiProfileSummary;
  },
};
