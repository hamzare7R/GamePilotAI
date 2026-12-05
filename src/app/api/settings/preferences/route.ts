import type { NextRequest } from "next/server";

import { settingsPreferencesSchema } from "@/lib/settings-schema";
import { hasValidOrigin } from "@/server/auth/user";
import { jsonError, jsonOk } from "@/server/http";
import { SETTINGS_NO_STORE, settingsFailure, withPreferenceCookies } from "@/server/settings/http";
import { requireSettingsSession } from "@/server/settings/session";
import { updatePreferencesForUser } from "@/server/settings/service";

export const dynamic = "force-dynamic";

export async function PUT(request: NextRequest) {
  if (!hasValidOrigin(request)) {
    return jsonError("Cross-origin requests are not allowed.", 403, {
      code: "INVALID_ORIGIN",
    });
  }

  const body = await request.json().catch(() => null);
  const parsed = settingsPreferencesSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Check the highlighted preference fields.", 400, {
      code: "VALIDATION_ERROR",
      details: parsed.error.issues,
    });
  }

  const session = await requireSettingsSession(request);
  if (!session.ok) return session.response;

  try {
    const settings = await updatePreferencesForUser(session.user, parsed.data);
    return withPreferenceCookies(
      jsonOk(settings, { headers: SETTINGS_NO_STORE }),
      settings.preferences,
    );
  } catch (error) {
    return settingsFailure(error, "preferences");
  }
}
