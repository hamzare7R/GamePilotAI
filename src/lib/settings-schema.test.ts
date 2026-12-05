import { describe, expect, it } from "vitest";

import { isSettingsPlatformSelected, toggleSettingsPlatform } from "@/config/settings";
import {
  settingsNotificationsSchema,
  settingsPreferencesSchema,
  settingsProfileSchema,
} from "@/lib/settings-schema";

const profile = {
  avatarUrl: "https://example.com/avatar.png",
  bio: "Explorer",
  platforms: ["pc", "playstation"],
  favoriteGenres: ["rpg", "adventure"],
};

describe("settings schemas", () => {
  it("accepts valid profile settings", () => {
    expect(settingsProfileSchema.safeParse(profile).success).toBe(true);
  });

  it("rejects a browser-supplied user id", () => {
    expect(settingsProfileSchema.safeParse({ ...profile, userId: "other-user" }).success).toBe(
      false,
    );
  });

  it("rejects unsafe avatar URLs", () => {
    expect(
      settingsProfileSchema.safeParse({ ...profile, avatarUrl: "javascript:alert(1)" }).success,
    ).toBe(false);
    expect(
      settingsProfileSchema.safeParse({ ...profile, avatarUrl: "//example.com/avatar.png" })
        .success,
    ).toBe(false);
  });

  it("rejects duplicate platforms and oversized biographies", () => {
    expect(settingsProfileSchema.safeParse({ ...profile, platforms: ["pc", "pc"] }).success).toBe(
      false,
    );
    expect(settingsProfileSchema.safeParse({ ...profile, bio: "a".repeat(501) }).success).toBe(
      false,
    );
  });

  it("accepts only supported appearance and language values", () => {
    expect(
      settingsPreferencesSchema.safeParse({
        language: "de",
        theme: "system",
        reduceMotion: true,
      }).success,
    ).toBe(true);
    expect(
      settingsPreferencesSchema.safeParse({
        language: "fr",
        theme: "system",
        reduceMotion: false,
      }).success,
    ).toBe(false);
    expect(
      settingsPreferencesSchema.safeParse({
        language: "en",
        theme: "neon",
        reduceMotion: false,
      }).success,
    ).toBe(false);
  });

  it("requires all notification fields and rejects unknown fields", () => {
    expect(
      settingsNotificationsSchema.safeParse({
        productUpdates: true,
        weeklyReport: false,
        coachingReminders: true,
      }).success,
    ).toBe(true);
    expect(
      settingsNotificationsSchema.safeParse({
        productUpdates: true,
        weeklyReport: false,
        coachingReminders: true,
        userId: "other-user",
      }).success,
    ).toBe(false);
  });
});

describe("settings platform controls", () => {
  it("maps the Mobile control to Android and iOS", () => {
    const selected = toggleSettingsPlatform([], "mobile");
    expect(selected).toEqual(["android", "ios"]);
    expect(isSettingsPlatformSelected(selected, "mobile")).toBe(true);
    expect(toggleSettingsPlatform(selected, "mobile")).toEqual([]);
  });

  it("preserves other platforms when toggling Mobile", () => {
    expect(toggleSettingsPlatform(["pc", "android"], "mobile")).toEqual(["pc"]);
  });
});
