import type { GameGenre, GamePlatform } from "@/types/game";
import type { NotificationPreferences } from "@/types/user";

export type SettingsTheme = "dark" | "light" | "system";
export type SettingsLanguage = "en" | "de";

export type SettingsProfile = {
  avatarUrl: string | null;
  bio: string;
  platforms: GamePlatform[];
  favoriteGenres: GameGenre[];
};

export type SettingsPreferences = {
  language: SettingsLanguage;
  theme: SettingsTheme;
  reduceMotion: boolean;
};

export type SettingsSnapshot = {
  identity: {
    displayName: string;
    email: string;
  };
  profile: SettingsProfile;
  preferences: SettingsPreferences;
  notifications: NotificationPreferences;
  initialized: {
    profile: boolean;
    preferences: boolean;
    notifications: boolean;
  };
};

export type SettingsProfileInput = {
  avatarUrl: string;
  bio: string;
  platforms: GamePlatform[];
  favoriteGenres: GameGenre[];
};

export type SettingsPreferencesInput = SettingsPreferences;
export type SettingsNotificationsInput = NotificationPreferences;
