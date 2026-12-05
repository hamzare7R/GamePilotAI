"use client";

import { useRef, useState, type FormEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { Gamepad2, Link2, Mail, Monitor, Smartphone, UserRound } from "lucide-react";

import {
  isSettingsPlatformSelected,
  settingsGenreOptions,
  settingsPlatformOptions,
  toggleSettingsPlatform,
  type SettingsPlatformOption,
} from "@/config/settings";
import { useUpdateSettingsProfile } from "@/hooks/api/use-settings";
import { createSaveSequence, isEditingLocked } from "@/lib/settings-form";
import { settingsProfileSchema } from "@/lib/settings-schema";
import { cn } from "@/lib/utils";
import type { SettingsProfile, SettingsProfileInput, SettingsSnapshot } from "@/types/settings";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  SettingsFormActions,
  SettingsNotice,
  SettingsPanel,
  SettingsSavedBadge,
} from "@/components/settings/settings-primitives";

const platformIcons: Record<SettingsPlatformOption, LucideIcon> = {
  pc: Monitor,
  playstation: Gamepad2,
  xbox: Gamepad2,
  switch: Gamepad2,
  mobile: Smartphone,
};

function toDraft(profile: SettingsProfile): SettingsProfileInput {
  return {
    avatarUrl: profile.avatarUrl ?? "",
    bio: profile.bio,
    platforms: [...profile.platforms],
    favoriteGenres: [...profile.favoriteGenres],
  };
}

function getInitials(name: string) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return initials || "GP";
}

type SettingsProfileFormProps = {
  accountId: string;
  identity: SettingsSnapshot["identity"];
  profile: SettingsProfile;
  initialized: boolean;
};

