export const endpoints = {
  health: "/health",
  games: {
    list: "/games",
    detail: (gameId: string) => `/games/${encodeURIComponent(gameId)}`,
    similar: (gameId: string) => `/games/${encodeURIComponent(gameId)}/similar`,
  },
  library: {
    list: "/library",
    membership: "/library/ids",
    detail: (entryId: string) => `/library/${encodeURIComponent(entryId)}`,
  },
  player: {
    profile: "/player",
    stats: "/player/stats",
    preferences: "/player/preferences",
  },
  settings: {
    root: "/settings",
    profile: "/settings/profile",
    preferences: "/settings/preferences",
    notifications: "/settings/notifications",
  },
  coach: {
    sessions: "/coach/sessions",
    session: (sessionId: string) => `/coach/sessions/${encodeURIComponent(sessionId)}`,
    messages: (sessionId: string) => `/coach/sessions/${encodeURIComponent(sessionId)}/messages`,
    recommendations: "/coach/recommendations",
  },
} as const;
