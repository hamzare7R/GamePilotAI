import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it } from "vitest";

import type { SettingsSnapshot } from "@/types/settings";

import { clearAccountCache, writeSettingsCache } from "./query-cache";
import { queryKeys } from "./query-keys";

function snapshot(email: string, displayName: string): SettingsSnapshot {
  return {
    identity: { displayName, email },
    profile: { avatarUrl: null, bio: `${displayName} bio`, platforms: ["pc"], favoriteGenres: [] },
    preferences: { language: "en", theme: "dark", reduceMotion: false },
    notifications: { productUpdates: true, weeklyReport: false, coachingReminders: false },
    initialized: { profile: true, preferences: true, notifications: true },
  };
}

const userA = snapshot("a@example.test", "Player A");
const userB = snapshot("b@example.test", "Player B");

describe("settings cache scoping", () => {
  it("derives a distinct key from the verified account id", () => {
    expect(queryKeys.settings.byUser("user-a")).toEqual(["settings", "user-a"]);
    expect(queryKeys.settings.byUser("user-a")).not.toEqual(queryKeys.settings.byUser("user-b"));
  });
});

describe("account switching", () => {
  let client: QueryClient;
  const keyA = queryKeys.settings.byUser("user-a");
  const keyB = queryKeys.settings.byUser("user-b");

  beforeEach(() => {
    client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  });

  it("shows nothing from account A after logout and login as account B", () => {
    // 1. Login as A and load Settings.
    client.setQueryData(keyA, userA);
    expect(client.getQueryData(keyA)).toEqual(userA);

    // 2. Logout clears every account-scoped cache entry immediately.
    clearAccountCache(client);
    expect(client.getQueryData(keyA)).toBeUndefined();
    expect(client.getQueryCache().find({ queryKey: queryKeys.settings.all })).toBeUndefined();

    // 3. Login as B: the page renders only after B is fetched, keyed separately.
    expect(client.getQueryData(keyB)).toBeUndefined();
    client.setQueryData(keyB, userB);
    expect(client.getQueryData(keyB)).toEqual(userB);
    expect(client.getQueryData(keyA)).toBeUndefined();
    expect(client.getQueryCache().findAll({ queryKey: queryKeys.settings.all })).toHaveLength(1);
  });

  it("ignores an in-flight save response that lands after logout", () => {
    client.setQueryData(keyA, userA);
    clearAccountCache(client);

    // The response for the old account must not recreate its cache entry.
    writeSettingsCache(client, "user-a", { ...userA, profile: { ...userA.profile, bio: "late" } });

    expect(client.getQueryData(keyA)).toBeUndefined();
  });

  it("does not leak account A data into account B's entry", () => {
    client.setQueryData(keyB, userB);
    writeSettingsCache(client, "user-a", userA);

    expect(client.getQueryData(keyA)).toBeUndefined();
    expect(client.getQueryData(keyB)).toEqual(userB);
  });

  it("updates an existing entry for the same account", () => {
    client.setQueryData(keyA, userA);
    const updated = { ...userA, profile: { ...userA.profile, bio: "updated" } };

    writeSettingsCache(client, "user-a", updated);

    expect(client.getQueryData(keyA)).toEqual(updated);
  });
});
