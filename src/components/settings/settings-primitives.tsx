import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type SettingsPanelProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  badge?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  disabled?: boolean;
};

export function SettingsPanel({
  title,
  description,
  icon: Icon,
  badge,
  children,
  footer,
  disabled = false,
}: SettingsPanelProps) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="gap-3 border-b border-border/60 bg-gradient-brand-soft px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-card/70 text-primary shadow-glow-purple">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>{title}</CardTitle>
              {badge}
            </div>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-5 py-6 sm:px-6">
        <fieldset
          disabled={disabled}
          className="m-0 min-w-0 space-y-7 border-0 p-0 disabled:opacity-70"
        >
          {children}
        </fieldset>
      </CardContent>
      {footer ? (
        <CardFooter className="border-t border-border/60 px-5 py-4 sm:px-6">{footer}</CardFooter>
      ) : null}
    </Card>
  );
}

type SettingsNoticeProps = {
  tone: "success" | "error" | "warning" | "info";
  title: string;
  children: ReactNode;
};

const noticeStyles = {
  success: "border-emerald-400/25 bg-emerald-400/10 text-emerald-700 dark:text-emerald-300",
  error: "border-destructive/30 bg-destructive/10 text-destructive",
  warning: "border-amber-400/30 bg-amber-400/10 text-amber-700 dark:text-amber-200",
  info: "border-brand-cyan/25 bg-brand-cyan/10 text-foreground",
};

const noticeIcons = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: TriangleAlert,
  info: Info,
};

export function SettingsNotice({ tone, title, children }: SettingsNoticeProps) {
  const Icon = noticeIcons[tone];

  return (
    <div
      role={tone === "error" || tone === "warning" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
        noticeStyles[tone],
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 space-y-1">
        <p className="font-medium">{title}</p>
        <div className="text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}

type SettingsFormActionsProps = {
  dirty: boolean;
  saving: boolean;
  onCancel: () => void;
  saveLabel?: string;
};

export function SettingsFormActions({
  dirty,
  saving,
  onCancel,
  saveLabel = "Save changes",
}: SettingsFormActionsProps) {
  return (
    <div className="flex w-full flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-muted-foreground">
        {dirty ? "You have unsaved changes." : "No unsaved changes."}
      </p>
      <div className="flex items-center gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={!dirty || saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={!dirty || saving}>
          {saving ? "Saving…" : saveLabel}
        </Button>
      </div>
    </div>
  );
}

export function SettingsSavedBadge({ initialized }: { initialized: boolean }) {
  return (
    <Badge variant={initialized ? "success" : "outline"}>
      {initialized ? "Saved" : "Not saved yet"}
    </Badge>
  );
}

export function SettingsLoading() {
  return (
    <div className="space-y-4" aria-label="Loading settings" aria-busy="true">
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-14 w-full rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  );
}
