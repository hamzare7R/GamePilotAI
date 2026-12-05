"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { writeSettingsCache } from "@/lib/api/query-cache";
import { queryKeys } from "@/lib/api/query-keys";
import { settingsService } from "@/services/settings.service";
import type {
  SettingsNotificationsInput,
  SettingsPreferencesInput,
  SettingsProfileInput,
  SettingsSnapshot,
} from "@/types/settings";

export function useSettings(accountId: string) {
  return useQuery({
    queryKey: queryKeys.settings.byUser(accountId),
    queryFn: ({ signal }) => settingsService.get(signal),
    staleTime: 30_000,
    retry: 1,
  });
}

/**
 * Cache writes happen inside mutationFn so a save that finishes after the
 * Settings page unmounts still refreshes the account entry, and a save that
 * finishes after logout cannot recreate the removed entry.
 */
function useSettingsMutation<TInput>(
  accountId: string,
  mutationFn: (input: TInput) => Promise<SettingsSnapshot>,
) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.settings.byUser(accountId);

  return useMutation({
    mutationFn: async (input: TInput) => {
      const settings = await mutationFn(input);
      writeSettingsCache(queryClient, accountId, settings);
      return settings;
    },
    onError: () => {
      // A lost response may still mean the write committed. Refetching reconciles
      // the cache with the server instead of guessing.
      if (queryClient.getQueryState(queryKey)) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}

export function useUpdateSettingsProfile(accountId: string) {
  return useSettingsMutation<SettingsProfileInput>(accountId, (input) =>
    settingsService.updateProfile(input),
  );
}

export function useUpdateSettingsPreferences(accountId: string) {
  return useSettingsMutation<SettingsPreferencesInput>(accountId, (input) =>
    settingsService.updatePreferences(input),
  );
}

export function useUpdateSettingsNotifications(accountId: string) {
  return useSettingsMutation<SettingsNotificationsInput>(accountId, (input) =>
    settingsService.updateNotifications(input),
  );
}
