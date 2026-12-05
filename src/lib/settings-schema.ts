import { z } from "zod";

const settingsPlatformSchema = z.enum([
  "pc",
  "playstation",
  "xbox",
  "switch",
  "android",
  "ios",
  "cloud",
]);

const settingsGenreSchema = z.enum([
  "action",
  "adventure",
  "rpg",
  "shooter",
  "strategy",
  "sports",
  "racing",
  "simulation",
  "horror",
  "puzzle",
  "mmo",
  "indie",
  "survival",
  "open-world",
  "multiplayer",
  "other",
]);

function hasUniqueValues(values: string[]) {
  return new Set(values).size === values.length;
}

const avatarUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => value === "" || /^https?:\/\/[^\s]+$/i.test(value) || /^\/(?!\/)[^\s]*$/.test(value),
    "Use an http(s) URL or a local path.",
  );

export const settingsProfileSchema = z
  .object({
    avatarUrl: avatarUrlSchema,
    bio: z.string().trim().max(500),
    platforms: z.array(settingsPlatformSchema).max(7).refine(hasUniqueValues, {
      message: "Platforms must be unique.",
    }),
    favoriteGenres: z.array(settingsGenreSchema).max(16).refine(hasUniqueValues, {
      message: "Genres must be unique.",
    }),
  })
  .strict();

export const settingsPreferencesSchema = z
  .object({
    language: z.enum(["en", "de"]),
    theme: z.enum(["dark", "light", "system"]),
    reduceMotion: z.boolean(),
  })
  .strict();

export const settingsNotificationsSchema = z
  .object({
    productUpdates: z.boolean(),
    weeklyReport: z.boolean(),
    coachingReminders: z.boolean(),
  })
  .strict();

export type SettingsProfilePayload = z.infer<typeof settingsProfileSchema>;
export type SettingsPreferencesPayload = z.infer<typeof settingsPreferencesSchema>;
export type SettingsNotificationsPayload = z.infer<typeof settingsNotificationsSchema>;
