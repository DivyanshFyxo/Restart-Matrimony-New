const USER = "/user";
const ADMIN = "/admin";

export const API_ENDPOINTS = {
  AUTH: {
    SEND_OTP: `${USER}/auth/otp/send`,
    VERIFY_OTP: `${USER}/auth/otp/verify`,
    SIGN_UP: `${USER}/auth/sign-up`,
    REFRESH: `${USER}/auth/refresh-token`,
    LOGOUT: `${USER}/auth/logout`,
    SEND_MOBILE_OTP: `${USER}/auth/mobile/send-otp`,
    VERIFY_MOBILE: `${USER}/auth/mobile/verify`,
    EMAIL_SEND_OTP: `${USER}/auth/email/send-otp`,
    EMAIL_VERIFY: `${USER}/auth/email/verify`,
  },

  PASSWORD: {
    CREATE: `${USER}/password`,
    CHANGE: `${USER}/password`,
    FORGOT: `${USER}/password/forgot`,
    RESET: `${USER}/password/reset`,
  },

  DROPDOWNS: {
    BASE: `${USER}/dropdowns`,
  },

  HOME: `${USER}/home`,

  PROFILE: {
    BASE: `${USER}/profile`,
    BY_ID: (id: string) => `${USER}/profile/${id}`,
    PREFERENCES: `${USER}/profile/preferences`,
    SAVED: `${USER}/profile/saved`,
    SAVED_BY_ID: (id: string) => `${USER}/profile/saved/${id}`,
  },

  MATCHES: {
    BASE: `${USER}/matches`,
    SUGGESTIONS: `${USER}/matches/suggestions`,
    BEST: `${USER}/matches/best`,
    RESTART_METER: `${USER}/matches/restart-meter`,
  },

  INTERESTS: {
    BASE: `${USER}/interests`,
    SENT: `${USER}/interests/sent`,
    RECEIVED: `${USER}/interests/received`,
    BY_ID: (id: string) => `${USER}/interests/status/${id}`,
    RESPOND_BY_ID: (id: string) => `${USER}/interests/${id}/respond`,
    WITHDRAW_BY_ID: (id: string) => `${USER}/interests/${id}/withdraw`,
  },

  LIKES: {
    BASE: `${USER}/likes`,
    SENT: `${USER}/likes/sent`,
    RECEIVED: `${USER}/likes/received`,
    BY_ID: (id: string) => `${USER}/likes/status/${id}`,
    UNLIKE_BY_ID: (id: string) => `${USER}/likes/${id}`,
  },

  INTERACTIONS: {
    BASE: `${USER}/interactions`,
    STATS: `${USER}/interactions/stats`,
    TIMELINE: `${USER}/interactions/timeline`,
    MUTUAL_BY_ID: (id: string) => `${USER}/interactions/mutual/${id}`,
    BY_ID: (id: string) => `${USER}/interactions/${id}`,
  },

  CHAT: {
    BASE: `${USER}/chat`,
    CONVERSATIONS: `${USER}/chat/conversations`,
    CONVERSATION_MESSAGES: (conversationId: string) =>
      `${USER}/chat/conversations/${conversationId}/messages`,
    UNREAD_COUNT: `${USER}/chat/unread-count`,
    SEARCH_MESSAGES: `${USER}/chat/messages/search`,
    STATS: `${USER}/chat/stats`,
    SEARCH_PROFILES: `${USER}/chat/search-profiles`,
  },

  NOTIFICATIONS: {
    BASE: `${USER}/notifications`,
    UNREAD_COUNT: `${USER}/notifications/unread-count`,
    MARK_READ_BY_ID: (id: string) => `${USER}/notifications/${id}/read`,
    MARK_ALL_READ: `${USER}/notifications/read-all`,
    PREFERENCES: `${USER}/notifications/preferences`,
    DEVICE_TOKENS: `${USER}/notifications/device-tokens`,
    DEVICE_TOKEN: (token: string) =>
      `${USER}/notifications/device-tokens/${token}`,
  },

  KYC: `${USER}/kyc`,
  KYC_VERIFY_PAN: `${USER}/kyc/verify-pan`,
  UPLOADS: `${USER}/uploads`,

  /** Paths for the separate AI / chatbot service (uses chatbotClient). */
  AI: {
    HELLO: `/chat/hello`,
    QUESTIONS_NEXT: `/questions/next`,
    QUESTIONS_ANSWER: `/questions/answer`,
    QUESTIONS_PROGRESS: `/questions/progress`,
    RESTART_METER_ASSESSMENT: `/restart-meter/assessment`,
    RESTART_METER_SCORE: `/restart-meter/score`,
    PROFILE_SUMMARY: `/profile-summary`,
  },

  ADMIN: {
    AUTH: `${ADMIN}/auth`,
    DASHBOARD: `${ADMIN}/dashboard`,
    USERS: `${ADMIN}/users`,
    MATCHES: `${ADMIN}/matches`,
    KYC: `${ADMIN}/kyc`,
    SUBSCRIPTIONS: `${ADMIN}/subscriptions`,
    NOTIFICATIONS: `${ADMIN}/notifications`,
    SYSTEM_ARTIFACTS: `${ADMIN}/system-artifacts`,
    ADMINS: `${ADMIN}/admins`,
    UPLOADS: `${ADMIN}/uploads`,
  },
} as const;

export const SOCKET_EVENTS = {
  // client -> server
  MESSAGE_SEND: "message:send",
  MESSAGE_EDIT: "message:edit",
  MESSAGE_DELETE: "message:delete",
  MESSAGE_READ: "message:read",
  CONVERSATION_READ: "conversation:read",
  TYPING_START: "typing:start",
  TYPING_STOP: "typing:stop",
  PRESENCE_GET: "presence:get",

  // server -> client
  MESSAGE_NEW: "message:new",
  MESSAGE_EDITED: "message:edited",
  MESSAGE_DELETED: "message:deleted",
  MESSAGE_READ_RECEIPT: "message:read-receipt",
  CONVERSATION_READ_RECEIPT: "conversation:read-receipt",
  TYPING: "typing",
  PRESENCE_UPDATE: "presence:update",
  NOTIFICATION_NEW: "notification:new",
  INTEREST_UPDATE: "interest:update",
};
