import type { Pool, PoolClient } from "pg";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/db/pool", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/db/pool")>();
  return { ...actual, getPool: vi.fn() };
});

import { getPool } from "@/server/db/pool";

import { SettingsStorageNotReadyError } from "./errors";
import {
  getSettingsRecords,
  isSettingsStorageReady,
  updateSettingsNotifications,
  updateSettingsPreferences,
  updateSettingsProfile,
} from "./repository";

const getPoolMock = vi.mocked(getPool);
const query = vi.fn();
const release = vi.fn();
const connect = vi.fn();
const client = { query, release } as unknown as PoolClient;

const readyGuard = {
  protected_tables: 3,
  safe_role: 1,
  granted_tables: 3,
  total_policies: 3,
  valid_policies: 3,
};

beforeEach(() => {
  vi.clearAllMocks();
  connect.mockResolvedValue(client);
  getPoolMock.mockReturnValue({ connect } as unknown as Pool);
});

describe("settings repository", () => {
  it("sets transaction-local identity and returns default records when rows are absent", async () => {
    query.mockImplementation(async (sql: string) => {
      if (sql.includes("AS protected_tables")) return { rows: [readyGuard] };
      if (sql.includes("SELECT set_config")) return { rows: [] };
      if (sql.includes("FROM public.user_profiles")) return { rows: [] };
      if (sql.includes("FROM public.user_preferences")) return { rows: [] };
      if (sql.includes("FROM public.user_notification_preferences")) return { rows: [] };
      return { rows: [] };
    });

    await expect(getSettingsRecords("user-1")).resolves.toEqual({
      profile: null,
      preferences: null,
      notifications: null,
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("set_config('app.user_id', $1, true)"),
      ["user-1"],
    );
    expect(query).toHaveBeenCalledWith("COMMIT");
    expect(release).toHaveBeenCalledWith();
  });

  it("fails closed when RLS, policies, or the three tables are not ready", async () => {
    query.mockImplementation(async (sql: string) => {
      if (sql.includes("AS protected_tables")) {
        return { rows: [{ ...readyGuard, valid_policies: 2 }] };
      }
      return { rows: [] };
    });

    await expect(getSettingsRecords("user-1")).rejects.toBeInstanceOf(SettingsStorageNotReadyError);
    expect(query).toHaveBeenCalledWith("ROLLBACK");
    expect(query).not.toHaveBeenCalledWith(expect.stringContaining("FROM public.user_profiles"));
    expect(release).toHaveBeenCalledWith();
  });

  it("rejects any guard dimension that is incomplete or widened", () => {
    expect(isSettingsStorageReady(readyGuard)).toBe(true);
    expect(isSettingsStorageReady(undefined)).toBe(false);
    expect(isSettingsStorageReady({ ...readyGuard, protected_tables: 2 })).toBe(false);
    expect(isSettingsStorageReady({ ...readyGuard, safe_role: 0 })).toBe(false);
    expect(isSettingsStorageReady({ ...readyGuard, granted_tables: 2 })).toBe(false);
    // An extra policy means total > 3 even if the three expected ones are valid.
    expect(isSettingsStorageReady({ ...readyGuard, total_policies: 4, valid_policies: 4 })).toBe(
      false,
    );
    expect(isSettingsStorageReady({ ...readyGuard, valid_policies: 2 })).toBe(false);
  });

  it("upserts profile fields with the session id and converts an empty avatar to null", async () => {
    query.mockImplementation(async (sql: string) => {
      if (sql.includes("AS protected_tables")) return { rows: [readyGuard] };
      if (sql.includes("INSERT INTO public.user_profiles")) {
        return { rows: [{ user_id: "user-1" }] };
      }
      if (sql.includes("FROM public.user_profiles")) {
        return {
          rows: [
            {
              user_id: "user-1",
              avatar_url: null,
              bio: "Explorer",
              platforms: ["pc"],
              favorite_genres: ["rpg"],
            },
          ],
        };
      }
      if (sql.includes("FROM public.user_preferences")) return { rows: [] };
      if (sql.includes("FROM public.user_notification_preferences")) return { rows: [] };
      return { rows: [] };
    });

    await updateSettingsProfile("user-1", {
      avatarUrl: "",
      bio: "Explorer",
      platforms: ["pc"],
      favoriteGenres: ["rpg"],
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO public.user_profiles"),
      ["user-1", null, "Explorer", ["pc"], ["rpg"]],
    );
    expect(query).toHaveBeenCalledWith("COMMIT");
  });

  it("upserts preferences with the session id", async () => {
    query.mockImplementation(async (sql: string) => {
      if (sql.includes("AS protected_tables")) return { rows: [readyGuard] };
      if (sql.includes("INSERT INTO public.user_preferences")) {
        return { rows: [{ user_id: "user-1" }] };
      }
      if (sql.includes("FROM public.user_preferences")) {
        return {
          rows: [
            {
              user_id: "user-1",
              language: "de",
              theme: "system",
              reduce_motion: true,
            },
          ],
        };
      }
      return { rows: [] };
    });

    await updateSettingsPreferences("user-1", {
      language: "de",
      theme: "system",
      reduceMotion: true,
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO public.user_preferences"),
      ["user-1", "de", "system", true],
    );
    expect(query).toHaveBeenCalledWith("COMMIT");
  });

  it("upserts notification preferences with the session id", async () => {
    query.mockImplementation(async (sql: string) => {
      if (sql.includes("AS protected_tables")) return { rows: [readyGuard] };
      if (sql.includes("INSERT INTO public.user_notification_preferences")) {
        return { rows: [{ user_id: "user-1" }] };
      }
      if (sql.includes("FROM public.user_notification_preferences")) {
        return {
          rows: [
            {
              user_id: "user-1",
              product_updates: false,
              weekly_report: true,
              coaching_reminders: false,
            },
          ],
        };
      }
      return { rows: [] };
    });

    await updateSettingsNotifications("user-1", {
      productUpdates: false,
      weeklyReport: true,
      coachingReminders: false,
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO public.user_notification_preferences"),
      ["user-1", false, true, false],
    );
    expect(query).toHaveBeenCalledWith("COMMIT");
  });

  it("maps an RLS permission failure to storage-not-ready without leaking SQL", async () => {
    query.mockImplementation(async (sql: string) => {
      if (sql.includes("AS protected_tables")) return { rows: [readyGuard] };
      if (sql.includes("FROM public.user_profiles")) {
        throw Object.assign(new Error("permission denied for table user_profiles"), {
          code: "42501",
        });
      }
      return { rows: [] };
    });

    await expect(getSettingsRecords("user-1")).rejects.toBeInstanceOf(SettingsStorageNotReadyError);
    expect(query).toHaveBeenCalledWith("ROLLBACK");
  });
});
