import { apiClient } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type {
  SettingsNotificationsInput,
  SettingsPreferencesInput,
  SettingsProfileInput,
  SettingsSnapshot,
} from "@/types/settings";

export const settingsService = {
  get(signal?: AbortSignal) {
    return apiClient.get<SettingsSnapshot>(endpoints.settings.root, { signal });
  },

  updateProfile(input: SettingsProfileInput) {
    return apiClient.put<SettingsSnapshot>(endpoints.settings.profile, input);
  },

  updatePreferences(input: SettingsPreferencesInput) {
    return apiClient.put<SettingsSnapshot>(endpoints.settings.preferences, input);
  },

  updateNotifications(input: SettingsNotificationsInput) {
    return apiClient.put<SettingsSnapshot>(endpoints.settings.notifications, input);
  },
};
