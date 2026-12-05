import Link from "next/link";
import { Database, EyeOff, KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SettingsNotice } from "@/components/settings/settings-primitives";

const securityFacts = [
  {
    icon: KeyRound,
    label: "Sign-in method",
    value: "GamePilotAI account",
  },
  {
    icon: ShieldCheck,
    label: "Current session",
    value: "Verified for this page",
  },
  {
    icon: Database,
    label: "Settings access",
    value: "Your account only",
  },
  {
    icon: EyeOff,
    label: "Sensitive credentials",
    value: "Never displayed",
  },
];

export function SettingsSecurityCard() {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="gap-3 border-b border-border/60 bg-gradient-brand-soft px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-card/70 text-primary shadow-glow-purple">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <CardTitle>Security</CardTitle>
            <CardDescription>
              A read-only overview of the session used to access this page.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 px-5 py-6 sm:px-6">
        <SettingsNotice tone="success" title="Session verified by the server">
          Your current session was checked before this page was opened. This status does not list or
          expose session credentials.
        </SettingsNotice>

        <div className="grid gap-3 sm:grid-cols-2">
          {securityFacts.map((fact) => {
            const Icon = fact.icon;
            return (
              <div key={fact.label} className="rounded-xl border border-border/70 bg-muted/25 p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Icon className="size-4 text-primary" aria-hidden="true" />
                  {fact.label}
                </div>
                <p className="text-sm font-medium">{fact.value}</p>
              </div>
            );
          })}
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-background/50 p-4">
          <LockKeyhole
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Session tokens, cookies, password hashes and other authentication secrets are never
            shown here. Session revocation is not available in this settings section.
          </p>
        </div>
      </CardContent>
      <CardFooter className="border-t border-border/60 px-5 py-4 sm:px-6">
        <Button asChild variant="outline">
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