export function SettingsProfileForm({
  accountId,
  identity,
  profile,
  initialized,
}: SettingsProfileFormProps) {
  const [draft, setDraft] = useState(() => toDraft(profile));
  const [validationError, setValidationError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const mutation = useUpdateSettingsProfile(accountId);
  const saveSequence = useRef(createSaveSequence()).current;
  const phase = mutation.isPending
    ? "saving"
    : mutation.isError
      ? "error"
      : saved
        ? "saved"
        : "idle";
  const locked = isEditingLocked(phase);
  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(profile));

  const updateDraft = <Key extends keyof SettingsProfileInput>(
    key: Key,
    value: SettingsProfileInput[Key],
  ) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setValidationError(null);
    setFieldErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setSaved(false);
    if (mutation.isError && !mutation.isPending) mutation.reset();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (locked) return;

    const parsed = settingsProfileSchema.safeParse(draft);
    if (!parsed.success) {
      const nextFieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && !(key in nextFieldErrors)) {
          nextFieldErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextFieldErrors);
      setValidationError(parsed.error.issues[0]?.message ?? "Check your profile details.");
      return;
    }

    const token = saveSequence.begin();
    setValidationError(null);
    setFieldErrors({});
    setSaved(false);
    mutation.mutate(parsed.data, {
      onSuccess: (settings) => {
        if (!saveSequence.isLatest(token)) return;
        setDraft(toDraft(settings.profile));
        setSaved(true);
      },
    });
  };

  const handleCancel = () => {
    if (locked) return;
    setDraft(toDraft(profile));
    setValidationError(null);
    setFieldErrors({});
    setSaved(false);
    mutation.reset();
  };

  const canPreviewAvatar =
    draft.avatarUrl.trim() !== "" &&
    settingsProfileSchema.shape.avatarUrl.safeParse(draft.avatarUrl).success;

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={locked}>
      <SettingsPanel
        title="Profile"
        description="Your account identity and the games you care about."
        icon={UserRound}
        badge={<SettingsSavedBadge initialized={initialized} />}
        disabled={locked}
        footer={
          <SettingsFormActions dirty={dirty} saving={locked} onCancel={handleCancel} />
        }
      >
        {!initialized ? (
          <SettingsNotice tone="info" title="Starting values">
            These values have not been saved yet. Save your profile to create your personal
            settings.
          </SettingsNotice>
        ) : null}

        {validationError ? (
          <SettingsNotice tone="error" title="Check your profile">
            {validationError}
          </SettingsNotice>
        ) : null}

        {mutation.isError ? (
          <SettingsNotice tone="error" title="Profile not confirmed">
            We could not confirm this save. Your changes may already be stored. Reload the page to
            check before trying again.
          </SettingsNotice>
        ) : null}

        {saved ? (
          <SettingsNotice tone="success" title="Profile saved">
            Your profile details were saved to your account.
          </SettingsNotice>
        ) : null}

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar className="size-20 rounded-2xl border border-primary/20 bg-muted text-lg">
            {canPreviewAvatar ? (
              <AvatarImage src={draft.avatarUrl} alt="Profile avatar preview" />
            ) : null}
            <AvatarFallback className="rounded-2xl">
              {getInitials(identity.displayName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="font-medium">{identity.displayName || "GamePilot player"}</p>
            <p className="text-sm text-muted-foreground">
              Add an image URL to personalize your profile. HTTP(S) and local image paths are
              supported.
            </p>
            <Badge variant="outline">Private to your account</Badge>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="settings-display-name" className="text-sm font-medium">
              Display name
            </label>
            <Input
              id="settings-display-name"
              value={identity.displayName}
              readOnly
              aria-readonly="true"
            />
            <p className="text-xs text-muted-foreground">Managed by your authenticated account.</p>
          </div>
          <div className="space-y-2">
            <label htmlFor="settings-email" className="text-sm font-medium">
              Email
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="settings-email"
                type="email"
                className="pl-9"
                value={identity.email}
                readOnly
                aria-readonly="true"
              />
            </div>
            <p className="text-xs text-muted-foreground">Read-only and verified by your session.</p>
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="settings-avatar-url" className="text-sm font-medium">
            Avatar URL
          </label>
          <div className="relative">
            <Link2
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="settings-avatar-url"
              className="pl-9"
              inputMode="url"
              placeholder="https://example.com/avatar.png"
              value={draft.avatarUrl}
              maxLength={2048}
              onChange={(event) => updateDraft("avatarUrl", event.target.value)}
              aria-invalid={Boolean(fieldErrors.avatarUrl)}
              aria-describedby={
                fieldErrors.avatarUrl
                  ? "settings-avatar-help settings-avatar-error"
                  : "settings-avatar-help"
              }
            />
          </div>
          <p id="settings-avatar-help" className="text-xs text-muted-foreground">
            Leave empty to remove your custom avatar.
          </p>
          {fieldErrors.avatarUrl ? (
            <p id="settings-avatar-error" className="text-xs text-destructive">
              {fieldErrors.avatarUrl}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="settings-bio" className="text-sm font-medium">
              Biography
            </label>
            <span className="text-xs text-muted-foreground">{draft.bio.length}/500</span>
          </div>
          <Textarea
            id="settings-bio"
            value={draft.bio}
            maxLength={500}
            placeholder="Tell us about your gaming style…"
            onChange={(event) => updateDraft("bio", event.target.value)}
            aria-invalid={Boolean(fieldErrors.bio)}
            aria-describedby={fieldErrors.bio ? "settings-bio-error" : undefined}
          />
          {fieldErrors.bio ? (
            <p id="settings-bio-error" className="text-xs text-destructive">
              {fieldErrors.bio}
            </p>
          ) : null}
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Gaming platforms</legend>
          <p className="text-xs text-muted-foreground">Choose every platform you play on.</p>
          <div className="flex flex-wrap gap-2">
            {settingsPlatformOptions.map((option) => {
              const Icon = platformIcons[option.value];
              const selected = isSettingsPlatformSelected(draft.platforms, option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    updateDraft("platforms", toggleSettingsPlatform(draft.platforms, option.value))
                  }
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                    selected
                      ? "border-primary/45 bg-primary/12 text-primary"
                      : "border-border bg-background/50 text-muted-foreground hover:border-primary/25 hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {option.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Favorite genres</legend>
          <p className="text-xs text-muted-foreground">
            Pick the genres that shape your recommendations.
          </p>
          <div className="flex flex-wrap gap-2">
            {settingsGenreOptions.map((option) => {
              const selected = draft.favoriteGenres.includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    updateDraft(
                      "favoriteGenres",
                      selected
                        ? draft.favoriteGenres.filter((genre) => genre !== option.value)
                        : [...draft.favoriteGenres, option.value],
                    )
                  }
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                    selected
                      ? "border-brand-cyan/40 bg-brand-cyan/12 text-foreground"
                      : "border-border bg-background/50 text-muted-foreground hover:border-brand-cyan/25 hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      </SettingsPanel>
    </form>
  );
}
