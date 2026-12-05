import type { SessionUser } from "@/server/auth/user";
import type { GameGenre, GamePlatform } from "@/types/game";
import type {
  SettingsNotificationsInput,
  SettingsPreferencesInput,
  SettingsProfileInput,
  SettingsSnapshot,
} from "@/types/settings";

import {
  getSettingsRecords,
  updateSettingsNotifications,
  updateSettingsPreferences,
  updateSettingsProfile,
  type SettingsRecords,
} from "./repository";

const DEFAULT_PROFILE = {
  avatarUrl: null,
  bio: "",
  platforms: [],
  favoriteGenres: [],
} satisfies SettingsSnapshot["profile"];

const DEFAULT_PREFERENCES = {
  language: "en",
  theme: "dark",
  reduceMotion: false,
} satisfies SettingsSnapshot["preferences"];

const DEFAULT_NOTIFICATIONS = {
  productUpdates: true,
  weeklyReport: true,
  coachingReminders: true,
} satisfies SettingsSnapshot["notifications"];

function toSnapshot(user: SessionUser, records: SettingsRecords): SettingsSnapshot {
  return {
    identity: {
      displayName: user.displayName,
      email: user.email,
    },
    profile: records.profile
      ? {
          avatarUrl: records.profile.avatar_url,
          bio: records.profile.bio,
          platforms: records.profile.platforms as GamePlatform[],
          favoriteGenres: records.profile.favorite_genres as GameGenre[],
        }
      : { ...DEFAULT_PROFILE },
    preferences: records.preferences
      ? {
          language: records.preferences.language as SettingsSnapshot["preferences"]["language"],
          theme: records.preferences.theme as SettingsSnapshot["preferences"]["theme"],
          reduceMotion: records.preferences.reduce_motion,
        }
      : { ...DEFAULT_PREFERENCES },
    notifications: records.notifications
      ? {
          productUpdates: records.notifications.product_updates,
          weeklyReport: records.notifications.weekly_report,
          coachingReminders: records.notifications.coaching_reminders,
        }
      : { ...DEFAULT_NOTIFICATIONS },
    initialized: {
      profile: records.profile !== null,
      preferences: records.preferences !== null,
      notifications: records.notifications !== null,
    },
  };
}

export async function getSettingsForUser(user: SessionUser) {
  return toSnapshot(user, await getSettingsRecords(user.id));
}

export async function updateProfileForUser(user: SessionUser, input: SettingsProfileInput) {
  return toSnapshot(user, await updateSettingsProfile(user.id, input));
}

export async function updatePreferencesForUser(user: SessionUser, input: SettingsPreferencesInput) {
  return toSnapshot(user, await updateSettingsPreferences(user.id, input));
}

export async function updateNotificationsForUser(
  user: SessionUser,
  input: SettingsNotificationsInput,
) {
  return toSnapshot(user, await updateSettingsNotifications(user.id, input));
}
