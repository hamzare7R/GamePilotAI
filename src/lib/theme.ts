import type { SettingsPreferences, SettingsTheme } from "@/types/settings";

const THEME_COOKIE = "gp_theme";
const LANGUAGE_COOKIE = "gp_language";
const REDUCE_MOTION_COOKIE = "gp_reduce_motion";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const THEME_BOOTSTRAP_SCRIPT = `
(function () {
  try {
    var themeMatch = document.cookie.match(/(?:^|; )gp_theme=(dark|light|system)(?:;|$)/);
    var theme = themeMatch ? themeMatch[1] : "dark";
    var isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    var root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle("dark", isDark);
    root.classList.toggle("light", !isDark);
    root.style.colorScheme = isDark ? "dark" : "light";
    root.classList.toggle("reduce-motion", /(?:^|; )gp_reduce_motion=1(?:;|$)/.test(document.cookie));
  } catch (_) {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.classList.add("dark");
    document.documentElement.classList.remove("light");
  }
})();
`;

function readCookie(name: string) {
  const prefix = `${name}=`;
  const cookie = document.cookie
    .split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(prefix));
  if (!cookie) return null;
  try {
    return decodeURIComponent(cookie.slice(prefix.length));
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
}

function resolveTheme(theme: SettingsTheme) {
  if (theme !== "system") return theme;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyThemePreference(theme: SettingsTheme, persist = false) {
  const resolved = resolveTheme(theme);
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.classList.toggle("light", resolved === "light");
  document.documentElement.style.colorScheme = resolved;
  if (persist) writeCookie(THEME_COOKIE, theme);
}

export function applyReduceMotionPreference(reduceMotion: boolean, persist = false) {
  document.documentElement.classList.toggle("reduce-motion", reduceMotion);
  if (persist) writeCookie(REDUCE_MOTION_COOKIE, reduceMotion ? "1" : "0");
}

export function applyLanguagePreference(
  language: SettingsPreferences["language"],
  persist = false,
) {
  // The language preference belongs to the signed-in app experience. Marketing
  // pages stay English, so the document itself keeps its own lang attribute.
  const region = document.querySelector<HTMLElement>("[data-app-language]");
  if (region) region.lang = language;
  if (persist) writeCookie(LANGUAGE_COOKIE, language);
}

export function applyAppearancePreferences(preferences: SettingsPreferences, persist = false) {
  applyThemePreference(preferences.theme, persist);
  applyReduceMotionPreference(preferences.reduceMotion, persist);
  applyLanguagePreference(preferences.language, persist);
}

export function applyStoredAppearance() {
  const storedTheme = readCookie(THEME_COOKIE);
  const theme: SettingsTheme =
    storedTheme === "light" || storedTheme === "system" || storedTheme === "dark"
      ? storedTheme
      : "dark";
  const storedLanguage = readCookie(LANGUAGE_COOKIE);
  const language = storedLanguage === "de" ? "de" : "en";

  applyAppearancePreferences({
    theme,
    language,
    reduceMotion: readCookie(REDUCE_MOTION_COOKIE) === "1",
  });
}
