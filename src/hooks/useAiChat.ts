import { useCallback, useRef, useState } from 'react';
import { FlatList } from 'react-native';

import {
  aiChatApi,
  type AiLanguage,
  type AiNextQuestionResponse,
  type AiQuestion,
  type AiQuestionsProgress,
} from '@/api/aiChat';

export type AiMessageRole = 'ai' | 'user' | 'system';

export interface AiChatMessage {
  id: string;
  role: AiMessageRole;
  text: string;
}

interface UseAiChatReturn {
  messages: AiChatMessage[];
  listRef: React.RefObject<FlatList<AiChatMessage> | null>;
  sessionId: string | null;
  currentQuestion: AiQuestion | null;
  progress: AiQuestionsProgress | null;
  isComplete: boolean;
  isTyping: boolean;
  isBusy: boolean;
  startSession: (language?: AiLanguage) => Promise<void>;
  submitAnswer: (value: string, label?: string) => Promise<void>;
  skipQuestion: () => Promise<void>;
}

function makeId() {
  return `${Date.now()}-${Math.random()}`;
}

export function useAiChat(): UseAiChatReturn {
  const listRef = useRef<FlatList<AiChatMessage> | null>(null);

  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<AiQuestion | null>(null);
  const [progress, setProgress] = useState<AiQuestionsProgress | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  // Refs so async callbacks never read stale state
  const sessionIdRef = useRef<string | null>(null);
  const currentQuestionRef = useRef<AiQuestion | null>(null);
  // Prevents React StrictMode double-effect from starting two sessions
  const hasStartedRef = useRef(false);

  const addMsg = useCallback((role: AiMessageRole, text: string) => {
    setMessages((prev) => [...prev, { id: makeId(), role, text }]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  const handleNextResponse = useCallback(
    (res: AiNextQuestionResponse) => {
      if (res.message) addMsg('ai', res.message);
      if (res.progress) setProgress(res.progress);

      // API uses "completed" (boolean) to signal all questions are done
      if (res.completed || !res.question) {
        setCurrentQuestion(null);
        currentQuestionRef.current = null;
        setIsComplete(true);
        addMsg(
          'ai',
          "Amazing! 🎉 Your profile assessment is complete. I'm putting together your personalised experience now — tap Continue to explore Restart Matrimony!",
        );
        return;
      }

      setCurrentQuestion(res.question);
      currentQuestionRef.current = res.question;
      // API field is "label", not "text"
      addMsg('ai', res.question.label);
      if (res.question.hint) addMsg('system', res.question.hint);
    },
    [addMsg],
  );

  const startSession = useCallback(
    async (language: AiLanguage = 'english') => {
      // Guard against StrictMode double-invoke or accidental re-call
      if (hasStartedRef.current) return;
      hasStartedRef.current = true;

      setIsTyping(true);
      try {
        const hello = await aiChatApi.hello(language);
        setSessionId(hello.sessionId);
        sessionIdRef.current = hello.sessionId;
        setIsTyping(false);
        addMsg('ai', hello.message);

        // Brief pause before first question feels natural
        await new Promise<void>((resolve) => setTimeout(resolve, 1200));

        setIsTyping(true);
        const next = await aiChatApi.nextQuestion(hello.sessionId, language);
        setIsTyping(false);
        handleNextResponse(next);
      } catch (err) {
        hasStartedRef.current = false; // allow retry on error
        setIsTyping(false);
        throw err;
      }
    },
    [addMsg, handleNextResponse],
  );

  const submitAnswer = useCallback(
    async (value: string, label?: string) => {
      const sid = sessionIdRef.current;
      const question = currentQuestionRef.current;
      if (!sid || !question || isBusy) return;

      setIsBusy(true);
      addMsg('user', label ?? value);
      setCurrentQuestion(null);
      currentQuestionRef.current = null;

      setIsTyping(true);
      try {
        const next = await aiChatApi.nextQuestion(sid, 'english', {
          questionKey: question.key,
          value,
        });
        setIsTyping(false);
        handleNextResponse(next);
      } catch {
        setIsTyping(false);
      } finally {
        setIsBusy(false);
      }
    },
    [addMsg, handleNextResponse, isBusy],
  );

  const skipQuestion = useCallback(async () => {
    const sid = sessionIdRef.current;
    const question = currentQuestionRef.current;
    if (!sid || !question || isBusy) return;

    setIsBusy(true);
    addMsg('system', 'Question skipped');
    setCurrentQuestion(null);
    currentQuestionRef.current = null;

    setIsTyping(true);
    try {
      const next = await aiChatApi.skipQuestion(sid, question.key, 'english');
      setIsTyping(false);
      handleNextResponse(next);
    } catch {
      setIsTyping(false);
    } finally {
      setIsBusy(false);
    }
  }, [addMsg, handleNextResponse, isBusy]);

  return {
    messages,
    listRef,
    sessionId,
    currentQuestion,
    progress,
    isComplete,
    isTyping,
    isBusy,
    startSession,
    submitAnswer,
    skipQuestion,
  };
}
