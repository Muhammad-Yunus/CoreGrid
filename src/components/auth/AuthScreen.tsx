import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  Database,
  Grid2x2,
  Loader2,
  Lock,
  LogIn,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';

interface AuthScreenProps {
  checking: boolean;
  databaseConfigured: boolean;
  databaseReady: boolean;
  dbError: string | null;
  hasUsers: boolean;
  hasAdmin: boolean;
  onLogin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  onRegister: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onRetryStatus: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  checking,
  databaseConfigured,
  databaseReady,
  dbError,
  hasUsers,
  hasAdmin,
  onLogin,
  onRegister,
  onRetryStatus,
}) => {
  const needsAdminSetup = !hasUsers || !hasAdmin;
  const [tab, setTab] = useState<'login' | 'register'>(needsAdminSetup ? 'register' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveTab = needsAdminSetup ? 'register' : tab;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (effectiveTab === 'register') {
      if (name.trim().length < 2) {
        setError('Full name must be at least 2 characters.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res =
        effectiveTab === 'register'
          ? await onRegister(name.trim(), email.trim(), password)
          : await onLogin(email.trim(), password);
      if (!res.ok) {
        setError(res.error || 'Authentication failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-md space-y-5">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
            <Grid2x2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 font-display">
              CoreGrid Platform
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Low-Code Enterprise Platform · PostgreSQL + RustFS Backed
            </p>
          </div>
        </div>

        {/* Loading State */}
        {checking ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 flex flex-col items-center gap-3 shadow-xs">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            <p className="text-xs font-medium text-slate-600">
              Checking PostgreSQL authentication state...
            </p>
          </div>
        ) : !databaseConfigured || !databaseReady ? (
          <div className="bg-white border border-rose-200 rounded-xl p-6 space-y-3 shadow-xs">
            <div className="flex items-start gap-2.5">
              <Database className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-slate-900">
                  PostgreSQL Authentication Unavailable
                </h2>
                <p className="text-xs text-slate-600">
                  {dbError || 'Database connection is not ready. Verify DB_HOST, DB_USER, and DB_PASSWORD.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetryStatus}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-md hover:bg-slate-100"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Connection Check
            </button>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            {/* First-Run Platform Admin Banner when users/admin count is 0 */}
            {needsAdminSetup ? (
              <div className="px-6 py-4 bg-amber-50/80 border-b border-amber-200 flex items-start gap-3">
                <Crown className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-amber-900">
                    Platform Setup · 0 Administrators Registered
                  </div>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    Belum ada user terdaftar. Akun pertama yang diregister otomatis menjadi{' '}
                    <strong>Platform Administrator (#1)</strong> dengan role{' '}
                    <strong>IT Users</strong> (akses penuh ke Studio, Design Mode &amp; User Governance).
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50">
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setError(null);
                  }}
                  className={`py-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                    effectiveTab === 'login'
                      ? 'bg-white text-blue-700 border-blue-600'
                      : 'text-slate-500 border-transparent hover:text-slate-800'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('register');
                    setError(null);
                  }}
                  className={`py-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                    effectiveTab === 'register'
                      ? 'bg-white text-blue-700 border-blue-600'
                      : 'text-slate-500 border-transparent hover:text-slate-800'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Register Account
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {!needsAdminSetup && effectiveTab === 'register' && (
                <div className="px-3 py-2 rounded-md bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    Akun baru otomatis mendapat role default <strong>App Users</strong>. Hanya{' '}
                    <strong>Platform Administrator (#1)</strong> yang dapat mempromosikan ke{' '}
                    <strong>IT Users</strong>.
                  </span>
                </div>
              )}

              {error && (
                <div className="px-3 py-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {effectiveTab === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={needsAdminSetup ? 'e.g. Platform Administrator' : 'e.g. Nadia Kusuma'}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@company.io"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={effectiveTab === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={effectiveTab === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              {effectiveTab === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-60 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Authenticating...</span>
                  </>
                ) : needsAdminSetup ? (
                  <>
                    <Crown className="w-3.5 h-3.5" />
                    <span>Register Platform Administrator (#1)</span>
                  </>
                ) : effectiveTab === 'register' ? (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Create App User Account</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Sign In to CoreGrid</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Connected to PostgreSQL schema: coregrid</span>
        </div>
      </div>
    </div>
  );
};
