import type { NextRequest } from "next/server";

import { settingsNotificationsSchema } from "@/lib/settings-schema";
import { hasValidOrigin } from "@/server/auth/user";
import { jsonError, jsonOk } from "@/server/http";
import { SETTINGS_NO_STORE, settingsFailure } from "@/server/settings/http";
import { requireSettingsSession } from "@/server/settings/session";
import { updateNotificationsForUser } from "@/server/settings/service";

export const dynamic = "force-dynamic";

export async function PUT(request: NextRequest) {
  if (!hasValidOrigin(request)) {
    return jsonError("Cross-origin requests are not allowed.", 403, {
      code: "INVALID_ORIGIN",
    });
  }

  const body = await request.json().catch(() => null);
  const parsed = settingsNotificationsSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Check the highlighted notification fields.", 400, {
      code: "VALIDATION_ERROR",
      details: parsed.error.issues,
    });
  }

  const session = await requireSettingsSession(request);
  if (!session.ok) return session.response;

  try {
    const settings = await updateNotificationsForUser(session.user, parsed.data);
    return jsonOk(settings, { headers: SETTINGS_NO_STORE });
  } catch (error) {
    return settingsFailure(error, "notifications");
  }
}
