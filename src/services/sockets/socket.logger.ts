import { getActiveScreen } from '@/utils/logger';

/**
 * Development-only socket logger.
 *
 * One compact block per event, aligned for fast scanning:
 *
 *   [SOCKET] → send  message:send         socket-12  13:53:27.152  +4.3s
 *            screen  /chat/cmxcda5fw...
 *            payload {"content":"Hey","toUserId":"cmxcda5fw..."}
 *   [SOCKET] ✔ ack   message:send         socket-12  13:53:27.230  +4.3s  (78ms)
 *            response {"success":true,"data":{}}
 *
 * Directions:
 * - `→ send` client emit
 * - `← recv` server push
 * - `✔ ack`  server acknowledgement (`✖` when it failed)
 * - `● conn` connection lifecycle
 *
 * An ACK reuses the request id of its send and appends the round-trip time, so
 * a request and its response read as one transaction. Secrets are redacted and
 * payloads are depth/length limited so Metro does not collapse them into
 * `[[Object]]`.
 */

const IS_SOCKET_LOGGING_ENABLED = __DEV__;

const SENSITIVE_KEY_PATTERN =
  /password|passwd|otp|token|secret|authorization|apikey|api_key/i;

const MAX_DEPTH = 4;
const MAX_ARRAY_ITEMS = 6;
const MAX_STRING_LENGTH = 200;
const MAX_INLINE_LENGTH = 110;
const MAX_EVENT_LENGTH = 22;

const BLOCK_PREFIX = ' '.repeat('[SOCKET] '.length);
const LABEL_WIDTH = 8;
const BODY_INDENT = ' '.repeat(BLOCK_PREFIX.length + LABEL_WIDTH + 1);

export type SocketDirection = 'OUTGOING' | 'INCOMING' | 'ACK' | 'CONNECTION';

export interface SocketLogHandle {
  /** Id shared by an outgoing event and the acknowledgement it receives. */
  id: string;
  startedAt: number;
}

export interface SocketLogMeta {
  /** Request id from the matching OUTGOING log, used to pair the ACK. */
  requestId?: string;
  /** Round-trip time in milliseconds measured by the caller. */
  durationMs?: number;
}

const DIRECTION_STYLE: Record<
  SocketDirection,
  { mark: string; label: string }
> = {
  OUTGOING: { mark: '→', label: 'send' },
  INCOMING: { mark: '←', label: 'recv' },
  ACK: { mark: '✔', label: 'ack' },
  CONNECTION: { mark: '●', label: 'conn' },
};

let eventCounter = 0;
let connectionOpenedAt: number | null = null;

const pad2 = (value: number): string => String(value).padStart(2, '0');

function formatClock(timestamp: number): string {
  const date = new Date(timestamp);
  const milliseconds = String(date.getMilliseconds()).padStart(3, '0');

  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(
    date.getSeconds(),
  )}.${milliseconds}`;
}

function formatDuration(milliseconds: number): string {
  if (milliseconds < 1000) return `${Math.max(0, Math.round(milliseconds))}ms`;
  if (milliseconds < 60_000) return `${(milliseconds / 1000).toFixed(1)}s`;

  return `${Math.floor(milliseconds / 60_000)}m ${Math.round(
    (milliseconds % 60_000) / 1000,
  )}s`;
}

/** Mask credentials before anything reaches the log. */
function redact(value: unknown, key?: string): unknown {
  if (key && SENSITIVE_KEY_PATTERN.test(key)) return '[REDACTED]';
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Error) {
    return { name: value.name, message: value.message };
  }
  if (Array.isArray(value)) return value.map((item) => redact(item));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(
        ([childKey, child]) => [childKey, redact(child, childKey)],
      ),
    );
  }

  return value;
}

/** Keep long payloads scannable; the shape stays readable without expanding. */
function truncate(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') {
    return value.length > MAX_STRING_LENGTH
      ? `${value.slice(0, MAX_STRING_LENGTH)}…`
      : value;
  }
  if (Array.isArray(value)) {
    if (depth >= MAX_DEPTH) return `[Array(${value.length})]`;
    const items = value
      .slice(0, MAX_ARRAY_ITEMS)
      .map((item) => truncate(item, depth + 1));
    if (value.length > MAX_ARRAY_ITEMS) {
      items.push(`… ${value.length - MAX_ARRAY_ITEMS} more`);
    }

    return items;
  }
  if (value && typeof value === 'object') {
    if (depth >= MAX_DEPTH) return '[Object]';

    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(
        ([childKey, child]) => [childKey, truncate(child, depth + 1)],
      ),
    );
  }

  return value;
}

/** Inline short bodies, pretty-print longer ones so nothing becomes `[[Object]]`. */
function formatBody(value: unknown): string | null {
  if (value === undefined || value === null) return null;

  try {
    const cleaned = truncate(redact(value));
    const inline = JSON.stringify(cleaned) ?? String(cleaned);

    return inline.length <= MAX_INLINE_LENGTH
      ? inline
      : JSON.stringify(cleaned, null, 2) ?? inline;
  } catch {
    return String(value);
  }
}

function pushRow(rows: string[], label: string, value: string): void {
  const [firstLine, ...rest] = value.split('\n');
  rows.push(`${BLOCK_PREFIX}${label.padEnd(LABEL_WIDTH)} ${firstLine}`);
  rest.forEach((line) => rows.push(`${BODY_INDENT}${line}`));
}

export function logSocketEvent(
  direction: SocketDirection,
  event: string,
  payload?: unknown,
  meta: SocketLogMeta = {},
): SocketLogHandle {
  const timestamp = Date.now();

  if (!IS_SOCKET_LOGGING_ENABLED) {
    return { id: meta.requestId ?? '', startedAt: timestamp };
  }

  const isAck = direction === 'ACK';
  const id =
    isAck && meta.requestId ? meta.requestId : `socket-${++eventCounter}`;
  const eventLabel =
    event.length > MAX_EVENT_LENGTH
      ? `${event.slice(0, MAX_EVENT_LENGTH - 1)}…`
      : event;

  const elapsedSinceConnect =
    direction !== 'CONNECTION' && connectionOpenedAt !== null
      ? `  +${formatDuration(timestamp - connectionOpenedAt)}`
      : '';
  const roundTrip =
    meta.durationMs === undefined
      ? ''
      : `  (${formatDuration(meta.durationMs)})`;
  const sessionDuration =
    direction === 'CONNECTION' &&
    event === 'disconnect' &&
    connectionOpenedAt !== null
      ? `  (session ${formatDuration(timestamp - connectionOpenedAt)})`
      : '';

  const failed =
    isAck &&
    payload !== null &&
    typeof payload === 'object' &&
    (payload as { success?: unknown }).success === false;
  const style = DIRECTION_STYLE[direction];

  if (direction === 'CONNECTION') {
    if (event === 'connect') connectionOpenedAt = timestamp;
    else if (event === 'disconnect' || event === 'connect_error') {
      connectionOpenedAt = null;
    }
  }

  const rows = [
    `[SOCKET] ${failed ? '✖' : style.mark} ${style.label.padEnd(
      4,
    )} ${eventLabel.padEnd(MAX_EVENT_LENGTH)} ${id.padEnd(9)} ${formatClock(
      timestamp,
    )}${elapsedSinceConnect}${sessionDuration}${roundTrip}`,
  ];

  pushRow(rows, 'screen', getActiveScreen());

  const body = formatBody(payload);
  if (body !== null) pushRow(rows, isAck ? 'response' : 'payload', body);

  console.log(rows.join('\n'));

  return { id, startedAt: timestamp };
}
