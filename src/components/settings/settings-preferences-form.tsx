"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { Languages, Monitor, Moon, SlidersHorizontal, Sun, Wind } from "lucide-react";

import { settingsLanguageOptions, settingsThemeOptions } from "@/config/settings";
import { useUpdateSettingsPreferences } from "@/hooks/api/use-settings";
import { createSaveSequence, isEditingLocked } from "@/lib/settings-form";
import { settingsPreferencesSchema } from "@/lib/settings-schema";
import { applyAppearancePreferences } from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { SettingsPreferences, SettingsTheme } from "@/types/settings";
import { Switch } from "@/components/ui/switch";
import {
  SettingsFormActions,
  SettingsNotice,
  SettingsPanel,
  SettingsSavedBadge,
} from "@/components/settings/settings-primitives";

const themeIcons: Record<SettingsTheme, LucideIcon> = {
  dark: Moon,
  light: Sun,
  system: Monitor,
};

const themeDescriptions: Record<SettingsTheme, string> = {
  dark: "Focused, low-light contrast.",
  light: "Bright and clear surfaces.",
  system: "Follow your device setting.",
};

type SettingsPreferencesFormProps = {
  accountId: string;
  preferences: SettingsPreferences;
  initialized: boolean;
};

export function SettingsPreferencesForm({
  accountId,
  preferences,
  initialized,
}: SettingsPreferencesFormProps) {
  const [draft, setDraft] = useState<SettingsPreferences>({ ...preferences });
  const [saved, setSaved] = useState(false);
  const mutation = useUpdateSettingsPreferences(accountId);
  const saveSequence = useRef(createSaveSequence()).current;
  const phase = mutation.isPending
    ? "saving"
    : mutation.isError
      ? "error"
      : saved
        ? "saved"
        : "idle";
  const locked = isEditingLocked(phase);
  const dirty = JSON.stringify(draft) !== JSON.stringify(preferences);

  // The latest persisted preferences, so leaving the page with an unsaved
  // preview restores whatever is actually stored.
  const persistedRef = useRef(preferences);
  useEffect(() => {
    persistedRef.current = preferences;
  }, [preferences]);
  useEffect(() => {
    return () => {
      applyAppearancePreferences(persistedRef.current);
    };
  }, []);

  const updateDraft = (patch: Partial<SettingsPreferences>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    setSaved(false);
    if (mutation.isError && !mutation.isPending) mutation.reset();
    applyAppearancePreferences(next);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (locked) return;
    const parsed = settingsPreferencesSchema.safeParse(draft);
    if (!parsed.success) return;

    const token = saveSequence.begin();
    setSaved(false);
    mutation.mutate(parsed.data, {
      onSuccess: (settings) => {
        if (!saveSequence.isLatest(token)) return;
        setDraft({ ...settings.preferences });
        applyAppearancePreferences(settings.preferences);
        setSaved(true);
      },
      onError: () => {
        if (!saveSequence.isLatest(token)) return;
        applyAppearancePreferences(preferences);
      },
    });
  };

  const handleCancel = () => {
    if (locked) return;
    setDraft({ ...preferences });
    setSaved(false);
    mutation.reset();
    applyAppearancePreferences(preferences);
  };

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={locked}>
      <SettingsPanel
        title="Preferences"
        description="Make GamePilotAI feel right on every device."
        icon={SlidersHorizontal}
        badge={<SettingsSavedBadge initialized={initialized} />}
        disabled={locked}
        footer={
          <SettingsFormActions dirty={dirty} saving={locked} onCancel={handleCancel} />
        }
      >
        {!initialized ? (
          <SettingsNotice tone="info" title="Starting values">
            These preferences have not been saved yet. Save them to sync this browser with your
            account.
          </SettingsNotice>
        ) : null}

        {mutation.isError ? (
          <SettingsNotice tone="error" title="Preferences not confirmed">
            We could not confirm this save. Your changes may already be stored. The previously
            saved appearance is still shown; reload the page to check before trying again.
          </SettingsNotice>
        ) : null}

        {saved ? (
          <SettingsNotice tone="success" title="Preferences saved">
            Your preferences were saved to your account and applied to the app.
          </SettingsNotice>
        ) : null}

        <div className="space-y-2">
          <label htmlFor="settings-language" className="text-sm font-medium">
            Language
          </label>
          <div className="relative">
            <Languages
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <select
              id="settings-language"
              className="h-10 w-full rounded-lg border border-input bg-background/60 pr-3 pl-9 text-sm shadow-sm transition-colors outline-none focus-visible:border-primary/60 focus-visible:ring-2 focus-visible:ring-primary/25"
              value={draft.language}
              onChange={(event) =>
                updateDraft({ language: event.target.value as SettingsPreferences["language"] })
              }
            >
              {settingsLanguageOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-muted-foreground">
            Sets your preferred account language for this experience.
          </p>
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Appearance</legend>
          <p className="text-xs text-muted-foreground">
            Preview a mode now. It applies across the app when you save.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {settingsThemeOptions.map((option) => {
              const Icon = themeIcons[option.value];
              const selected = draft.theme === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "relative cursor-pointer rounded-xl border p-4 transition-colors",
                    "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50",
                    selected
                      ? "border-primary/45 bg-primary/10"
                      : "border-border bg-background/50 hover:border-primary/25",
                  )}
                >
                  <input
                    type="radio"
                    name="settings-theme"
                    value={option.value}
                    checked={selected}
                    onChange={() => updateDraft({ theme: option.value })}
                    className="sr-only"
                  />
                  <Icon
                    className={cn(
                      "mb-3 size-5",
                      selected ? "text-primary" : "text-muted-foreground",
                    )}
                    aria-hidden="true"
                  />
                  <span className="block text-sm font-medium">{option.label}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                    {themeDescriptions[option.value]}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="flex items-start justify-between gap-4 rounded-xl border border-border/70 bg-muted/30 p-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-cyan/10 text-brand-cyan">
              <Wind className="size-4" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <label htmlFor="settings-reduce-motion" className="text-sm font-medium">
                Reduce motion
              </label>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Minimize animations and smooth scrolling across the application.
              </p>
            </div>
          </div>
          <Switch
            id="settings-reduce-motion"
            checked={draft.reduceMotion}
            onCheckedChange={(checked) => updateDraft({ reduceMotion: checked })}
          />
        </div>
      </SettingsPanel>
    </form>
  );
}
