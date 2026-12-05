import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";
import type { SettingsSnapshot } from "@/types/settings";

/**
 * Drops every cached query when a session ends. Account-scoped keys already
 * prevent reuse across users; clearing also removes data belonging to the
 * account that is signing out so a later account can never see it.
 */
export function clearAccountCache(queryClient: QueryClient) {
  queryClient.clear();
}

/**
 * Writes a server snapshot into the cache only when that account already has a
 * live query entry. A response that arrives after logout (or after the cache
 * was cleared) must never recreate the previous account's entry.
 */
export function writeSettingsCache(
  queryClient: QueryClient,
  accountId: string,
  settings: SettingsSnapshot,
) {
  const queryKey = queryKeys.settings.byUser(accountId);
  if (queryClient.getQueryState(queryKey)) {
    queryClient.setQueryData(queryKey, settings);
  }
}
