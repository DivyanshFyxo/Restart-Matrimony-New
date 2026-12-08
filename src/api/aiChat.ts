import { extractApiData } from '@/api/client/apiResponse';
import { chatbotClient as _chatbotClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';

function getClient() {
    if (!_chatbotClient) throw new Error('AI chatbot service is not configured');
    return _chatbotClient;
}

export interface AiChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

export interface AiQuestion {
    id: string;
    text: string;
    type: 'text' | 'choice' | 'multiChoice';
    options?: string[];
    category?: string;
}

export interface AiQuestionsProgress {
    completed: number;
    total: number;
    percentage: number;
    isComplete?: boolean;
}

export interface RestartMeterScore {
    score: number;
    maxScore: number;
    percentage: number;
    dimensions?: Record<string, number>;
    summary?: string;
}

export interface ProfileSummaryResult {
    summary: string;
    traits?: string[];
    compatibilityNotes?: string;
}

export const aiChatApi = {
    async hello(): Promise<{ message: string }> {
        const response = await getClient().post<unknown>(API_ENDPOINTS.AI.HELLO);
        return extractApiData(response.data) as { message: string };
    },

    async getNextQuestion(): Promise<AiQuestion | null> {
        const response = await getClient().get<unknown>(API_ENDPOINTS.AI.QUESTIONS_NEXT);
        return extractApiData(response.data) as AiQuestion | null;
    },

    async answerQuestion(questionId: string, answer: string | string[]): Promise<void> {
        await getClient().post(API_ENDPOINTS.AI.QUESTIONS_ANSWER, { questionId, answer });
    },

    async getQuestionsProgress(): Promise<AiQuestionsProgress> {
        const response = await getClient().get<unknown>(API_ENDPOINTS.AI.QUESTIONS_PROGRESS);
        return extractApiData(response.data) as AiQuestionsProgress;
    },

    async submitRestartMeterAssessment(
        answers: Record<string, unknown>,
    ): Promise<{ assessmentId: string }> {
        const response = await getClient().post<unknown>(
            API_ENDPOINTS.AI.RESTART_METER_ASSESSMENT,
            { answers },
        );
        return extractApiData(response.data) as { assessmentId: string };
    },

    async getRestartMeterScore(): Promise<RestartMeterScore> {
        const response = await getClient().get<unknown>(API_ENDPOINTS.AI.RESTART_METER_SCORE);
        return extractApiData(response.data) as RestartMeterScore;
    },

    async getProfileSummary(): Promise<ProfileSummaryResult> {
        const response = await getClient().get<unknown>(API_ENDPOINTS.AI.PROFILE_SUMMARY);
        return extractApiData(response.data) as ProfileSummaryResult;
    },
};
