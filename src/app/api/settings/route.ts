import type { NextRequest } from "next/server";

import { jsonOk } from "@/server/http";
import { SETTINGS_NO_STORE, settingsFailure, withPreferenceCookies } from "@/server/settings/http";
import { requireSettingsSession } from "@/server/settings/session";
import { getSettingsForUser } from "@/server/settings/service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await requireSettingsSession(request);
  if (!session.ok) return session.response;

  try {
    const settings = await getSettingsForUser(session.user);
    return withPreferenceCookies(
      jsonOk(settings, { headers: SETTINGS_NO_STORE }),
      settings.preferences,
    );
  } catch (error) {
    return settingsFailure(error, "read");
  }
}
