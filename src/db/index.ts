import { asc, desc, eq, gt, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { SafePlatformUser, sanitizePlatformUserRow } from './auth.ts';
import * as schema from './schema.ts';

const { Pool } = pg;

let poolInstance: pg.Pool | null = null;
let schemaInitPromise: Promise<void> | null = null;

function cleanEnv(val: string | undefined): string {
  const trimmed = (val ?? '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function getSchemaName(): string {
  const raw = cleanEnv(process.env.DB_SCHEMA) || 'coregrid';
  return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(raw) ? raw : 'coregrid';
}

export function isDatabaseConfigured(): boolean {
  return Boolean(
    cleanEnv(process.env.DB_HOST) &&
      cleanEnv(process.env.DB_USER) &&
      cleanEnv(process.env.DB_PASSWORD)
  );
}

export function getPool(): pg.Pool {
  if (!isDatabaseConfigured()) {
    throw new Error('PostgreSQL environment variables (DB_HOST, DB_USER, DB_PASSWORD) are not configured.');
  }
  if (!poolInstance) {
    const sslEnv = cleanEnv(process.env.DB_SSL).toLowerCase();
    poolInstance = new Pool({
      host: cleanEnv(process.env.DB_HOST),
      port: Number(cleanEnv(process.env.DB_PORT) || 5432),
      database: cleanEnv(process.env.DB_NAME) || 'postgres',
      user: cleanEnv(process.env.DB_USER),
      password: cleanEnv(process.env.DB_PASSWORD),
      ssl: sslEnv === 'false' ? false : { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
    });
    poolInstance.on('error', () => {
      // Prevent unhandled Pool EventEmitter error events from crashing Node
    });
  }
  return poolInstance;
}

export function extractDbErrorMessage(err: unknown): string {
  if (!err || typeof err !== 'object') return 'Database connection failed';
  const e = err as { message?: string; code?: string; cause?: unknown };
  if (e.cause) {
    const inner = extractDbErrorMessage(e.cause);
    if (inner && inner !== 'Database connection failed') return inner;
  }
  return e.message || 'Database connection failed';
}

export function getDb() {
  return drizzle(getPool(), { schema });
}

export async function ensureCoreGridSchema(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  if (!schemaInitPromise) {
    schemaInitPromise = (async () => {
      const pool = getPool();
      const s = getSchemaName();
      await pool.query(`CREATE SCHEMA IF NOT EXISTS "${s}"`);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS "${s}"."workspaces" (
          "id" text PRIMARY KEY,
          "name" text NOT NULL,
          "description" text NOT NULL DEFAULT '',
          "data" jsonb NOT NULL,
          "updated_at" timestamptz NOT NULL DEFAULT now()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS "${s}"."commits" (
          "id" text PRIMARY KEY,
          "workspace_id" text NOT NULL REFERENCES "${s}"."workspaces"("id") ON DELETE CASCADE,
          "parent_id" text,
          "message" text NOT NULL,
          "author" text NOT NULL,
          "timestamp" text NOT NULL,
          "type" text NOT NULL,
          "change_count" integer NOT NULL DEFAULT 0,
          "diff_summary" jsonb NOT NULL,
          "snapshot" jsonb NOT NULL
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS "${s}"."platform_users" (
          "id" text PRIMARY KEY,
          "name" text NOT NULL,
          "email" text NOT NULL UNIQUE,
          "password_hash" text,
          "platform_role" text NOT NULL DEFAULT 'APP_USERS',
          "is_platform_admin" boolean NOT NULL DEFAULT false,
          "registration_order" integer NOT NULL,
          "registered_at" text NOT NULL,
          "linked_member_id" text
        );
      `);
      // Migrate existing pre-auth schema & reset legacy passwordless mock/seeded admins to 0
      await pool.query(`
        ALTER TABLE "${s}"."platform_users"
        ADD COLUMN IF NOT EXISTS "password_hash" text;
      `);
      await pool.query(`
        DELETE FROM "${s}"."platform_users"
        WHERE "password_hash" IS NULL;
      `);
      await pool.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS "idx_coregrid_single_platform_admin"
        ON "${s}"."platform_users" ("is_platform_admin")
        WHERE "is_platform_admin" = true;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS "${s}"."auth_sessions" (
          "token_hash" text PRIMARY KEY,
          "user_id" text NOT NULL REFERENCES "${s}"."platform_users"("id") ON DELETE CASCADE,
          "created_at" timestamptz NOT NULL DEFAULT now(),
          "expires_at" timestamptz NOT NULL
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS "${s}"."version_settings" (
          "id" text PRIMARY KEY DEFAULT 'default',
          "settings" jsonb NOT NULL,
          "updated_at" timestamptz NOT NULL DEFAULT now()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS "${s}"."global_configs" (
          "id" text PRIMARY KEY DEFAULT 'default',
          "configs" jsonb NOT NULL,
          "updated_at" timestamptz NOT NULL DEFAULT now()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS "${s}"."global_org_directory" (
          "id" text PRIMARY KEY DEFAULT 'default',
          "directory" jsonb NOT NULL,
          "updated_at" timestamptz NOT NULL DEFAULT now()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS "${s}"."binary_objects" (
          "id" text PRIMARY KEY,
          "object_key" text NOT NULL UNIQUE,
          "bucket" text NOT NULL,
          "workspace_id" text NOT NULL,
          "collection_id" text NOT NULL,
          "record_id" text,
          "field_name" text NOT NULL,
          "file_name" text NOT NULL,
          "mime_type" text NOT NULL,
          "size_bytes" integer NOT NULL,
          "etag" text,
          "created_at" timestamptz NOT NULL DEFAULT now()
        );
      `);
    })().catch((err) => {
      schemaInitPromise = null;
      throw new Error('Failed to initialize PostgreSQL coregrid schema', { cause: err });
    });
  }
  await schemaInitPromise;
}

const safeUserSelect = {
  id: schema.platformUsers.id,
  name: schema.platformUsers.name,
  email: schema.platformUsers.email,
  platformRole: schema.platformUsers.platformRole,
  isPlatformAdmin: schema.platformUsers.isPlatformAdmin,
  registrationOrder: schema.platformUsers.registrationOrder,
  registeredAt: schema.platformUsers.registeredAt,
  linkedMemberId: schema.platformUsers.linkedMemberId,
};

export async function getAuthStatus(): Promise<{
  hasUsers: boolean;
  hasAdmin: boolean;
  userCount: number;
}> {
  await ensureCoreGridSchema();
  const db = getDb();
  const rows = await db.select(safeUserSelect).from(schema.platformUsers);
  const hasAdmin = rows.some((u) => u.isPlatformAdmin);
  return {
    hasUsers: rows.length > 0,
    hasAdmin,
    userCount: rows.length,
  };
}

export async function registerUserAccount(input: {
  name: string;
  email: string;
  passwordHash: string;
  linkedMemberId?: string | null;
}): Promise<SafePlatformUser> {
  await ensureCoreGridSchema();
  const db = getDb();
  const s = getSchemaName();
  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();

  return await db.transaction(async (tx) => {
    // Serialize user registration so User #1 Platform Admin claim cannot race
    await tx.execute(sql.raw(`LOCK TABLE "${s}"."platform_users" IN SHARE ROW EXCLUSIVE MODE`));

    const existing = await tx
      .select({ id: schema.platformUsers.id, email: schema.platformUsers.email })
      .from(schema.platformUsers);

    if (existing.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error(`Email "${cleanEmail}" is already registered.`);
    }

    const existingFull = await tx
      .select({
        registrationOrder: schema.platformUsers.registrationOrder,
        isPlatformAdmin: schema.platformUsers.isPlatformAdmin,
      })
      .from(schema.platformUsers);

    const hasAdmin = existingFull.some((u) => u.isPlatformAdmin);
    const isFirstAdmin = existingFull.length === 0 && !hasAdmin;
    const maxOrder = existingFull.reduce((max, u) => Math.max(max, u.registrationOrder), 0);

    const created = {
      id: isFirstAdmin
        ? `plt_admin_${Date.now().toString(36)}`
        : `plt_usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      email: cleanEmail,
      passwordHash: input.passwordHash,
      platformRole: isFirstAdmin ? 'IT_USERS' : 'APP_USERS',
      isPlatformAdmin: isFirstAdmin,
      registrationOrder: isFirstAdmin ? 1 : maxOrder + 1,
      registeredAt: new Date().toISOString(),
      linkedMemberId: input.linkedMemberId ?? null,
    };

    await tx.insert(schema.platformUsers).values(created);
    return sanitizePlatformUserRow(created);
  });
}

export async function findUserForLogin(email: string): Promise<{
  user: SafePlatformUser;
  passwordHash: string | null;
} | null> {
  await ensureCoreGridSchema();
  const db = getDb();
  const cleanEmail = email.trim().toLowerCase();
  const rows = await db
    .select()
    .from(schema.platformUsers)
    .where(sql`LOWER(${schema.platformUsers.email}) = ${cleanEmail}`);
  const row = rows[0];
  if (!row) return null;
  return {
    user: sanitizePlatformUserRow(row),
    passwordHash: row.passwordHash,
  };
}

export async function createAuthSession(userId: string, tokenHash: string, expiresAt: Date) {
  await ensureCoreGridSchema();
  const db = getDb();
  await db.insert(schema.authSessions).values({
    tokenHash,
    userId,
    expiresAt,
  });
}

export async function findAuthSessionByTokenHash(tokenHash: string): Promise<{
  user: SafePlatformUser;
  tokenHash: string;
} | null> {
  await ensureCoreGridSchema();
  const db = getDb();
  const now = new Date();
  const rows = await db
    .select({
      tokenHash: schema.authSessions.tokenHash,
      expiresAt: schema.authSessions.expiresAt,
      user: safeUserSelect,
    })
    .from(schema.authSessions)
    .innerJoin(schema.platformUsers, eq(schema.authSessions.userId, schema.platformUsers.id))
    .where(eq(schema.authSessions.tokenHash, tokenHash));

  const row = rows[0];
  if (!row) return null;
  if (row.expiresAt <= now) {
    await db.delete(schema.authSessions).where(eq(schema.authSessions.tokenHash, tokenHash));
    return null;
  }
  return {
    tokenHash: row.tokenHash,
    user: sanitizePlatformUserRow(row.user),
  };
}

export async function deleteAuthSessionByTokenHash(tokenHash: string) {
  await ensureCoreGridSchema();
  const db = getDb();
  await db.delete(schema.authSessions).where(eq(schema.authSessions.tokenHash, tokenHash));
}

export async function listSafePlatformUsers(): Promise<SafePlatformUser[]> {
  await ensureCoreGridSchema();
  const db = getDb();
  const rows = await db
    .select(safeUserSelect)
    .from(schema.platformUsers)
    .orderBy(asc(schema.platformUsers.registrationOrder));
  return rows.map(sanitizePlatformUserRow);
}

export async function updatePlatformUserRoleById(
  targetUserId: string,
  nextRole: 'IT_USERS' | 'APP_USERS'
): Promise<SafePlatformUser> {
  await ensureCoreGridSchema();
  const db = getDb();
  const rows = await db
    .select(safeUserSelect)
    .from(schema.platformUsers)
    .where(eq(schema.platformUsers.id, targetUserId));
  const target = rows[0];
  if (!target) {
    throw new Error('Target platform user not found.');
  }
  if (target.isPlatformAdmin && nextRole !== 'IT_USERS') {
    throw new Error('The first registered Platform Administrator must remain in IT Users.');
  }
  await db
    .update(schema.platformUsers)
    .set({ platformRole: nextRole })
    .where(eq(schema.platformUsers.id, targetUserId));
  return sanitizePlatformUserRow({ ...target, platformRole: nextRole });
}

export async function deletePlatformUserById(targetUserId: string): Promise<void> {
  await ensureCoreGridSchema();
  const db = getDb();
  const rows = await db
    .select(safeUserSelect)
    .from(schema.platformUsers)
    .where(eq(schema.platformUsers.id, targetUserId));
  const target = rows[0];
  if (!target) {
    throw new Error('Target platform user not found.');
  }
  if (target.isPlatformAdmin) {
    throw new Error('Cannot remove the Platform Administrator account.');
  }
  await db.delete(schema.platformUsers).where(eq(schema.platformUsers.id, targetUserId));
}

export async function loadBootstrapData() {
  try {
    await ensureCoreGridSchema();
    const db = getDb();
    // Periodically clean expired sessions during bootstrap loads
    await db.delete(schema.authSessions).where(gt(sql`now()`, schema.authSessions.expiresAt));

    const [wsRows, commitRows, userRows, settingsRows, globalConfigRows, globalOrgDirRows] =
      await Promise.all([
        db.select().from(schema.workspaces),
        db.select().from(schema.commits).orderBy(desc(schema.commits.timestamp)),
        db
          .select(safeUserSelect)
          .from(schema.platformUsers)
          .orderBy(asc(schema.platformUsers.registrationOrder)),
        db
          .select()
          .from(schema.versionSettings)
          .where(eq(schema.versionSettings.id, 'default')),
        db
          .select()
          .from(schema.globalConfigs)
          .where(eq(schema.globalConfigs.id, 'default')),
        db
          .select()
          .from(schema.globalOrgDirectory)
          .where(eq(schema.globalOrgDirectory.id, 'default')),
      ]);
    return {
      workspaces: wsRows.map((r) => r.data),
      commits: commitRows,
      platformUsers: userRows.map(sanitizePlatformUserRow),
      versionSettings: settingsRows[0]?.settings ?? null,
      globalConfigs: globalConfigRows[0]?.configs ?? null,
      globalOrgDirectory: globalOrgDirRows[0]?.directory ?? null,
    };
  } catch (err) {
    throw new Error('Failed to load CoreGrid bootstrap state from PostgreSQL', { cause: err });
  }
}

export async function upsertWorkspaceRow(ws: {
  id: string;
  name: string;
  description?: string;
  [key: string]: unknown;
}) {
  try {
    await ensureCoreGridSchema();
    const db = getDb();
    await db
      .insert(schema.workspaces)
      .values({
        id: ws.id,
        name: ws.name || 'Workspace',
        description: ws.description || '',
        data: ws,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.workspaces.id,
        set: {
          name: ws.name || 'Workspace',
          description: ws.description || '',
          data: ws,
          updatedAt: new Date(),
        },
      });
  } catch (err) {
    throw new Error(`Failed to persist workspace "${ws.id}"`, { cause: err });
  }
}

export async function deleteWorkspaceRow(workspaceId: string) {
  try {
    await ensureCoreGridSchema();
    const db = getDb();
    await db.delete(schema.workspaces).where(eq(schema.workspaces.id, workspaceId));
  } catch (err) {
    throw new Error(`Failed to delete workspace "${workspaceId}"`, { cause: err });
  }
}

export async function insertCommitRow(commit: {
  id: string;
  workspaceId: string;
  parentId: string | null;
  message: string;
  author: string;
  timestamp: string;
  type: string;
  changeCount: number;
  diffSummary: unknown[];
  snapshot: Record<string, unknown>;
}) {
  try {
    await ensureCoreGridSchema();
    const db = getDb();
    await db
      .insert(schema.commits)
      .values({
        id: commit.id,
        workspaceId: commit.workspaceId,
        parentId: commit.parentId,
        message: commit.message,
        author: commit.author,
        timestamp: commit.timestamp,
        type: commit.type,
        changeCount: commit.changeCount,
        diffSummary: commit.diffSummary,
        snapshot: commit.snapshot,
      })
      .onConflictDoNothing({ target: schema.commits.id });
  } catch (err) {
    throw new Error(`Failed to save commit "${commit.id}"`, { cause: err });
  }
}

export async function upsertVersionSettingsRow(settings: Record<string, unknown>) {
  try {
    await ensureCoreGridSchema();
    const db = getDb();
    await db
      .insert(schema.versionSettings)
      .values({
        id: 'default',
        settings,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.versionSettings.id,
        set: {
          settings,
          updatedAt: new Date(),
        },
      });
  } catch (err) {
    throw new Error('Failed to save versioning settings to PostgreSQL', { cause: err });
  }
}

export async function upsertGlobalConfigsRow(configs: unknown[]) {
  try {
    await ensureCoreGridSchema();
    const db = getDb();
    await db
      .insert(schema.globalConfigs)
      .values({
        id: 'default',
        configs,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.globalConfigs.id,
        set: {
          configs,
          updatedAt: new Date(),
        },
      });
  } catch (err) {
    throw new Error('Failed to save global configurations to PostgreSQL', { cause: err });
  }
}

export async function upsertGlobalOrgDirectoryRow(directory: Record<string, unknown>) {
  try {
    await ensureCoreGridSchema();
    const db = getDb();
    await db
      .insert(schema.globalOrgDirectory)
      .values({
        id: 'default',
        directory,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.globalOrgDirectory.id,
        set: {
          directory,
          updatedAt: new Date(),
        },
      });
  } catch (err) {
    throw new Error('Failed to save global org directory to PostgreSQL', { cause: err });
  }
}

export async function recordBinaryObjectMetadata(meta: {
  id: string;
  objectKey: string;
  bucket: string;
  workspaceId: string;
  collectionId: string;
  recordId?: string | null;
  fieldName: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  etag?: string | null;
}) {
  try {
    await ensureCoreGridSchema();
    const db = getDb();
    await db
      .insert(schema.binaryObjects)
      .values({
        id: meta.id,
        objectKey: meta.objectKey,
        bucket: meta.bucket,
        workspaceId: meta.workspaceId,
        collectionId: meta.collectionId,
        recordId: meta.recordId ?? null,
        fieldName: meta.fieldName,
        fileName: meta.fileName,
        mimeType: meta.mimeType,
        sizeBytes: meta.sizeBytes,
        etag: meta.etag ?? null,
      })
      .onConflictDoNothing({ target: schema.binaryObjects.objectKey });
  } catch (err) {
    throw new Error(`Failed to record binary metadata for "${meta.objectKey}"`, { cause: err });
  }
}

export async function deleteBinaryObjectMetadata(objectKey: string) {
  try {
    await ensureCoreGridSchema();
    const db = getDb();
    await db.delete(schema.binaryObjects).where(eq(schema.binaryObjects.objectKey, objectKey));
  } catch (err) {
    throw new Error(`Failed to remove binary metadata for "${objectKey}"`, { cause: err });
  }
}
