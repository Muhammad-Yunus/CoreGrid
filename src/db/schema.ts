import { boolean, integer, jsonb, pgSchema, text, timestamp } from 'drizzle-orm/pg-core';

const schemaName = process.env.DB_SCHEMA?.trim() || 'coregrid';
export const coregridSchema = pgSchema(schemaName);

export const workspaces = coregridSchema.table('workspaces', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const commits = coregridSchema.table('commits', {
  id: text('id').primaryKey(),
  workspaceId: text('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  parentId: text('parent_id'),
  message: text('message').notNull(),
  author: text('author').notNull(),
  timestamp: text('timestamp').notNull(),
  type: text('type').notNull(),
  changeCount: integer('change_count').notNull().default(0),
  diffSummary: jsonb('diff_summary').$type<unknown[]>().notNull(),
  snapshot: jsonb('snapshot').$type<Record<string, unknown>>().notNull(),
});

export const platformUsers = coregridSchema.table('platform_users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  platformRole: text('platform_role').notNull().default('APP_USERS'),
  isPlatformAdmin: boolean('is_platform_admin').notNull().default(false),
  registrationOrder: integer('registration_order').notNull(),
  registeredAt: text('registered_at').notNull(),
  linkedMemberId: text('linked_member_id'),
});

export const authSessions = coregridSchema.table('auth_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => platformUsers.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

export const versionSettings = coregridSchema.table('version_settings', {
  id: text('id').primaryKey().default('default'),
  settings: jsonb('settings').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const globalConfigs = coregridSchema.table('global_configs', {
  id: text('id').primaryKey().default('default'),
  configs: jsonb('configs').$type<unknown[]>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const globalOrgDirectory = coregridSchema.table('global_org_directory', {
  id: text('id').primaryKey().default('default'),
  directory: jsonb('directory').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const binaryObjects = coregridSchema.table('binary_objects', {
  id: text('id').primaryKey(),
  objectKey: text('object_key').notNull().unique(),
  bucket: text('bucket').notNull(),
  workspaceId: text('workspace_id').notNull(),
  collectionId: text('collection_id').notNull(),
  recordId: text('record_id'),
  fieldName: text('field_name').notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  etag: text('etag'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
