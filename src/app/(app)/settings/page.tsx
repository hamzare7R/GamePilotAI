import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { SettingsUnavailable } from "@/components/settings/settings-unavailable";
import { SettingsView } from "@/components/settings/settings-view";
import { resolveSessionState } from "@/server/auth/session-state";
import { USER_COOKIE_NAME } from "@/server/auth/user";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const token = (await cookies()).get(USER_COOKIE_NAME)?.value;
  const session = await resolveSessionState(token);

  if (session.state === "unauthenticated") redirect("/login?next=/settings");

  if (session.state === "unavailable") {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <PageHeader
          eyebrow="Account"
          title="Settings"
          description="Profile, appearance, notifications and session security."
        />
        <SettingsUnavailable kind="session" />
      </div>
    );
  }

  return (
    <SettingsView
      accountId={session.user.id}
      identity={{
        displayName: session.user.displayName,
        email: session.user.email,
      }}
    />
  );
}
