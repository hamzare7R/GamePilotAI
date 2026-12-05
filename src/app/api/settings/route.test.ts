import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/user", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/auth/user")>();
  return { ...actual, findUserBySessionToken: vi.fn() };
});

vi.mock("@/server/settings/service", () => ({
  getSettingsForUser: vi.fn(),
  updateProfileForUser: vi.fn(),
  updatePreferencesForUser: vi.fn(),
  updateNotificationsForUser: vi.fn(),
}));

import { findUserBySessionToken } from "@/server/auth/user";
import { SettingsStorageNotReadyError } from "@/server/settings/errors";
import {
  getSettingsForUser,
  updateNotificationsForUser,
  updatePreferencesForUser,
  updateProfileForUser,
} from "@/server/settings/service";
import type { SettingsSnapshot } from "@/types/settings";

import { GET } from "./route";
import { PUT as PUT_NOTIFICATIONS } from "./notifications/route";
import { PUT as PUT_PROFILE } from "./profile/route";
import { PUT as PUT_PREFERENCES } from "./preferences/route";

const user = { id: "user-1", email: "player@example.com", displayName: "Player" };
const snapshot: SettingsSnapshot = {
  identity: { displayName: "Player", email: "player@example.com" },
  profile: { avatarUrl: null, bio: "", platforms: [], favoriteGenres: [] },
  preferences: { language: "en", theme: "dark", reduceMotion: false },
  notifications: { productUpdates: true, weeklyReport: true, coachingReminders: true },
  initialized: { profile: false, preferences: false, notifications: false },
};

const findUserMock = vi.mocked(findUserBySessionToken);
const getMock = vi.mocked(getSettingsForUser);
const profileMock = vi.mocked(updateProfileForUser);
const preferencesMock = vi.mocked(updatePreferencesForUser);
const notificationsMock = vi.mocked(updateNotificationsForUser);

beforeEach(() => {
  vi.clearAllMocks();
});

function request(
  path: string,
  method: string,
  body?: unknown,
  headers: Record<string, string> = {},
) {
  return new NextRequest(`http://localhost/api/settings${path}`, {
    method,
    headers: { "content-type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe("GET /api/settings", () => {
  it("requires a verified session", async () => {
    const response = await GET(request("", "GET"));
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("UNAUTHORIZED");
    expect(getMock).not.toHaveBeenCalled();
  });

  it("returns no-store settings and applies non-sensitive appearance cookies", async () => {
    findUserMock.mockResolvedValue(user);
    getMock.mockResolvedValue(snapshot);

    const response = await GET(request("", "GET", undefined, { cookie: "gp_session=token" }));
    await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("set-cookie")).toContain("gp_theme=dark");
    expect(getMock).toHaveBeenCalledWith(user);
  });

  it("reports missing or unprotected storage as 503", async () => {
    findUserMock.mockResolvedValue(user);
    getMock.mockRejectedValue(new SettingsStorageNotReadyError());

    const response = await GET(request("", "GET", undefined, { cookie: "gp_session=token" }));
    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe("SETTINGS_STORAGE_NOT_READY");
  });
});

describe("PUT /api/settings/profile", () => {
  it("rejects cross-origin writes before authentication", async () => {
    const response = await PUT_PROFILE(
      request("/profile", "PUT", snapshot.profile, { origin: "https://evil.example" }),
    );
    expect(response.status).toBe(403);
    expect(profileMock).not.toHaveBeenCalled();
  });

  it("rejects a browser-supplied user id", async () => {
    const response = await PUT_PROFILE(
      request("/profile", "PUT", { ...snapshot.profile, userId: "other-user" }),
    );
    expect(response.status).toBe(400);
    expect(profileMock).not.toHaveBeenCalled();
  });

  it("uses only the verified session identity", async () => {
    findUserMock.mockResolvedValue(user);
    profileMock.mockResolvedValue(snapshot);
    const payload = { ...snapshot.profile, avatarUrl: "" };

    const response = await PUT_PROFILE(
      request("/profile", "PUT", payload, { cookie: "gp_session=token" }),
    );

    expect(response.status).toBe(200);
    expect(profileMock).toHaveBeenCalledWith(user, payload);
  });
});

describe("PUT /api/settings/preferences", () => {
  it("persists appearance cookies only after a successful save", async () => {
    findUserMock.mockResolvedValue(user);
    preferencesMock.mockResolvedValue({
      ...snapshot,
      preferences: { language: "de", theme: "system", reduceMotion: true },
    });

    const response = await PUT_PREFERENCES(
      request(
        "/preferences",
        "PUT",
        { language: "de", theme: "system", reduceMotion: true },
        { cookie: "gp_session=token" },
      ),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("gp_theme=system");
    expect(response.headers.get("set-cookie")).toContain("gp_reduce_motion=1");
    expect(preferencesMock).toHaveBeenCalledWith(user, {
      language: "de",
      theme: "system",
      reduceMotion: true,
    });
  });

  it("rejects a browser-supplied user id", async () => {
    const response = await PUT_PREFERENCES(
      request("/preferences", "PUT", { ...snapshot.preferences, userId: "other-user" }),
    );

    expect(response.status).toBe(400);
    expect(preferencesMock).not.toHaveBeenCalled();
  });
});

describe("PUT /api/settings/notifications", () => {
  it("rejects cross-origin writes before authentication", async () => {
    const response = await PUT_NOTIFICATIONS(
      request("/notifications", "PUT", snapshot.notifications, {
        origin: "https://evil.example",
      }),
    );

    expect(response.status).toBe(403);
    expect(notificationsMock).not.toHaveBeenCalled();
  });

  it("rejects a browser-supplied user id", async () => {
    const response = await PUT_NOTIFICATIONS(
      request("/notifications", "PUT", { ...snapshot.notifications, userId: "other-user" }),
    );

    expect(response.status).toBe(400);
    expect(notificationsMock).not.toHaveBeenCalled();
  });

  it("uses only the verified session identity", async () => {
    findUserMock.mockResolvedValue(user);
    notificationsMock.mockResolvedValue(snapshot);
    const payload = {
      productUpdates: false,
      weeklyReport: true,
      coachingReminders: false,
    };

    const response = await PUT_NOTIFICATIONS(
      request("/notifications", "PUT", payload, { cookie: "gp_session=token" }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(notificationsMock).toHaveBeenCalledWith(user, payload);
  });
});
