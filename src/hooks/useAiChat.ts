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

/** The last answer or skip that did not reach the server. */
export type FailedSend =
  | { kind: 'answer'; value: string; label?: string }
  | { kind: 'skip' };

interface UseAiChatReturn {
  messages: AiChatMessage[];
  listRef: React.RefObject<FlatList<AiChatMessage> | null>;
  sessionId: string | null;
  currentQuestion: AiQuestion | null;
  progress: AiQuestionsProgress | null;
  isComplete: boolean;
  isTyping: boolean;
  isBusy: boolean;
  /** Set when sending failed; the question is back and can be answered again. */
  failedSend: FailedSend | null;
  startSession: (language?: AiLanguage) => Promise<void>;
  /** Resolves to false when the answer could not be sent. */
  submitAnswer: (value: string, label?: string) => Promise<boolean>;
  skipQuestion: () => Promise<void>;
  retryFailedSend: () => Promise<boolean>;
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
  const [failedSend, setFailedSend] = useState<FailedSend | null>(null);

  // Refs so async callbacks never read stale state
  const sessionIdRef = useRef<string | null>(null);
  const currentQuestionRef = useRef<AiQuestion | null>(null);
  // Prevents React StrictMode double-effect from starting two sessions
  const hasStartedRef = useRef(false);

  const addMsg = useCallback((role: AiMessageRole, text: string) => {
    const id = makeId();
    setMessages((prev) => [...prev, { id, role, text }]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    return id;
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
        // On a retry the greeting may already have arrived; don't repeat it.
        let sid = sessionIdRef.current;
        if (!sid) {
          const hello = await aiChatApi.hello(language);
          sid = hello.sessionId;
          setSessionId(sid);
          sessionIdRef.current = sid;
          setIsTyping(false);
          addMsg('ai', hello.message);

          // Brief pause before first question feels natural
          await new Promise<void>((resolve) => setTimeout(resolve, 1200));
          setIsTyping(true);
        }

        const next = await aiChatApi.nextQuestion(sid, language);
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

  /** Sends an answer or skip. On failure the chat goes back to the question. */
  const send = useCallback(
    async (action: FailedSend): Promise<boolean> => {
      const sid = sessionIdRef.current;
      const question = currentQuestionRef.current;
      if (!sid || !question || isBusy) return false;

      setIsBusy(true);
      setFailedSend(null);
      const messageId =
        action.kind === 'answer'
          ? addMsg('user', action.label ?? action.value)
          : addMsg('system', 'Question skipped');
      setCurrentQuestion(null);
      currentQuestionRef.current = null;

      setIsTyping(true);
      try {
        const next =
          action.kind === 'answer'
            ? await aiChatApi.nextQuestion(sid, 'english', {
                questionKey: question.key,
                value: action.value,
              })
            : await aiChatApi.skipQuestion(sid, question.key, 'english');
        setIsTyping(false);
        handleNextResponse(next);
        return true;
      } catch {
        // Take back the unsent message so the chat only shows what was saved.
        setMessages((prev) => prev.filter((msg) => msg.id !== messageId));
        currentQuestionRef.current = question;
        setCurrentQuestion(question);
        setFailedSend(action);
        setIsTyping(false);
        return false;
      } finally {
        setIsBusy(false);
      }
    },
    [addMsg, handleNextResponse, isBusy],
  );

  const submitAnswer = useCallback(
    (value: string, label?: string) => send({ kind: 'answer', value, label }),
    [send],
  );

  const skipQuestion = useCallback(async () => {
    await send({ kind: 'skip' });
  }, [send]);

  const retryFailedSend = useCallback(
    async () => (failedSend ? send(failedSend) : false),
    [failedSend, send],
  );

  return {
    messages,
    listRef,
    sessionId,
    currentQuestion,
    progress,
    isComplete,
    isTyping,
    isBusy,
    failedSend,
    startSession,
    submitAnswer,
    skipQuestion,
    retryFailedSend,
  };
}
