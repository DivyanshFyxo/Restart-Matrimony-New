import { getActiveScreen } from '@/utils/logger';

const SENSITIVE_KEY_PATTERN = /password|passwd|otp|token|secret|authorization|apikey|api_key/i;
let eventCounter = 0;

function redact(value: unknown, key?: string): unknown {
  if (key && SENSITIVE_KEY_PATTERN.test(key)) return '[REDACTED]';
  if (Array.isArray(value)) return value.map((item) => redact(item));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([childKey, child]) => [childKey, redact(child, childKey)]));
  }
  return value;
}

/** Development-only event logger; incoming events are the server's responses. */
export function logSocketEvent(
  direction: 'OUTGOING' | 'INCOMING' | 'ACK' | 'CONNECTION',
  event: string,
  payload?: unknown,
): void {
  if (!__DEV__) return;
  eventCounter += 1;
  console.log('[SOCKET]', {
    id: `socket-${eventCounter}`,
    time: new Date().toISOString(),
    direction,
    screen: getActiveScreen(),
    event,
    ...(direction === 'ACK'
      ? { response: redact(payload) }
      : { payload: redact(payload) }),
  });
}
