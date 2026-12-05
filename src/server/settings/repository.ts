import type { PoolClient } from "pg";

import { DatabaseUnavailableError, getPool, isDatabaseConnectionError } from "@/server/db/pool";
import type {
  SettingsNotificationsInput,
  SettingsPreferencesInput,
  SettingsProfileInput,
} from "@/types/settings";

import { SettingsStorageNotReadyError } from "./errors";

type ProfileRow = {
  user_id: string;
  avatar_url: string | null;
  bio: string;
  platforms: string[];
  favorite_genres: string[];
};

type PreferencesRow = {
  user_id: string;
  language: string;
  theme: string;
  reduce_motion: boolean;
};

type NotificationsRow = {
  user_id: string;
  product_updates: boolean;
  weekly_report: boolean;
  coaching_reminders: boolean;
};

export type SettingsRecords = {
  profile: ProfileRow | null;
  preferences: PreferencesRow | null;
  notifications: NotificationsRow | null;
};

const SETTINGS_TABLES_SQL = `
  'user_profiles',
  'user_preferences',
  'user_notification_preferences'
`;

// Every dimension is counted separately so a partially protected database is
// rejected instead of being treated as ready. The predicate check requires the
// exact one-policy-per-table contract from db/settings_rls_schema.sql, including
// a permissive role set of PUBLIC, identical USING and WITH CHECK expressions,
// and a transaction-local app.user_id identity with no OR that could widen it.
const STORAGE_GUARD_SQL = `
  SELECT
    (
      SELECT count(*)::int
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public'
         AND c.relkind = 'r'
         AND c.relname IN (${SETTINGS_TABLES_SQL})
         AND c.relrowsecurity
         AND c.relforcerowsecurity
    ) AS protected_tables,
    (
      SELECT count(*)::int
        FROM pg_roles
       WHERE rolname = current_user
         AND NOT rolsuper
         AND NOT rolbypassrls
    ) AS safe_role,
    (
      SELECT count(*)::int
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public'
         AND c.relname IN (${SETTINGS_TABLES_SQL})
         AND has_table_privilege(c.oid, 'SELECT,INSERT,UPDATE,DELETE')
    ) AS granted_tables,
    (
      SELECT count(*)::int
        FROM pg_policies
       WHERE schemaname = 'public'
         AND tablename IN (${SETTINGS_TABLES_SQL})
    ) AS total_policies,
    (
      SELECT count(*)::int
        FROM pg_policies p
       WHERE p.schemaname = 'public'
         AND p.tablename IN (${SETTINGS_TABLES_SQL})
         AND p.policyname = p.tablename || '_own_rows'
         AND p.cmd = 'ALL'
         AND p.permissive = 'PERMISSIVE'
         AND p.roles::text = '{public}'
         AND p.qual IS NOT NULL
         AND p.with_check IS NOT NULL
         AND p.qual = p.with_check
         AND p.qual ~* 'user_id\\s*=\\s*nullif\\(\\s*current_setting\\(\\s*''app\\.user_id''(?:::text)?\\s*,\\s*true\\s*\\)\\s*,\\s*''''(?:::text)?\\s*\\)'
         AND p.qual !~* '\\mor\\M'
    ) AS valid_policies
`;

export type SettingsStorageGuard = {
  protected_tables: number;
  safe_role: number;
  granted_tables: number;
  total_policies: number;
  valid_policies: number;
};

export function isSettingsStorageReady(guard: SettingsStorageGuard | undefined) {
  if (!guard) return false;
  return (
    guard.protected_tables === 3 &&
    guard.safe_role === 1 &&
    guard.granted_tables === 3 &&
    guard.total_policies === 3 &&
    guard.valid_policies === 3
  );
}

function translateError(error: unknown) {
  if (error instanceof SettingsStorageNotReadyError || error instanceof DatabaseUnavailableError) {
    return error;
  }

  const code = (error as { code?: unknown }).code;
  if (code === "42P01" || code === "42703" || code === "42501") {
    return new SettingsStorageNotReadyError();
  }
  if (isDatabaseConnectionError(error)) {
    return new DatabaseUnavailableError("The settings database could not be reached.");
  }
  return error;
}

