import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import {
  AuthenticatedRequest,
  createRequireAuth,
  generateSessionToken,
  hashPassword,
  requireItUser,
  requirePlatformAdmin,
  verifyPassword,
} from './src/db/auth.ts';
import {
  createAuthSession,
  deleteAuthSessionByTokenHash,
  deleteBinaryObjectMetadata,
  deletePlatformUserById,
  deleteWorkspaceRow,
  ensureCoreGridSchema,
  extractDbErrorMessage,
  findAuthSessionByTokenHash,
  findUserForLogin,
  getAuthStatus,
  insertCommitRow,
  isDatabaseConfigured,
  listSafePlatformUsers,
  loadBootstrapData,
  recordBinaryObjectMetadata,
  registerUserAccount,
  updatePlatformUserRoleById,
  upsertGlobalConfigsRow,
  upsertGlobalOrgDirectoryRow,
  upsertVersionSettingsRow,
  upsertWorkspaceRow,
} from './src/db/index.ts';
import {
  deleteBinaryFromRustFs,
  downloadBinaryFromRustFs,
  isRustFsConfigured,
  isValidObjectKey,
  uploadBinaryToRustFs,
} from './src/db/rustfs.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB max per binary object
  },
});

const requireAuth = createRequireAuth(findAuthSessionByTokenHash);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health & capability endpoint (never exposes secrets)
  app.get('/api/health', async (_req, res) => {
    const databaseConfigured = isDatabaseConfigured();
    const rustfsConfigured = isRustFsConfigured();
    let databaseReady = false;
    let dbStatusMessage: string | null = null;
    if (databaseConfigured) {
      try {
        await ensureCoreGridSchema();
        databaseReady = true;
      } catch (err) {
        databaseReady = false;
        dbStatusMessage = extractDbErrorMessage(err);
      }
    }
    res.json({
      ok: true,
      databaseConfigured,
      databaseReady,
      dbStatusMessage,
      rustfsConfigured,
      schema: process.env.DB_SCHEMA?.trim() || 'coregrid',
      bucket: process.env.RUSTFS_BUCKET?.trim() || 'coregrid',
    });
  });

  // Public auth status check (only exposes whether any users / admin exist, never user details)
  app.get('/api/auth/status', async (_req, res) => {
    const databaseConfigured = isDatabaseConfigured();
    if (!databaseConfigured) {
      res.status(200).json({
        databaseConfigured: false,
        databaseReady: false,
        hasUsers: false,
        hasAdmin: false,
        userCount: 0,
      });
      return;
    }
    try {
      const status = await getAuthStatus();
      res.json({
        databaseConfigured: true,
        databaseReady: true,
        ...status,
      });
    } catch (err) {
      res.status(200).json({
        databaseConfigured: true,
        databaseReady: false,
        hasUsers: false,
        hasAdmin: false,
        userCount: 0,
        error: extractDbErrorMessage(err),
      });
    }
  });

  // Register account (#1 becomes Platform Administrator + IT Users; #2+ default to App Users)
  app.post('/api/auth/register', async (req, res) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'PostgreSQL is not configured.' });
      return;
    }
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (name.length < 2 || name.length > 120) {
      res.status(400).json({ error: 'Full name must be between 2 and 120 characters.' });
      return;
    }
    if (!EMAIL_RE.test(email) || email.length > 200) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    try {
      const passwordHash = await hashPassword(password);
      const user = await registerUserAccount({ name, email, passwordHash });
      const { rawToken, tokenHash, expiresAt } = generateSessionToken();
      await createAuthSession(user.id, tokenHash, expiresAt);
      res.status(201).json({
        token: rawToken,
        user,
      });
    } catch (err) {
      const msg = extractDbErrorMessage(err);
      if (msg.toLowerCase().includes('already registered')) {
        res.status(409).json({ error: msg });
        return;
      }
      console.error('[Auth Register Error]', err);
      res.status(500).json({ error: 'Failed to register platform account.' });
    }
  });

  // Sign in with email & password -> issues Bearer token
  app.post('/api/auth/login', async (req, res) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'PostgreSQL is not configured.' });
      return;
    }
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!EMAIL_RE.test(email) || !password) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    try {
      const found = await findUserForLogin(email);
      if (!found || !found.passwordHash) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      const valid = await verifyPassword(password, found.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      const { rawToken, tokenHash, expiresAt } = generateSessionToken();
      await createAuthSession(found.user.id, tokenHash, expiresAt);
      res.json({
        token: rawToken,
        user: found.user,
      });
    } catch (err) {
      console.error('[Auth Login Error]', err);
      res.status(500).json({ error: 'Failed to sign in.' });
    }
  });

  // Current authenticated user
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.authUser });
  });

  // Sign out -> invalidate Bearer session in PostgreSQL
  app.post('/api/auth/logout', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      if (req.authTokenHash) {
        await deleteAuthSessionByTokenHash(req.authTokenHash);
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('[Auth Logout Error]', err);
      res.status(500).json({ error: 'Failed to sign out cleanly.' });
    }
  });

  // Load persisted state from PostgreSQL (schema: coregrid)
  app.get('/api/bootstrap', requireAuth, async (_req: AuthenticatedRequest, res) => {
    if (!isDatabaseConfigured()) {
      res.status(200).json({
        configured: false,
        databaseConfigured: false,
        databaseReady: false,
      });
      return;
    }
    try {
      const data = await loadBootstrapData();
      res.json({
        configured: true,
        databaseConfigured: true,
        databaseReady: true,
        ...data,
      });
    } catch (err) {
      const reason = extractDbErrorMessage(err);
      res.status(200).json({
        configured: false,
        databaseConfigured: true,
        databaseReady: false,
        error: reason,
      });
    }
  });

  // Initial idempotent workspace seed into PostgreSQL when workspaces table is empty
  app.post(
    '/api/bootstrap/seed',
    requireAuth,
    requireItUser,
    async (req: AuthenticatedRequest, res) => {
      if (!isDatabaseConfigured()) {
        res.status(503).json({ error: 'PostgreSQL is not configured.' });
        return;
      }
      try {
        const { workspaces, commits, versionSettings, globalConfigs, globalOrgDirectory } =
          req.body ?? {};
        if (Array.isArray(workspaces)) {
          for (const ws of workspaces) {
            if (ws && typeof ws.id === 'string') {
              await upsertWorkspaceRow(ws);
            }
          }
        }
        if (Array.isArray(commits)) {
          for (const c of commits) {
            if (c && typeof c.id === 'string' && typeof c.workspaceId === 'string') {
              await insertCommitRow(c);
            }
          }
        }
        if (versionSettings && typeof versionSettings === 'object') {
          await upsertVersionSettingsRow(versionSettings);
        }
        if (Array.isArray(globalConfigs)) {
          await upsertGlobalConfigsRow(globalConfigs);
        }
        if (globalOrgDirectory && typeof globalOrgDirectory === 'object') {
          await upsertGlobalOrgDirectoryRow(globalOrgDirectory);
        }
        res.json({ ok: true });
      } catch (err) {
        console.error('[DB Seed Error]', err);
        res.status(500).json({ error: 'Failed to seed CoreGrid database.' });
      }
    }
  );

  // Upsert workspace (App Users can transact runtime records; IT Users can update schema/design)
  app.put('/api/workspaces/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'PostgreSQL is not configured.' });
      return;
    }
    const id = req.params.id;
    const ws = req.body;
    if (!ws || typeof ws !== 'object' || ws.id !== id) {
      res.status(400).json({ error: 'Workspace payload does not match route id.' });
      return;
    }
    try {
      await upsertWorkspaceRow(ws);
      res.json({ ok: true, id });
    } catch (err) {
      console.error('[Workspace Save Error]', err);
      res.status(500).json({ error: 'Failed to save workspace.' });
    }
  });

  app.delete(
    '/api/workspaces/:id',
    requireAuth,
    requireItUser,
    async (req: AuthenticatedRequest, res) => {
      if (!isDatabaseConfigured()) {
        res.status(503).json({ error: 'PostgreSQL is not configured.' });
        return;
      }
      try {
        await deleteWorkspaceRow(req.params.id);
        res.json({ ok: true });
      } catch (err) {
        console.error('[Workspace Delete Error]', err);
        res.status(500).json({ error: 'Failed to delete workspace.' });
      }
    }
  );

  // Append commit snapshot (IT Users only)
  app.post('/api/commits', requireAuth, requireItUser, async (req: AuthenticatedRequest, res) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'PostgreSQL is not configured.' });
      return;
    }
    const commit = req.body;
    if (!commit || typeof commit.id !== 'string' || typeof commit.workspaceId !== 'string') {
      res.status(400).json({ error: 'Invalid commit payload.' });
      return;
    }
    try {
      await insertCommitRow(commit);
      res.status(201).json({ ok: true, id: commit.id });
    } catch (err) {
      console.error('[Commit Insert Error]', err);
      res.status(500).json({ error: 'Failed to persist commit.' });
    }
  });

  // Platform Users governance endpoints (protected + server-enforced Admin #1 rules)
  app.get('/api/platform-users', requireAuth, async (_req: AuthenticatedRequest, res) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'PostgreSQL is not configured.' });
      return;
    }
    try {
      const users = await listSafePlatformUsers();
      res.json({ users });
    } catch (err) {
      console.error('[Platform Users List Error]', err);
      res.status(500).json({ error: 'Failed to load platform users.' });
    }
  });

  // Admin creates a new user account with explicit credentials (defaults to APP_USERS)
  app.post(
    '/api/platform-users',
    requireAuth,
    requirePlatformAdmin,
    async (req: AuthenticatedRequest, res) => {
      if (!isDatabaseConfigured()) {
        res.status(503).json({ error: 'PostgreSQL is not configured.' });
        return;
      }
      const name = String(req.body?.name ?? '').trim();
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');
      const linkedMemberId = req.body?.linkedMemberId
        ? String(req.body.linkedMemberId)
        : null;

      if (name.length < 2 || name.length > 120) {
        res.status(400).json({ error: 'Full name must be between 2 and 120 characters.' });
        return;
      }
      if (!EMAIL_RE.test(email) || email.length > 200) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Initial password must be between 8 and 128 characters.' });
        return;
      }

      try {
        const passwordHash = await hashPassword(password);
        const user = await registerUserAccount({
          name,
          email,
          passwordHash,
          linkedMemberId,
        });
        res.status(201).json({ user });
      } catch (err) {
        const msg = extractDbErrorMessage(err);
        if (msg.toLowerCase().includes('already registered')) {
          res.status(409).json({ error: msg });
          return;
        }
        console.error('[Platform User Create Error]', err);
        res.status(500).json({ error: 'Failed to create platform user.' });
      }
    }
  );

  app.patch(
    '/api/platform-users/:id/role',
    requireAuth,
    requirePlatformAdmin,
    async (req: AuthenticatedRequest, res) => {
      if (!isDatabaseConfigured()) {
        res.status(503).json({ error: 'PostgreSQL is not configured.' });
        return;
      }
      const nextRole = req.body?.platformRole;
      if (nextRole !== 'IT_USERS' && nextRole !== 'APP_USERS') {
        res.status(400).json({ error: 'Invalid platformRole. Expected IT_USERS or APP_USERS.' });
        return;
      }
      try {
        const user = await updatePlatformUserRoleById(req.params.id, nextRole);
        res.json({ user });
      } catch (err) {
        const msg = extractDbErrorMessage(err);
        res.status(400).json({ error: msg });
      }
    }
  );

  app.delete(
    '/api/platform-users/:id',
    requireAuth,
    requirePlatformAdmin,
    async (req: AuthenticatedRequest, res) => {
      if (!isDatabaseConfigured()) {
        res.status(503).json({ error: 'PostgreSQL is not configured.' });
        return;
      }
      try {
        await deletePlatformUserById(req.params.id);
        res.json({ ok: true });
      } catch (err) {
        const msg = extractDbErrorMessage(err);
        res.status(400).json({ error: msg });
      }
    }
  );

  // Save versioning settings (IT Users only)
  app.put(
    '/api/version-settings',
    requireAuth,
    requireItUser,
    async (req: AuthenticatedRequest, res) => {
      if (!isDatabaseConfigured()) {
        res.status(503).json({ error: 'PostgreSQL is not configured.' });
        return;
      }
      const settings = req.body;
      if (!settings || typeof settings !== 'object') {
        res.status(400).json({ error: 'Invalid settings payload.' });
        return;
      }
      try {
        await upsertVersionSettingsRow(settings);
        res.json({ ok: true });
      } catch (err) {
        console.error('[Version Settings Error]', err);
        res.status(500).json({ error: 'Failed to persist version settings.' });
      }
    }
  );

  // Save global platform integration configurations (IT Users only)
  app.put(
    '/api/global-configs',
    requireAuth,
    requireItUser,
    async (req: AuthenticatedRequest, res) => {
      if (!isDatabaseConfigured()) {
        res.status(503).json({ error: 'PostgreSQL is not configured.' });
        return;
      }
      const configs = req.body?.configs;
      if (!Array.isArray(configs)) {
        res.status(400).json({ error: 'Expected "configs" array.' });
        return;
      }
      try {
        await upsertGlobalConfigsRow(configs);
        res.json({ ok: true, count: configs.length });
      } catch (err) {
        console.error('[Global Configs Error]', err);
        res.status(500).json({ error: 'Failed to persist global configurations.' });
      }
    }
  );

  // Save global cross-workspace Org Directory (Org Groups, Positions & Employees) (IT Users only)
  app.put(
    '/api/global-org-directory',
    requireAuth,
    requireItUser,
    async (req: AuthenticatedRequest, res) => {
      if (!isDatabaseConfigured()) {
        res.status(503).json({ error: 'PostgreSQL is not configured.' });
        return;
      }
      const dir = req.body?.directory;
      if (
        !dir ||
        typeof dir !== 'object' ||
        !Array.isArray(dir.orgGroups) ||
        !Array.isArray(dir.positions) ||
        !Array.isArray(dir.employees)
      ) {
        res.status(400).json({
          error: 'Expected "directory" object with orgGroups, positions, and employees arrays.',
        });
        return;
      }
      try {
        await upsertGlobalOrgDirectoryRow(dir);
        res.json({ ok: true });
      } catch (err) {
        console.error('[Global Org Directory Error]', err);
        res.status(500).json({ error: 'Failed to persist global org directory.' });
      }
    }
  );

  // Binary object upload -> RustFS + metadata in PostgreSQL (coregrid.binary_objects)
  app.post(
    '/api/storage/binary',
    requireAuth,
    upload.single('file'),
    async (req: AuthenticatedRequest, res) => {
      if (!isRustFsConfigured()) {
        res.status(503).json({
          error: 'RustFS object storage is not configured in server environment.',
        });
        return;
      }
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'No binary file uploaded.' });
        return;
      }
      const workspaceId = String(req.body?.workspaceId || 'default');
      const collectionId = String(req.body?.collectionId || 'records');
      const fieldName = String(req.body?.fieldName || 'attachment');
      const recordId = req.body?.recordId ? String(req.body.recordId) : null;

      try {
        const uploaded = await uploadBinaryToRustFs({
          buffer: file.buffer,
          fileName: file.originalname || 'upload.bin',
          mimeType: file.mimetype || 'application/octet-stream',
          workspaceId,
          collectionId,
          fieldName,
        });

        if (isDatabaseConfigured()) {
          await recordBinaryObjectMetadata({
            id: `bin_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
            objectKey: uploaded.objectKey,
            bucket: uploaded.bucket,
            workspaceId,
            collectionId,
            recordId,
            fieldName,
            fileName: uploaded.fileName,
            mimeType: uploaded.mimeType,
            sizeBytes: uploaded.sizeBytes,
            etag: uploaded.etag,
          });
        }

        res.status(201).json({
          ...uploaded,
          url: `/api/storage/binary/object?key=${encodeURIComponent(uploaded.objectKey)}`,
        });
      } catch (err) {
        console.error('[RustFS Upload Error]', err);
        res.status(500).json({ error: 'Failed to store binary object in RustFS.' });
      }
    }
  );

  // Binary object stream download -> RustFS (authenticated)
  app.get(
    '/api/storage/binary/object',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      if (!isRustFsConfigured()) {
        res.status(503).json({ error: 'RustFS object storage is not configured.' });
        return;
      }
      const objectKey = String(req.query.key || '');
      if (!isValidObjectKey(objectKey)) {
        res.status(400).json({ error: 'Invalid binary object key.' });
        return;
      }
      try {
        const s3Res = await downloadBinaryFromRustFs(objectKey);
        const rawName = objectKey.split('/').pop() || 'file.bin';
        const safeDownloadName = rawName.replace(/["\r\n]/g, '_');

        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Type', s3Res.ContentType || 'application/octet-stream');
        if (s3Res.ContentLength !== undefined) {
          res.setHeader('Content-Length', String(s3Res.ContentLength));
        }
        const inline = req.query.inline === '1';
        res.setHeader(
          'Content-Disposition',
          `${inline ? 'inline' : 'attachment'}; filename="${safeDownloadName}"`
        );

        if (!s3Res.Body) {
          res.status(404).json({ error: 'Binary object body is empty.' });
          return;
        }

        if (s3Res.Body instanceof Readable) {
          s3Res.Body.pipe(res);
        } else {
          const bytes = await s3Res.Body.transformToByteArray();
          res.send(Buffer.from(bytes));
        }
      } catch (err) {
        console.error('[RustFS Download Error]', err);
        res.status(404).json({ error: 'Binary object not found in RustFS.' });
      }
    }
  );

  // Binary object delete -> RustFS + metadata cleanup (authenticated)
  app.delete(
    '/api/storage/binary/object',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      if (!isRustFsConfigured()) {
        res.status(503).json({ error: 'RustFS object storage is not configured.' });
        return;
      }
      const objectKey = String(req.query.key || '');
      if (!isValidObjectKey(objectKey)) {
        res.status(400).json({ error: 'Invalid binary object key.' });
        return;
      }
      try {
        await deleteBinaryFromRustFs(objectKey);
        if (isDatabaseConfigured()) {
          await deleteBinaryObjectMetadata(objectKey);
        }
        res.json({ ok: true });
      } catch (err) {
        console.error('[RustFS Delete Error]', err);
        res.status(500).json({ error: 'Failed to delete binary object from RustFS.' });
      }
    }
  );

  // JSON 404 for unknown /api routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.use('*', async (req, res, next) => {
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(indexPath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CoreGrid server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CoreGrid server:', err);
  process.exit(1);
});
