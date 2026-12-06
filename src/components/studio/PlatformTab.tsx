import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Crown,
  Loader2,
  Lock,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { PlatformRoleId, PlatformUser } from '../../types/coregrid';

interface PlatformTabProps {
  platformUsers: PlatformUser[];
  activePlatformUser: PlatformUser | null;
  isPlatformAdmin: boolean;
  onRegisterPlatformUser: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; user?: PlatformUser }>;
  onAssignPlatformRole: (
    targetUserId: string,
    nextRole: PlatformRoleId
  ) => Promise<{ ok: boolean; error?: string }>;
  onRemovePlatformUser: (
    targetUserId: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

export const PlatformTab: React.FC<PlatformTabProps> = ({
  platformUsers,
  activePlatformUser,
  isPlatformAdmin,
  onRegisterPlatformUser,
  onAssignPlatformRole,
  onRemovePlatformUser,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | PlatformRoleId>('ALL');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const sortedUsers = useMemo(
    () => [...platformUsers].sort((a, b) => a.registrationOrder - b.registrationOrder),
    [platformUsers]
  );

  const platformAdminUser = useMemo(
    () => sortedUsers.find((u) => u.isPlatformAdmin) ?? sortedUsers[0] ?? null,
    [sortedUsers]
  );

  const itUsersCount = useMemo(
    () => sortedUsers.filter((u) => u.platformRole === 'IT_USERS').length,
    [sortedUsers]
  );
  const appUsersCount = useMemo(
    () => sortedUsers.filter((u) => u.platformRole === 'APP_USERS').length,
    [sortedUsers]
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedUsers.filter((u) => {
      if (roleFilter !== 'ALL' && u.platformRole !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.platformRole.toLowerCase().includes(q)
      );
    });
  }, [sortedUsers, roleFilter, search]);

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPlatformAdmin) {
      showNotice('err', 'Only the Platform Administrator (#1) can create user accounts here.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await onRegisterPlatformUser(newName, newEmail, newPassword);
      if (!res.ok) {
        showNotice('err', res.error || 'Failed to register user.');
        return;
      }
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      showNotice(
        'ok',
        `Registered "${res.user?.name}" with default role App Users (#${res.user?.registrationOrder}).`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (user: PlatformUser, nextRole: PlatformRoleId) => {
    setBusyUserId(user.id);
    try {
      const res = await onAssignPlatformRole(user.id, nextRole);
      if (!res.ok) {
        showNotice('err', res.error || 'Failed to update platform role.');
        return;
      }
      showNotice(
        'ok',
        `Updated "${user.name}" platform role to ${nextRole === 'IT_USERS' ? 'IT Users' : 'App Users'}.`
      );
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRemove = async (user: PlatformUser) => {
    setBusyUserId(user.id);
    try {
      const res = await onRemovePlatformUser(user.id);
      if (!res.ok) {
        showNotice('err', res.error || 'Failed to remove user.');
        return;
      }
      showNotice('ok', `Removed platform user "${user.name}".`);
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Header & Governance Summary */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Platform Governance &amp; Platform Roles
                </h2>
              </div>
              <p className="text-xs text-slate-600 max-w-2xl">
                Pisahkan hak akses antara pengembang platform (<strong>IT Users</strong>) dan pengguna akhir aplikasi (<strong>App Users</strong>). Semua user yang diregistrasi otomatis mendapat role <strong>App Users</strong>; hanya <strong>Administrator Platform</strong> (user yang pertama kali diregister) yang dapat menetapkan role <strong>IT Users</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="px-3 py-1.5 rounded-md border border-slate-200 bg-slate-50 flex items-center gap-2">
                <Crown className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-slate-500">Platform Admin (#1):</span>
                <strong className="text-slate-900">{platformAdminUser?.name ?? '—'}</strong>
              </div>
              <div
                className={`px-3 py-1.5 rounded-md border flex items-center gap-1.5 font-medium ${
                  isPlatformAdmin
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                {isPlatformAdmin ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Signed In: Platform Admin (Can Assign IT Users)</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    <span>Signed In: Non-Admin (Role Assignment Locked)</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Two Platform Role Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="p-4 rounded-lg border border-blue-200 bg-blue-50/40 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-blue-700" />
                  <h3 className="text-sm font-semibold text-slate-900">IT Users</h3>
                  <span className="text-[10px] font-mono font-semibold text-blue-700 bg-white border border-blue-200 px-1.5 py-0.5 rounded">
                    IT_USERS
                  </span>
                </div>
                <span className="text-xs font-mono font-semibold text-blue-800 tabular-nums">
                  {itUsersCount} user(s)
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Developer &amp; platform builder role. Assigned exclusively by the first-registered Platform Administrator.
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-700 pt-1">
                <span>• Switch App Runtime ↔ Platform Studio</span>
                <span>• Toggle UI Design Mode (ON / OFF)</span>
                <span>• Create &amp; Reset Workspaces</span>
                <span>• Commit, Versioning &amp; Vault Config</span>
              </div>
            </div>

            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-slate-700" />
                  <h3 className="text-sm font-semibold text-slate-900">App Users</h3>
                  <span className="text-[10px] font-mono font-semibold text-slate-700 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                    DEFAULT ROLE
                  </span>
                </div>
                <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                  {appUsersCount} user(s)
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Standard business end-user role assigned automatically to every newly registered user.
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 pt-1">
                <span>• Transact in App Runtime only (Tables, Forms, Kanban, Approvals)</span>
                <span>• Cannot switch to Platform Studio</span>
                <span>• Cannot toggle UI Design Mode</span>
                <span>• Cannot Create Workspace</span>
              </div>
            </div>
          </div>
        </div>

        {notice && (
          <div
            className={`px-4 py-2.5 rounded-lg border text-xs flex items-center gap-2 ${
              notice.kind === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {notice.kind === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Register Platform User (Platform Admin Only) */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-blue-600" />
                Provision Platform User
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Every provisioned user receives real authenticated credentials and defaults to <strong>App Users</strong>. Users can also self-register from the Sign In page.
              </p>
            </div>
          </div>

          <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
            <div className="md:col-span-3">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                disabled={!isPlatformAdmin || submitting}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Nadia Kusuma"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:border-blue-500 disabled:bg-slate-100"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                disabled={!isPlatformAdmin || submitting}
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="nadia@company.io"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:border-blue-500 disabled:bg-slate-100"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Initial Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                disabled={!isPlatformAdmin || submitting}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:border-blue-500 disabled:bg-slate-100"
              />
            </div>

            <div className="md:col-span-1">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Default
              </label>
              <div className="px-2.5 py-2 text-[11px] font-mono bg-slate-100 border border-slate-200 rounded-md text-slate-700 truncate">
                App User
              </div>
            </div>

            <div className="md:col-span-2 flex items-end">
              <button
                type="submit"
                disabled={!isPlatformAdmin || submitting}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UserPlus className="w-3.5 h-3.5" />
                )}
                Register User
              </button>
            </div>
          </form>
        </div>

        {/* Users & IT Users Assignment Table */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Registered Users &amp; IT Users Assignment ({sortedUsers.length})
              </h3>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                {(
                  [
                    { id: 'ALL', label: `All (${sortedUsers.length})` },
                    { id: 'IT_USERS', label: `IT Users (${itUsersCount})` },
                    { id: 'APP_USERS', label: `App Users (${appUsersCount})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRoleFilter(f.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                      roleFilter === f.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user name or email..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-4 w-14">Reg #</th>
                  <th className="py-2.5 px-4">User</th>
                  <th className="py-2.5 px-4">Registered At</th>
                  <th className="py-2.5 px-4">Platform Role Assignment</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredUsers.map((user) => {
                  const isCurrent = activePlatformUser?.id === user.id;
                  const canEditThisUser = isPlatformAdmin && !user.isPlatformAdmin;
                  const isBusy = busyUserId === user.id;
                  return (
                    <tr
                      key={user.id}
                      className={isCurrent ? 'bg-blue-50/40' : 'hover:bg-slate-50/70'}
                    >
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-500">
                        #{user.registrationOrder}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-slate-900">{user.name}</span>
                          {user.isPlatformAdmin && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded">
                              <Crown className="w-2.5 h-2.5" />
                              Platform Admin (1st User)
                            </span>
                          )}
                          {isCurrent && (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
                              Signed In
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {user.email}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500 tabular-nums">
                        {new Date(user.registeredAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center p-0.5 rounded-md border border-slate-200 bg-slate-100">
                            <button
                              type="button"
                              disabled={!canEditThisUser || isBusy}
                              onClick={() => handleRoleChange(user, 'APP_USERS')}
                              title={
                                user.isPlatformAdmin
                                  ? 'Platform Administrator remains IT Users'
                                  : !isPlatformAdmin
                                  ? 'Only Platform Administrator can change roles'
                                  : 'Assign App Users role'
                              }
                              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                                user.platformRole === 'APP_USERS'
                                  ? 'bg-white text-slate-900 shadow-xs'
                                  : 'text-slate-500 hover:text-slate-900'
                              } disabled:opacity-70 disabled:cursor-not-allowed`}
                            >
                              App Users
                            </button>
                            <button
                              type="button"
                              disabled={!canEditThisUser || isBusy}
                              onClick={() => handleRoleChange(user, 'IT_USERS')}
                              title={
                                user.isPlatformAdmin
                                  ? 'Platform Administrator (IT Users)'
                                  : !isPlatformAdmin
                                  ? 'Only Platform Administrator (1st registered user) can assign IT Users'
                                  : 'Assign IT Users role'
                              }
                              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                                user.platformRole === 'IT_USERS'
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'text-slate-500 hover:text-slate-900'
                              } disabled:opacity-70 disabled:cursor-not-allowed`}
                            >
                              IT Users
                            </button>
                          </div>
                          {!canEditThisUser && (
                            <Lock
                              className="w-3.5 h-3.5 text-slate-400 shrink-0"
                              aria-label="Locked"
                            />
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isCurrent && (
                            <span className="text-[11px] text-emerald-700 font-medium px-2">
                              Current Session
                            </span>
                          )}
                          {isPlatformAdmin && !user.isPlatformAdmin && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRemove(user)}
                              title="Remove platform user"
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                      No platform users match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