async function withSettingsTransaction<T>(
  userId: string,
  operation: (client: PoolClient) => Promise<T>,
): Promise<T> {
  let client: PoolClient | undefined;

  try {
    client = await getPool().connect();
    await client.query("BEGIN");
    await client.query(
      "SELECT set_config('app.user_id', $1, true), set_config('row_security', 'on', true)",
      [userId],
    );

    const guard = await client.query<SettingsStorageGuard>(STORAGE_GUARD_SQL);
    if (!isSettingsStorageReady(guard.rows[0])) throw new SettingsStorageNotReadyError();

    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        client.release(true);
        client = undefined;
      }
    }
    throw translateError(error);
  } finally {
    client?.release();
  }
}

export function getSettingsRecords(userId: string) {
  return withSettingsTransaction(userId, (client) => readSettingsRecordsWithUser(client, userId));
}

async function readSettingsRecordsWithUser(
  client: PoolClient,
  userId: string,
): Promise<SettingsRecords> {
  const profile = await client.query<ProfileRow>(
    `SELECT user_id, avatar_url, bio, platforms, favorite_genres
       FROM public.user_profiles
      WHERE user_id = $1
      LIMIT 1`,
    [userId],
  );

  const preferences = await client.query<PreferencesRow>(
    `SELECT user_id, language, theme, reduce_motion
       FROM public.user_preferences
      WHERE user_id = $1
      LIMIT 1`,
    [userId],
  );

  const notifications = await client.query<NotificationsRow>(
    `SELECT user_id, product_updates, weekly_report, coaching_reminders
       FROM public.user_notification_preferences
      WHERE user_id = $1
      LIMIT 1`,
    [userId],
  );

  return {
    profile: profile.rows[0] ?? null,
    preferences: preferences.rows[0] ?? null,
    notifications: notifications.rows[0] ?? null,
  };
}

export function updateSettingsProfile(userId: string, input: SettingsProfileInput) {
  return withSettingsTransaction(userId, async (client) => {
    const result = await client.query<{ user_id: string }>(
      `INSERT INTO public.user_profiles
         (user_id, avatar_url, bio, platforms, favorite_genres)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) DO UPDATE
          SET avatar_url = EXCLUDED.avatar_url,
              bio = EXCLUDED.bio,
              platforms = EXCLUDED.platforms,
              favorite_genres = EXCLUDED.favorite_genres,
              updated_at = now()
       RETURNING user_id`,
      [userId, input.avatarUrl || null, input.bio, input.platforms, input.favoriteGenres],
    );

    if (!result.rows[0]) throw new SettingsStorageNotReadyError();
    return readSettingsRecordsWithUser(client, userId);
  });
}

export function updateSettingsPreferences(userId: string, input: SettingsPreferencesInput) {
  return withSettingsTransaction(userId, async (client) => {
    const result = await client.query<{ user_id: string }>(
      `INSERT INTO public.user_preferences
         (user_id, language, theme, reduce_motion)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) DO UPDATE
          SET language = EXCLUDED.language,
              theme = EXCLUDED.theme,
              reduce_motion = EXCLUDED.reduce_motion,
              updated_at = now()
       RETURNING user_id`,
      [userId, input.language, input.theme, input.reduceMotion],
    );

    if (!result.rows[0]) throw new SettingsStorageNotReadyError();
    return readSettingsRecordsWithUser(client, userId);
  });
}

export function updateSettingsNotifications(userId: string, input: SettingsNotificationsInput) {
  return withSettingsTransaction(userId, async (client) => {
    const result = await client.query<{ user_id: string }>(
      `INSERT INTO public.user_notification_preferences
         (user_id, product_updates, weekly_report, coaching_reminders)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) DO UPDATE
          SET product_updates = EXCLUDED.product_updates,
              weekly_report = EXCLUDED.weekly_report,
              coaching_reminders = EXCLUDED.coaching_reminders,
              updated_at = now()
       RETURNING user_id`,
      [userId, input.productUpdates, input.weeklyReport, input.coachingReminders],
    );

    if (!result.rows[0]) throw new SettingsStorageNotReadyError();
    return readSettingsRecordsWithUser(client, userId);
  });
}
