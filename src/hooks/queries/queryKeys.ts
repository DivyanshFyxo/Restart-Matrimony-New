/** Central query keys so invalidation/optimistic updates never drift between screens. */
export const queryKeys = {
  home: {
    all: ['home'] as const,
    feed: () => [...queryKeys.home.all, 'feed'] as const,
  },
  profiles: {
    all: ['profiles'] as const,
    favorites: () => [...queryKeys.profiles.all, 'favorites'] as const,
    saved: () => [...queryKeys.profiles.all, 'saved'] as const,
  },
  likes: {
    all: ['likes'] as const,
    sent: (page?: number) => [...queryKeys.likes.all, 'sent', page ?? 1] as const,
  },
  profile: {
    all: ['profile'] as const,
    me: () => [...queryKeys.profile.all, 'me'] as const,
    byId: (id: string) => [...queryKeys.profile.all, 'by-id', id] as const,
    preferences: () => [...queryKeys.profile.all, 'preferences'] as const,
  },
  matches: {
    all: ['matches'] as const,
    list: (page?: number) => [...queryKeys.matches.all, 'list', page ?? 1] as const,
    suggestions: (page?: number) => [...queryKeys.matches.all, 'suggestions', page ?? 1] as const,
    best: () => [...queryKeys.matches.all, 'best'] as const,
    restartMeter: () => [...queryKeys.matches.all, 'restart-meter'] as const,
    assessmentProgress: () =>
      [...queryKeys.matches.all, 'assessment-progress'] as const,
  },
  chat: {
    all: ['chat'] as const,
    conversations: () => [...queryKeys.chat.all, 'conversations'] as const,
    messages: (conversationId: string) => [...queryKeys.chat.all, 'messages', conversationId] as const,
    unreadCount: () => [...queryKeys.chat.all, 'unread-count'] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    list: (page = 1, limit = 20, unreadOnly = false) => [...queryKeys.notifications.all, 'list', page, limit, unreadOnly] as const,
    unreadCount: () => [...queryKeys.notifications.all, 'unread-count'] as const,
  },
  interactions: {
    all: ['interactions'] as const,
    stats: () => [...queryKeys.interactions.all, 'stats'] as const,
  },
  interests: {
    all: ['interests'] as const,
    sent: (page?: number) => [...queryKeys.interests.all, 'sent', page ?? 1] as const,
    received: (page?: number) => [...queryKeys.interests.all, 'received', page ?? 1] as const,
    status: (userId: string) => [...queryKeys.interests.all, 'status', userId] as const,
  },
  compatibility: {
    all: ['compatibility'] as const,
    byUser: (userId: string) => ['compatibility', userId] as const,
  },
};
