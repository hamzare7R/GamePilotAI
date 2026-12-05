import type { NextRequest, NextResponse } from "next/server";

import { findUserBySessionToken, USER_COOKIE_NAME, type SessionUser } from "@/server/auth/user";
import { DatabaseUnavailableError, isDatabaseConnectionError } from "@/server/db/pool";
import { jsonError } from "@/server/http";

import { settingsFailure } from "./http";

export type SettingsSession =
  { ok: true; user: SessionUser } | { ok: false; response: NextResponse };

export async function requireSettingsSession(request: NextRequest): Promise<SettingsSession> {
  const token = request.cookies.get(USER_COOKIE_NAME)?.value;
  if (!token) {
    return {
      ok: false,
      response: jsonError("Sign in to manage your settings.", 401, {
        code: "UNAUTHORIZED",
      }),
    };
  }

  try {
    const user = await findUserBySessionToken(token);
    if (!user) {
      return {
        ok: false,
        response: jsonError("Your session has expired. Sign in again.", 401, {
          code: "SESSION_EXPIRED",
        }),
      };
    }
    return { ok: true, user };
  } catch (error) {
    return {
      ok: false,
      response: settingsFailure(
        isDatabaseConnectionError(error)
          ? new DatabaseUnavailableError("The settings database could not be reached.")
          : error,
        "session",
      ),
    };
  }
}
