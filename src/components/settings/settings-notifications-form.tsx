"use client";

import { useRef, useState, type FormEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { BarChart3, Bell, BellRing, Sparkles } from "lucide-react";

import { useUpdateSettingsNotifications } from "@/hooks/api/use-settings";
import { createSaveSequence, isEditingLocked } from "@/lib/settings-form";
import { settingsNotificationsSchema } from "@/lib/settings-schema";
import type { NotificationPreferences } from "@/types/user";
import { Switch } from "@/components/ui/switch";
import {
  SettingsFormActions,
  SettingsNotice,
  SettingsPanel,
  SettingsSavedBadge,
} from "@/components/settings/settings-primitives";

const notificationOptions: ReadonlyArray<{
  key: keyof NotificationPreferences;
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    key: "productUpdates",
    title: "Product updates",
    description: "News about GamePilotAI features, improvements and releases.",
    icon: BellRing,
  },
  {
    key: "weeklyReport",
    title: "Weekly gaming report",
    description: "A weekly summary of your library, activity and recommendations.",
    icon: BarChart3,
  },
  {
    key: "coachingReminders",
    title: "AI Coach reminders",
    description: "Helpful nudges to keep your gaming goals and recommendations on track.",
    icon: Sparkles,
  },
];

type SettingsNotificationsFormProps = {
  accountId: string;
  notifications: NotificationPreferences;
  initialized: boolean;
};

export function SettingsNotificationsForm({
  accountId,
  notifications,
  initialized,
}: SettingsNotificationsFormProps) {
  const [draft, setDraft] = useState<NotificationPreferences>({ ...notifications });
  const [saved, setSaved] = useState(false);
  const mutation = useUpdateSettingsNotifications(accountId);
  const saveSequence = useRef(createSaveSequence()).current;
  const phase = mutation.isPending
    ? "saving"
    : mutation.isError
      ? "error"
      : saved
        ? "saved"
        : "idle";
  const locked = isEditingLocked(phase);
  const dirty = JSON.stringify(draft) !== JSON.stringify(notifications);

  const updateDraft = (key: keyof NotificationPreferences, checked: boolean) => {
    setDraft((current) => ({ ...current, [key]: checked }));
    setSaved(false);
    if (mutation.isError && !mutation.isPending) mutation.reset();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (locked) return;
    const parsed = settingsNotificationsSchema.safeParse(draft);
    if (!parsed.success) return;

    const token = saveSequence.begin();
    setSaved(false);
    mutation.mutate(parsed.data, {
      onSuccess: (settings) => {
        if (!saveSequence.isLatest(token)) return;
        setDraft({ ...settings.notifications });
        setSaved(true);
      },
    });
  };

  const handleCancel = () => {
    if (locked) return;
    setDraft({ ...notifications });
    setSaved(false);
    mutation.reset();
  };

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={locked}>
      <SettingsPanel
        title="Notifications"
        description="Choose the updates that are useful to you. Each setting is independent."
        icon={Bell}
        badge={<SettingsSavedBadge initialized={initialized} />}
        disabled={locked}
        footer={
          <SettingsFormActions dirty={dirty} saving={locked} onCancel={handleCancel} />
        }
      >
        {!initialized ? (
          <SettingsNotice tone="info" title="Starting values">
            These notification choices have not been saved yet. Save them to store your preferences.
          </SettingsNotice>
        ) : null}

        {mutation.isError ? (
          <SettingsNotice tone="error" title="Notifications not confirmed">
            We could not confirm this save. Your changes may already be stored. Reload the page to
            check before trying again.
          </SettingsNotice>
        ) : null}

        {saved ? (
          <SettingsNotice tone="success" title="Notifications saved">
            Your notification preferences were saved to your account.
          </SettingsNotice>
        ) : null}

        <div className="space-y-3">
          {notificationOptions.map((option) => {
            const Icon = option.icon;
            const checked = draft[option.key];
            return (
              <div
                key={option.key}
                className="flex items-start justify-between gap-4 rounded-xl border border-border/70 bg-muted/25 p-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={
                      checked
                        ? "flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary"
                        : "flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
                    }
                    aria-hidden="true"
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="space-y-1">
                    <label
                      htmlFor={`settings-notification-${option.key}`}
                      className="text-sm font-medium"
                    >
                      {option.title}
                    </label>
                    <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
                      {option.description}
                    </p>
                  </div>
                </div>
                <Switch
                  id={`settings-notification-${option.key}`}
                  checked={checked}
                  onCheckedChange={(value) => updateDraft(option.key, value)}
                />
              </div>
            );
          })}
        </div>

        <SettingsNotice tone="info" title="You stay in control">
          Turning a setting off does not delete your account or library. Changes take effect after
          you save.
        </SettingsNotice>
      </SettingsPanel>
    </form>
  );
}
