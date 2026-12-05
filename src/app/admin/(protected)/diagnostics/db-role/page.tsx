import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { safeDatabaseErrorCode } from "@/lib/admin/database-metrics";
import { requireAdminPage } from "@/server/auth/admin";
import { getPool } from "@/server/db/pool";

// Temporary production diagnostic. Remove after the runtime role is recorded.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Database role diagnostic",
  robots: { index: false, follow: false },
};

const DATABASE_ROLE_SQL = `
  SELECT
    current_database() AS database_name,
    current_user AS role_name,
    r.rolsuper,
    r.rolbypassrls,
    r.rolcanlogin,
    EXISTS (
      SELECT 1
      FROM pg_roles s
      WHERE s.rolname = 'neon_superuser'
        AND pg_has_role(current_user, s.oid, 'MEMBER')
    ) AS member_of_neon_superuser,
    EXISTS (
      SELECT 1
      FROM pg_roles o
      WHERE o.rolname = 'neondb_owner'
        AND pg_has_role(current_user, o.oid, 'MEMBER')
    ) AS member_of_neondb_owner
  FROM pg_roles r
  WHERE r.rolname = current_user
`;

type DatabaseRoleRow = {
  database_name: string;
  role_name: string;
  rolsuper: boolean;
  rolbypassrls: boolean;
  rolcanlogin: boolean;
  member_of_neon_superuser: boolean;
  member_of_neondb_owner: boolean;
};

const FIELDS: { key: keyof DatabaseRoleRow; label: string }[] = [
  { key: "database_name", label: "Current database" },
  { key: "role_name", label: "Current role" },
  { key: "rolsuper", label: "Superuser" },
  { key: "rolbypassrls", label: "Bypass RLS" },
  { key: "rolcanlogin", label: "Can log in" },
  { key: "member_of_neon_superuser", label: "Member of neon_superuser" },
  { key: "member_of_neondb_owner", label: "Member of neondb_owner" },
];

function displayValue(value: string | boolean) {
  return typeof value === "boolean" ? (value ? "Yes" : "No") : value;
}

export default async function DatabaseRoleDiagnosticPage() {
  await requireAdminPage();

  let row: DatabaseRoleRow | null = null;
  let errorCode: string | null = null;
  try {
    const result = await getPool().query<DatabaseRoleRow>(DATABASE_ROLE_SQL);
    row = result.rows[0] ?? null;
  } catch (error) {
    errorCode = safeDatabaseErrorCode(error, "ROLE_QUERY_FAILED");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Owner console"
        title="Database role diagnostic"
        description="Read-only snapshot of the PostgreSQL role used by this deployment. No connection details are exposed."
      />

      {errorCode ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <p className="font-medium">The database role could not be read.</p>
          <p className="mt-1 text-xs opacity-80">
            Nothing was changed.{" "}
            <span className="font-mono">({errorCode})</span>
          </p>
        </div>
      ) : row ? (
        <Card>
          <CardContent className="pt-5">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {FIELDS.map((field) => (
                <div key={field.key}>
                  <dt className="text-xs text-muted-foreground">{field.label}</dt>
                  <dd className="font-medium break-all">{displayValue(row[field.key])}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">No role row was returned.</p>
      )}
    </div>
  );
}
