"use client";

import { useEffect, useRef } from "react";
import {
  Bell,
  LockKeyhole,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserRound,
} from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSettings } from "@/hooks/api/use-settings";
import { ApiError } from "@/lib/api/client";
import { applyAppearancePreferences } from "@/lib/theme";
import type { SettingsSnapshot } from "@/types/settings";
import { SettingsNotificationsForm } from "@/components/settings/settings-notifications-form";
import { SettingsPreferencesForm } from "@/components/settings/settings-preferences-form";
import { SettingsProfileForm } from "@/components/settings/settings-profile-form";
import { SettingsSecurityCard } from "@/components/settings/settings-security-card";
import { SettingsLoading, SettingsNotice } from "@/components/settings/settings-primitives";
import { SettingsUnavailable } from "@/components/settings/settings-unavailable";

type SettingsViewProps = {
  accountId: string;
  identity: SettingsSnapshot["identity"];
};

export function SettingsView({ accountId, identity }: SettingsViewProps) {
  const query = useSettings(accountId);
  const appliedAccount = useRef<string | null>(null);
  const error = query.error;
  const errorKind =
    error instanceof ApiError && (error.status === 401 || error.code === "SESSION_EXPIRED")
      ? "auth"
      : error instanceof ApiError && error.code === "SETTINGS_STORAGE_NOT_READY"
        ? "storage"
        : "load";
  // A cached snapshot must never be shown once the session is rejected.
  const settings = errorKind === "auth" ? undefined : query.data;

  useEffect(() => {
    if (!settings) return;
    // Apply stored appearance once per account. Background refetches and local
    // previews must not be overridden by data that was already on screen.
    if (appliedAccount.current === accountId) return;
    appliedAccount.current = accountId;
    applyAppearancePreferences(settings.preferences);
  }, [accountId, settings]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your profile, appearance, notifications and session security in one private space."
        actions={
          <Badge variant="success" className="h-7 px-3">
            <LockKeyhole aria-hidden="true" />
            Server-verified session
          </Badge>
        }
      />

      {!settings && query.isLoading ? <SettingsLoading /> : null}

      {!settings && error ? (
        <div className="space-y-6">
          <SettingsUnavailable
            kind={errorKind}
            onRetry={errorKind === "auth" ? undefined : () => void query.refetch()}
          />
          {errorKind === "auth" ? null : <SettingsSecurityCard />}
        </div>
      ) : null}

      {settings ? (
        <>
          {error ? (
            <SettingsNotice tone="warning" title="Showing the last loaded settings">
              <span className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  We could not refresh your saved settings, so the values below may be out of date.
                  Saves attempted now may fail.
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void query.refetch()}
                  disabled={query.isFetching}
                  className="w-fit shrink-0"
                >
                  {query.isFetching ? "Retrying…" : "Retry"}
                </Button>
              </span>
            </SettingsNotice>
          ) : null}

          <div className="relative overflow-hidden rounded-xl border border-primary/20 bg-gradient-brand-soft px-5 py-4 sm:px-6">
            <div className="pointer-events-none absolute -top-16 -right-10 size-40 rounded-full bg-brand-cyan/10 blur-3xl" />
            <div className="relative flex items-start gap-3">
              <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium">Your settings belong to you</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Changes are scoped to your authenticated account. Unsaved edits stay in this page
                  until you save or cancel.
                </p>
              </div>
            </div>
          </div>

          <Tabs defaultValue="profile" className="gap-5">
            <TabsList
              aria-label="Settings sections"
              className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl p-1.5 sm:inline-flex sm:w-auto lg:grid lg:w-full lg:grid-cols-4"
            >
              <TabsTrigger value="profile" className="h-10 px-3 sm:px-5">
                <UserRound aria-hidden="true" />
                Profile
              </TabsTrigger>
              <TabsTrigger value="preferences" className="h-10 px-3 sm:px-5">
                <SlidersHorizontal aria-hidden="true" />
                Preferences
              </TabsTrigger>
              <TabsTrigger value="notifications" className="h-10 px-3 sm:px-5">
                <Bell aria-hidden="true" />
                Notifications
              </TabsTrigger>
              <TabsTrigger value="security" className="h-10 px-3 sm:px-5">
                <ShieldCheck aria-hidden="true" />
                Security
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile" forceMount className="data-[state=inactive]:hidden">
              <SettingsProfileForm
                accountId={accountId}
                identity={identity}
                profile={settings.profile}
                initialized={settings.initialized.profile}
              />
            </TabsContent>
            <TabsContent value="preferences" forceMount className="data-[state=inactive]:hidden">
              <SettingsPreferencesForm
                accountId={accountId}
                preferences={settings.preferences}
                initialized={settings.initialized.preferences}
              />
            </TabsContent>
            <TabsContent value="notifications" forceMount className="data-[state=inactive]:hidden">
              <SettingsNotificationsForm
                accountId={accountId}
                notifications={settings.notifications}
                initialized={settings.initialized.notifications}
              />
            </TabsContent>
            <TabsContent value="security" forceMount className="data-[state=inactive]:hidden">
              <SettingsSecurityCard />
            </TabsContent>
          </Tabs>
        </>
      ) : null}
    </div>
  );
}
