import type { NextResponse } from "next/server";

import { DatabaseUnavailableError } from "@/server/db/pool";
import { jsonError } from "@/server/http";
import type { SettingsPreferences } from "@/types/settings";

import { SettingsStorageNotReadyError } from "./errors";

export const SETTINGS_NO_STORE = { "Cache-Control": "no-store" };

export function settingsFailure(error: unknown, scope: string) {
  if (error instanceof SettingsStorageNotReadyError) {
    return jsonError("Settings storage is not initialized or protected on this deployment.", 503, {
      code: "SETTINGS_STORAGE_NOT_READY",
    });
  }
  if (error instanceof DatabaseUnavailableError) {
    return jsonError("Settings are temporarily unavailable.", 503, {
      code: "DATABASE_UNAVAILABLE",
    });
  }

  const code = (error as { code?: unknown }).code;
  console.error(
    `[settings:${scope}] failed:`,
    typeof code === "string" ? code : error instanceof Error ? error.name : "unknown",
  );
  return jsonError("The settings request could not be completed.", 500, {
    code: "SETTINGS_REQUEST_FAILED",
  });
}

export function withPreferenceCookies(response: NextResponse, preferences: SettingsPreferences) {
  const options = {
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  };

  response.cookies.set({ ...options, name: "gp_theme", value: preferences.theme });
  response.cookies.set({ ...options, name: "gp_language", value: preferences.language });
  response.cookies.set({
    ...options,
    name: "gp_reduce_motion",
    value: preferences.reduceMotion ? "1" : "0",
  });

  return response;
}
