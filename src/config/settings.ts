import type { GameGenre, GamePlatform } from "@/types/game";
import type { SettingsLanguage, SettingsTheme } from "@/types/settings";

export const settingsPlatformOptions = [
  { value: "pc", label: "PC" },
  { value: "playstation", label: "PlayStation" },
  { value: "xbox", label: "Xbox" },
  { value: "switch", label: "Nintendo Switch" },
  { value: "mobile", label: "Mobile" },
] as const;

export type SettingsPlatformOption = (typeof settingsPlatformOptions)[number]["value"];

export const settingsGenreOptions: ReadonlyArray<{ value: GameGenre; label: string }> = [
  { value: "action", label: "Action" },
  { value: "adventure", label: "Adventure" },
  { value: "rpg", label: "RPG" },
  { value: "shooter", label: "Shooter" },
  { value: "strategy", label: "Strategy" },
  { value: "sports", label: "Sports" },
  { value: "racing", label: "Racing" },
  { value: "simulation", label: "Simulation" },
  { value: "horror", label: "Horror" },
  { value: "puzzle", label: "Puzzle" },
  { value: "mmo", label: "MMO" },
  { value: "indie", label: "Indie" },
  { value: "survival", label: "Survival" },
  { value: "open-world", label: "Open world" },
  { value: "multiplayer", label: "Multiplayer" },
  { value: "other", label: "Other" },
];

export const settingsLanguageOptions: ReadonlyArray<{ value: SettingsLanguage; label: string }> = [
  { value: "en", label: "English" },
  { value: "de", label: "Deutsch" },
];

export const settingsThemeOptions: ReadonlyArray<{ value: SettingsTheme; label: string }> = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
  { value: "system", label: "System" },
];

const MOBILE_PLATFORMS: GamePlatform[] = ["android", "ios"];

export function isSettingsPlatformSelected(
  platforms: GamePlatform[],
  option: SettingsPlatformOption,
) {
  if (option === "mobile") return MOBILE_PLATFORMS.some((platform) => platforms.includes(platform));
  return platforms.includes(option);
}

export function toggleSettingsPlatform(
  platforms: GamePlatform[],
  option: SettingsPlatformOption,
): GamePlatform[] {
  if (option === "mobile") {
    const selected = isSettingsPlatformSelected(platforms, option);
    const withoutMobile = platforms.filter((platform) => !MOBILE_PLATFORMS.includes(platform));
    return selected ? withoutMobile : [...withoutMobile, ...MOBILE_PLATFORMS];
  }

  return platforms.includes(option)
    ? platforms.filter((platform) => platform !== option)
    : [...platforms, option];
}
