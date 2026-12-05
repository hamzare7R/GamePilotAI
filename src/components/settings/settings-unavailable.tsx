"use client";

import Link from "next/link";
import { DatabaseZap, RefreshCw, ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

type SettingsUnavailableProps = {
  kind: "session" | "storage" | "load" | "auth";
  onRetry?: () => void;
};

const content = {
  auth: {
    title: "Your session has expired",
    description: "Sign in again to access your private settings. No changes were made.",
  },
  session: {
    title: "Settings is temporarily unavailable",
    description:
      "We couldn't verify your session because account storage did not respond. No settings were accessed or changed.",
  },
  storage: {
    title: "Settings storage is not ready",
    description:
      "Saving is disabled until the approved Settings tables and their row-level security are verified. No changes were made.",
  },
  load: {
    title: "We couldn't load your settings",
    description:
      "Your session is verified, but your settings did not load. No changes were made. Try again in a moment.",
  },
};

export function SettingsUnavailable({ kind, onRetry }: SettingsUnavailableProps) {
  const message = content[kind];
  const Icon = kind === "auth" ? ShieldAlert : DatabaseZap;

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-4 rounded-xl border border-amber-400/25 bg-amber-400/5 px-6 py-14 text-center"
    >
      <span className="flex size-12 items-center justify-center rounded-2xl border border-amber-400/25 bg-card text-amber-600 dark:text-amber-200">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <div className="space-y-2">
        <h2 className="font-display text-lg font-semibold">{message.title}</h2>
        <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground">
          {message.description}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onRetry ? (
          <Button variant="secondary" onClick={onRetry}>
            <RefreshCw aria-hidden="true" />
            Try again
          </Button>
        ) : null}
        <Button asChild variant={kind === "auth" ? "default" : "ghost"}>
          <Link href={kind === "auth" ? "/login?next=/settings" : "/dashboard"}>
            {kind === "auth" ? "Sign in again" : "Back to dashboard"}
          </Link>
        </Button>
      </div>
    </div>
  );
}
