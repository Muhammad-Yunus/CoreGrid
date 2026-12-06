import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { promisify } from 'util';

const scryptAsync = promisify(crypto.scrypt);

export interface SafePlatformUser {
  id: string;
  name: string;
  email: string;
  platformRole: 'IT_USERS' | 'APP_USERS';
  isPlatformAdmin: boolean;
  registrationOrder: number;
  registeredAt: string;
  linkedMemberId: string | null;
}

export interface AuthenticatedRequest extends Request {
  authUser?: SafePlatformUser;
  authTokenHash?: string;
}

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export async function hashPassword(password: string): Promise<string> {
  const saltHex = crypto.randomBytes(16).toString('hex');
  const derived = (await scryptAsync(password, saltHex, 64)) as Buffer;
  return `scrypt$${saltHex}$${derived.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string | null | undefined): Promise<boolean> {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, saltHex, hashHex] = parts;
  if (!saltHex || !hashHex) return false;
  try {
    const expected = Buffer.from(hashHex, 'hex');
    const derived = (await scryptAsync(password, saltHex, expected.length)) as Buffer;
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateSessionToken(): { rawToken: string; tokenHash: string; expiresAt: Date } {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  return { rawToken, tokenHash, expiresAt };
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length >= 16 ? token : null;
}

export function sanitizePlatformUserRow(row: {
  id: string;
  name: string;
  email: string;
  platformRole: string;
  isPlatformAdmin: boolean;
  registrationOrder: number;
  registeredAt: string;
  linkedMemberId?: string | null;
}): SafePlatformUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    platformRole: row.platformRole === 'IT_USERS' ? 'IT_USERS' : 'APP_USERS',
    isPlatformAdmin: Boolean(row.isPlatformAdmin),
    registrationOrder: row.registrationOrder,
    registeredAt: row.registeredAt,
    linkedMemberId: row.linkedMemberId ?? null,
  };
}

export function createRequireAuth(
  lookupSession: (tokenHash: string) => Promise<{ user: SafePlatformUser; tokenHash: string } | null>
) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const rawToken = extractBearerToken(req);
    if (!rawToken) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    try {
      const tokenHash = hashSessionToken(rawToken);
      const session = await lookupSession(tokenHash);
      if (!session) {
        res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
        return;
      }
      req.authUser = session.user;
      req.authTokenHash = session.tokenHash;
      next();
    } catch (err) {
      console.error('[Auth Verification Error]', err);
      res.status(500).json({ error: 'Unable to verify authentication session.' });
    }
  };
}

export function requireItUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.authUser.platformRole !== 'IT_USERS') {
    res.status(403).json({ error: 'Access denied: IT Users platform role is required.' });
    return;
  }
  next();
}

export function requirePlatformAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!req.authUser.isPlatformAdmin) {
    res.status(403).json({
      error: 'Access denied: Only the Platform Administrator (#1) can perform this action.',
    });
    return;
  }
  next();
}
