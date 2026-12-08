import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createProcurementWorkspace } from '../data/seedWorkspaces';
import {
  buildWorkspaceFromTemplate,
  createAssetOpnameWorkspace,
  createClinicCareWorkspace,
  createEcommerceOmsWorkspace,
  createEduLmsWorkspace,
  createHotelOpsWorkspace,
  createInsuranceClaimsWorkspace,
  createIotFleetWorkspace,
  createProjectPmoWorkspace,
  createRecruitmentWorkspace,
  createStyleGuideWorkspace,
  WorkspaceTemplateId,
} from '../data/workspaceTemplates';
import {
  getWorkspaceRoles,
  resolveEmployeeWorkspaceRole,
  validateAndNormalizeWorkspace,
} from '../engine/coreEngine';
import {
  cloneCleanSnapshot,
  computeWorkspaceDiff,
  createCommitRecord,
  DEFAULT_VERSIONING_SETTINGS,
  suggestCommitMessage,
} from '../engine/versionEngine';
import { authFetch, setInMemoryAuthToken } from '../lib/authClient';
import {
  ActorContext,
  CommitType,
  CoreGridWorkspace,
  GlobalEmployeeProfile,
  GlobalOrgDirectory,
  IntegrationConfig,
  OrgGroup,
  OrgMember,
  OrgPosition,
  PlatformRoleId,
  PlatformUser,
  RoleAssignmentRule,
  RoleId,
  VersioningSettings,
  WorkspaceCommit,
} from '../types/coregrid';

const STORAGE_KEY = 'coregrid_workspaces_v1';
const ACTIVE_ID_KEY = 'coregrid_active_workspace_id_v1';
const VERSIONS_KEY = 'coregrid_versions_v1';
const VERSION_SETTINGS_KEY = 'coregrid_version_settings_v1';
const LEGACY_PLATFORM_USERS_KEY = 'coregrid_platform_users_v1';
const LEGACY_ACTIVE_PLATFORM_USER_KEY = 'coregrid_active_platform_user_id_v1';
const GLOBAL_CONFIGS_KEY = 'coregrid_global_integration_configs_v1';
const GLOBAL_ORG_DIR_KEY = 'coregrid_global_org_directory_v1';

interface StoredState {
  workspaces: CoreGridWorkspace[];
  activeId: string;
}

export interface WorkspaceVersionBranch {
  headCommitId: string;
  commits: WorkspaceCommit[];
}

export interface AuthStatusState {
  checking: boolean;
  databaseConfigured: boolean;
  databaseReady: boolean;
  hasUsers: boolean;
  hasAdmin: boolean;
  error: string | null;
}

function clearLegacyUserCache() {
  try {
    localStorage.removeItem(LEGACY_PLATFORM_USERS_KEY);
    localStorage.removeItem(LEGACY_ACTIVE_PLATFORM_USER_KEY);
  } catch {
    // Ignore storage errors
  }
}

function loadInitialState(): StoredState {
  clearLegacyUserCache();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const activeId = localStorage.getItem(ACTIVE_ID_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const validWorkspaces: CoreGridWorkspace[] = [];
        for (const item of parsed) {
          const check = validateAndNormalizeWorkspace(item);
          if (check.valid) {
            validWorkspaces.push(check.workspace);
          }
        }
        if (validWorkspaces.length > 0) {
          const resolvedId =
            activeId && validWorkspaces.some((w) => w.id === activeId)
              ? activeId
              : validWorkspaces[0].id;
          return { workspaces: validWorkspaces, activeId: resolvedId };
        }
      }
    }
  } catch {
    // Fallback to seeded workspace if storage is corrupted
  }
  const seededProcurement = createProcurementWorkspace();
  const starterWorkspaces = [
    seededProcurement,
    createIotFleetWorkspace(),
    createRecruitmentWorkspace(),
    createAssetOpnameWorkspace(),
    createClinicCareWorkspace(),
    createEcommerceOmsWorkspace(),
    createProjectPmoWorkspace(),
    createHotelOpsWorkspace(),
    createEduLmsWorkspace(),
    createInsuranceClaimsWorkspace(),
    createStyleGuideWorkspace(),
  ];
  return { workspaces: starterWorkspaces, activeId: seededProcurement.id };
}

function resolveBranchOrderAndHead(wsCommits: WorkspaceCommit[]): WorkspaceVersionBranch {
  const byTimeDesc = [...wsCommits].sort((a, b) =>
    String(b.timestamp ?? '').localeCompare(String(a.timestamp ?? ''))
  );
  if (byTimeDesc.length <= 1) {
    return {
      headCommitId: byTimeDesc[0]?.id ?? '',
      commits: byTimeDesc,
    };
  }
  const referencedAsParent = new Set(
    byTimeDesc.map((c) => c.parentId).filter((id): id is string => Boolean(id))
  );
  const head = byTimeDesc.find((c) => !referencedAsParent.has(c.id)) ?? byTimeDesc[0];
  const byId = new Map(byTimeDesc.map((c) => [c.id, c]));

  const ordered: WorkspaceCommit[] = [];
  const visited = new Set<string>();
  let curr: WorkspaceCommit | undefined = head;
  while (curr && !visited.has(curr.id)) {
    ordered.push(curr);
    visited.add(curr.id);
    curr = curr.parentId ? byId.get(curr.parentId) : undefined;
  }
  for (const c of byTimeDesc) {
    if (!visited.has(c.id)) {
      ordered.push(c);
      visited.add(c.id);
    }
  }
  return {
    headCommitId: head.id,
    commits: ordered,
  };
}

function loadInitialVersionBranches(
  workspaces: CoreGridWorkspace[]
): Record<string, WorkspaceVersionBranch> {
  let parsed: Record<string, WorkspaceVersionBranch> = {};
  try {
    const raw = localStorage.getItem(VERSIONS_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        parsed = data as Record<string, WorkspaceVersionBranch>;
      }
    }
  } catch {
    parsed = {};
  }

  const next: Record<string, WorkspaceVersionBranch> = { ...parsed };
  for (const ws of workspaces) {
    const existing = next[ws.id];
    if (!existing || !Array.isArray(existing.commits) || existing.commits.length === 0) {
      const initCommit = createCommitRecord({
        parentCommit: null,
        workspace: ws,
        message: `Initial baseline for ${ws.name}`,
        author: 'System',
        type: 'init',
      });
      next[ws.id] = {
        headCommitId: initCommit.id,
        commits: [initCommit],
      };
    } else {
      next[ws.id] = resolveBranchOrderAndHead(existing.commits);
    }
  }
  return next;
}

function loadInitialVersionSettings(): VersioningSettings {
  try {
    const raw = localStorage.getItem(VERSION_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VersioningSettings>;
      return {
        autoCommitEnabled:
          typeof parsed.autoCommitEnabled === 'boolean'
            ? parsed.autoCommitEnabled
            : DEFAULT_VERSIONING_SETTINGS.autoCommitEnabled,
        promptAfterChanges:
          typeof parsed.promptAfterChanges === 'number' && parsed.promptAfterChanges >= 1
            ? parsed.promptAfterChanges
            : DEFAULT_VERSIONING_SETTINGS.promptAfterChanges,
        promptAfterSeconds:
          typeof parsed.promptAfterSeconds === 'number' && parsed.promptAfterSeconds >= 5
            ? parsed.promptAfterSeconds
            : DEFAULT_VERSIONING_SETTINGS.promptAfterSeconds,
        autoCommitAfterChanges:
          typeof parsed.autoCommitAfterChanges === 'number' && parsed.autoCommitAfterChanges >= 2
            ? parsed.autoCommitAfterChanges
            : DEFAULT_VERSIONING_SETTINGS.autoCommitAfterChanges,
        autoCommitIdleSeconds:
          typeof parsed.autoCommitIdleSeconds === 'number' && parsed.autoCommitIdleSeconds >= 5
            ? parsed.autoCommitIdleSeconds
            : DEFAULT_VERSIONING_SETTINGS.autoCommitIdleSeconds,
      };
    }
  } catch {
    // Use defaults
  }
  return DEFAULT_VERSIONING_SETTINGS;
}

function loadInitialGlobalConfigs(workspaces: CoreGridWorkspace[]): IntegrationConfig[] {
  try {
    const raw = localStorage.getItem(GLOBAL_CONFIGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (c): c is IntegrationConfig =>
            Boolean(c) && typeof c === 'object' && typeof (c as IntegrationConfig).id === 'string'
        );
      }
    }
  } catch {
    // Fallback to workspace/seed configs
  }

  const seen = new Set<string>();
  const collected: IntegrationConfig[] = [];
  for (const ws of workspaces) {
    for (const cfg of ws.integrationConfigs ?? []) {
      if (cfg?.id && !seen.has(cfg.id)) {
        seen.add(cfg.id);
        collected.push(cfg);
      }
    }
  }
  if (collected.length > 0) return collected;

  return createProcurementWorkspace().integrationConfigs ?? [];
}

function buildOrgDirectoryFromWorkspaces(
  workspaces: CoreGridWorkspace[],
  users: PlatformUser[] = []
): GlobalOrgDirectory {
  const groupMap = new Map<string, OrgGroup>();
  const posMap = new Map<string, OrgPosition>();
  const empMap = new Map<string, GlobalEmployeeProfile>();

  const usersByEmail = new Map(users.map((u) => [u.email.toLowerCase(), u]));
  const usersById = new Map(users.map((u) => [u.id, u]));

  for (const ws of workspaces) {
    for (const g of ws.orgGroups ?? []) {
      if (g?.id && !groupMap.has(g.id)) {
        groupMap.set(g.id, g);
      }
    }
    for (const p of ws.positions ?? []) {
      if (p?.id && !posMap.has(p.id)) {
        posMap.set(p.id, {
          id: p.id,
          code: p.code,
          title: p.title,
          levelRank: p.levelRank,
          groupId: p.groupId,
          description: p.description,
        });
      }
    }
    for (const m of ws.orgMembers ?? []) {
      if (!m?.id) continue;
      const matchedUser =
        usersById.get(m.id) ??
        (m.email ? usersByEmail.get(m.email.toLowerCase()) : undefined);
      const userId = matchedUser?.id ?? m.id;
      const existing = empMap.get(userId);
      if (!existing || (!existing.groupId && m.groupId) || (!existing.positionId && m.positionId)) {
        empMap.set(userId, {
          userId,
          employeeName: matchedUser?.name ?? m.employeeName,
          email: matchedUser?.email ?? m.email ?? '',
          groupId: m.groupId || existing?.groupId || '',
          positionId: m.positionId || existing?.positionId || '',
          extraGroupIds: m.extraGroupIds ?? existing?.extraGroupIds,
        });
      }
    }
  }

  return {
    orgGroups: Array.from(groupMap.values()),
    positions: Array.from(posMap.values()),
    employees: Array.from(empMap.values()),
  };
}

function normalizeGlobalOrgDirectory(raw: unknown): GlobalOrgDirectory | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.orgGroups) || !Array.isArray(obj.positions) || !Array.isArray(obj.employees)) {
    return null;
  }
  return {
    orgGroups: obj.orgGroups as OrgGroup[],
    positions: obj.positions as OrgPosition[],
    employees: obj.employees as GlobalEmployeeProfile[],
  };
}

function loadInitialGlobalOrgDirectory(workspaces: CoreGridWorkspace[]): GlobalOrgDirectory {
  try {
    const raw = localStorage.getItem(GLOBAL_ORG_DIR_KEY);
    if (raw) {
      const parsed = normalizeGlobalOrgDirectory(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch {
    // Fallback to workspace/seed data
  }
  const fromWs = buildOrgDirectoryFromWorkspaces(workspaces);
  if (fromWs.orgGroups.length > 0 || fromWs.positions.length > 0 || fromWs.employees.length > 0) {
    return fromWs;
  }
  return buildOrgDirectoryFromWorkspaces([createProcurementWorkspace()]);
}

export function useCoreGridStore() {
  const [initial] = useState<StoredState>(() => loadInitialState());
  const [workspaces, setWorkspaces] = useState<CoreGridWorkspace[]>(initial.workspaces);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(initial.activeId);
  const [activeRole, setActiveRoleState] = useState<RoleId>('Admin');
  const [activeMemberId, setActiveMemberId] = useState<string>('');

  const [globalConfigs, setGlobalConfigs] = useState<IntegrationConfig[]>(() =>
    loadInitialGlobalConfigs(initial.workspaces)
  );
  const [globalOrgDirectory, setGlobalOrgDirectory] = useState<GlobalOrgDirectory>(() =>
    loadInitialGlobalOrgDirectory(initial.workspaces)
  );

  // Strictly in-memory authentication state (token is never stored in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [activePlatformUser, setActivePlatformUser] = useState<PlatformUser | null>(null);
  const [platformUsers, setPlatformUsers] = useState<PlatformUser[]>([]);
  const [authStatus, setAuthStatus] = useState<AuthStatusState>({
    checking: true,
    databaseConfigured: true,
    databaseReady: false,
    hasUsers: false,
    hasAdmin: false,
    error: null,
  });

  const [versionBranches, setVersionBranches] = useState<Record<string, WorkspaceVersionBranch>>(
    () => loadInitialVersionBranches(initial.workspaces)
  );
  const [versionSettings, setVersionSettings] = useState<VersioningSettings>(() =>
    loadInitialVersionSettings()
  );

  const [commitModalOpen, setCommitModalOpen] = useState(false);
  const [commitPromptTriggered, setCommitPromptTriggered] = useState(false);
  const [dirtySinceByWs, setDirtySinceByWs] = useState<Record<string, number>>({});
  const [snoozedUntilByWs, setSnoozedUntilByWs] = useState<Record<string, number>>({});
  const [lastAutoCommitNotice, setLastAutoCommitNotice] = useState<{
    commitId: string;
    message: string;
    changeCount: number;
    timestamp: string;
  } | null>(null);

  const lastEditAtRef = useRef<number>(Date.now());
  const dbEnabledRef = useRef<boolean>(false);
  const bootstrappedRef = useRef<boolean>(false);
  const skipWsSyncRef = useRef<boolean>(false);
  const skipSettingsSyncRef = useRef<boolean>(false);
  const skipGlobalConfigsSyncRef = useRef<boolean>(false);
  const skipGlobalOrgDirSyncRef = useRef<boolean>(false);

  const refreshAuthStatus = useCallback(async () => {
    setAuthStatus((prev) => ({ ...prev, checking: true, error: null }));
    try {
      const res = await fetch('/api/auth/status');
      const data = (await res.json()) as {
        databaseConfigured?: boolean;
        databaseReady?: boolean;
        hasUsers?: boolean;
        hasAdmin?: boolean;
        error?: string;
      };
      setAuthStatus({
        checking: false,
        databaseConfigured: Boolean(data.databaseConfigured),
        databaseReady: Boolean(data.databaseReady),
        hasUsers: Boolean(data.hasUsers),
        hasAdmin: Boolean(data.hasAdmin),
        error: data.error ?? null,
      });
    } catch {
      setAuthStatus({
        checking: false,
        databaseConfigured: false,
        databaseReady: false,
        hasUsers: false,
        hasAdmin: false,
        error: 'Unable to reach CoreGrid authentication server.',
      });
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  const hydrateAfterAuth = useCallback(
    async (token: string, authenticatedUser: PlatformUser) => {
      setInMemoryAuthToken(token);
      setAuthToken(token);
      setActivePlatformUser(authenticatedUser);
      setAuthStatus((prev) => ({
        ...prev,
        checking: false,
        hasUsers: true,
        hasAdmin: prev.hasAdmin || authenticatedUser.isPlatformAdmin,
      }));

      try {
        const res = await fetch('/api/bootstrap', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          bootstrappedRef.current = true;
          return;
        }
        const payload = (await res.json()) as {
          configured?: boolean;
          workspaces?: unknown[];
          commits?: Array<WorkspaceCommit & { workspaceId: string }>;
          platformUsers?: PlatformUser[];
          versionSettings?: Partial<VersioningSettings> | null;
          globalConfigs?: IntegrationConfig[] | null;
          globalOrgDirectory?: unknown;
        };
        if (!payload.configured) {
          bootstrappedRef.current = true;
          return;
        }
        dbEnabledRef.current = true;

        const loadedUsers: PlatformUser[] = Array.isArray(payload.platformUsers)
          ? [...payload.platformUsers].sort(
              (a, b) => (a.registrationOrder ?? 999) - (b.registrationOrder ?? 999)
            )
          : [authenticatedUser];
        setPlatformUsers(loadedUsers);

        const parsedGlobalDir = normalizeGlobalOrgDirectory(payload.globalOrgDirectory);

        const rawWsList = Array.isArray(payload.workspaces) ? payload.workspaces : [];
        if (rawWsList.length > 0) {
          const validWs: CoreGridWorkspace[] = [];
          for (const item of rawWsList) {
            const check = validateAndNormalizeWorkspace(item);
            if (check.valid) validWs.push(check.workspace);
          }
          if (validWs.length > 0) {
            // Migrate legacy per-workspace orgMembers into workspace.roleMappings if not yet migrated
            const usersByEmail = new Map(loadedUsers.map((u) => [u.email.toLowerCase(), u]));
            const usersById = new Map(loadedUsers.map((u) => [u.id, u]));
            const migratedWs = validWs.map((ws) => {
              const hasMappings = (ws.roleMappings ?? []).length > 0;
              if (hasMappings || (ws.orgMembers ?? []).length === 0) {
                return ws;
              }
              const derivedRules: RoleAssignmentRule[] = [];
              const seenUsers = new Set<string>();
              for (const m of ws.orgMembers ?? []) {
                const matched =
                  usersById.get(m.id) ??
                  (m.email ? usersByEmail.get(m.email.toLowerCase()) : undefined);
                if (!matched || seenUsers.has(matched.id)) continue;
                seenUsers.add(matched.id);
                derivedRules.push({
                  id: `rm_usr_${matched.id}`,
                  roleId: m.roleId,
                  targetType: 'user',
                  targetId: matched.id,
                });
              }
              return {
                ...ws,
                roleMappings: derivedRules,
              };
            });

            if (parsedGlobalDir) {
              skipGlobalOrgDirSyncRef.current = true;
              setGlobalOrgDirectory(parsedGlobalDir);
            } else {
              const migratedDir = buildOrgDirectoryFromWorkspaces(validWs, loadedUsers);
              skipGlobalOrgDirSyncRef.current = true;
              setGlobalOrgDirectory(migratedDir);
              if (authenticatedUser.platformRole === 'IT_USERS') {
                fetch('/api/global-org-directory', {
                  method: 'PUT',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({ directory: migratedDir }),
                }).catch(() => {});
              }
            }

            skipWsSyncRef.current = true;
            setWorkspaces(migratedWs);
            setActiveWorkspaceId((prevId) =>
              migratedWs.some((w) => w.id === prevId) ? prevId : migratedWs[0].id
            );

            const dbCommits = Array.isArray(payload.commits) ? payload.commits : [];
            const grouped: Record<string, WorkspaceVersionBranch> = {};
            const missingBaselineCommits: Array<WorkspaceCommit & { workspaceId: string }> = [];
            for (const ws of migratedWs) {
              const wsCommits = dbCommits
                .filter((c) => c.workspaceId === ws.id)
                .map(({ workspaceId: _wsId, ...rest }) => rest as WorkspaceCommit);
              if (wsCommits.length > 0) {
                grouped[ws.id] = resolveBranchOrderAndHead(wsCommits);
              } else {
                const initCommit = createCommitRecord({
                  parentCommit: null,
                  workspace: ws,
                  message: `Initial baseline for ${ws.name}`,
                  author: 'System',
                  type: 'init',
                });
                grouped[ws.id] = { headCommitId: initCommit.id, commits: [initCommit] };
                if (authenticatedUser.platformRole === 'IT_USERS') {
                  missingBaselineCommits.push({ ...initCommit, workspaceId: ws.id });
                }
              }
            }
            setVersionBranches(grouped);
            if (missingBaselineCommits.length > 0) {
              for (const commitPayload of missingBaselineCommits) {
                fetch('/api/commits', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify(commitPayload),
                }).catch(() => {});
              }
            }
          }
        } else {
          if (parsedGlobalDir) {
            skipGlobalOrgDirSyncRef.current = true;
            setGlobalOrgDirectory(parsedGlobalDir);
          }
          if (authenticatedUser.platformRole === 'IT_USERS') {
            const flatCommits = Object.entries(versionBranches).flatMap(([wsId, branch]) =>
              branch.commits.map((c) => ({ ...c, workspaceId: wsId }))
            );
            await fetch('/api/bootstrap/seed', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                workspaces,
                commits: flatCommits,
                versionSettings,
                globalConfigs,
                globalOrgDirectory: parsedGlobalDir ?? globalOrgDirectory,
              }),
            });
          }
        }

        if (payload.versionSettings && typeof payload.versionSettings === 'object') {
          skipSettingsSyncRef.current = true;
          setVersionSettings((prev) => ({
            ...prev,
            ...payload.versionSettings,
          }));
        }

        if (Array.isArray(payload.globalConfigs)) {
          skipGlobalConfigsSyncRef.current = true;
          setGlobalConfigs(payload.globalConfigs);
        }
      } catch {
        setPlatformUsers([authenticatedUser]);
      } finally {
        bootstrappedRef.current = true;
      }
    },
    [versionBranches, workspaces, versionSettings, globalConfigs, globalOrgDirectory]
  );

  const loginWithPassword = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string; user?: PlatformUser }> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: PlatformUser;
          error?: string;
        };
        if (!res.ok || !data.token || !data.user) {
          return { ok: false, error: data.error || 'Invalid email or password.' };
        }
        await hydrateAfterAuth(data.token, data.user);
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, error: 'Unable to reach login service.' };
      }
    },
    [hydrateAfterAuth]
  );

  const registerWithPassword = useCallback(
    async (
      name: string,
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string; user?: PlatformUser }> => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password }),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: PlatformUser;
          error?: string;
        };
        if (!res.ok || !data.token || !data.user) {
          return { ok: false, error: data.error || 'Failed to register user.' };
        }
        await hydrateAfterAuth(data.token, data.user);
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, error: 'Unable to reach registration service.' };
      }
    },
    [hydrateAfterAuth]
  );

  const logout = useCallback(async () => {
    const token = authToken;
    setInMemoryAuthToken(null);
    setAuthToken(null);
    setActivePlatformUser(null);
    setPlatformUsers([]);
    setActiveRoleState('Admin');
    setActiveMemberId('');
    bootstrappedRef.current = false;
    dbEnabledRef.current = false;
    setCommitModalOpen(false);
    setCommitPromptTriggered(false);
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors during logout
      }
    }
    await refreshAuthStatus();
  }, [authToken, refreshAuthStatus]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces));
      localStorage.setItem(ACTIVE_ID_KEY, activeWorkspaceId);
    } catch {
      // Ignore storage quota errors
    }
  }, [workspaces, activeWorkspaceId]);

  useEffect(() => {
    try {
      localStorage.setItem(VERSIONS_KEY, JSON.stringify(versionBranches));
    } catch {
      // Ignore storage quota errors
    }
  }, [versionBranches]);

  useEffect(() => {
    try {
      localStorage.setItem(VERSION_SETTINGS_KEY, JSON.stringify(versionSettings));
    } catch {
      // Ignore storage quota errors
    }
  }, [versionSettings]);

  const isItUser = activePlatformUser?.platformRole === 'IT_USERS';
  const isPlatformAdmin = Boolean(activePlatformUser?.isPlatformAdmin);
  const isAuthenticated = Boolean(authToken && activePlatformUser);

  useEffect(() => {
    if (!authToken || !isItUser || !dbEnabledRef.current || !bootstrappedRef.current) return;
    if (skipSettingsSyncRef.current) {
      skipSettingsSyncRef.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      authFetch('/api/version-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(versionSettings),
      }).catch(() => {});
    }, 350);
    return () => window.clearTimeout(t);
  }, [versionSettings, authToken, isItUser]);

  useEffect(() => {
    try {
      localStorage.setItem(GLOBAL_CONFIGS_KEY, JSON.stringify(globalConfigs));
    } catch {
      // Ignore storage quota errors
    }
    if (!authToken || !isItUser || !dbEnabledRef.current || !bootstrappedRef.current) return;
    if (skipGlobalConfigsSyncRef.current) {
      skipGlobalConfigsSyncRef.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      authFetch('/api/global-configs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configs: globalConfigs }),
      }).catch(() => {});
    }, 350);
    return () => window.clearTimeout(t);
  }, [globalConfigs, authToken, isItUser]);

  useEffect(() => {
    try {
      localStorage.setItem(GLOBAL_ORG_DIR_KEY, JSON.stringify(globalOrgDirectory));
    } catch {
      // Ignore storage quota errors
    }
    if (!authToken || !isItUser || !dbEnabledRef.current || !bootstrappedRef.current) return;
    if (skipGlobalOrgDirSyncRef.current) {
      skipGlobalOrgDirSyncRef.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      authFetch('/api/global-org-directory', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ directory: globalOrgDirectory }),
      }).catch(() => {});
    }, 350);
    return () => window.clearTimeout(t);
  }, [globalOrgDirectory, authToken, isItUser]);

  const rawActiveWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];

  const appUsers = useMemo(
    () => platformUsers.filter((u) => u.platformRole === 'APP_USERS'),
    [platformUsers]
  );

  const appUserActors: OrgMember[] = useMemo(() => {
    return appUsers.map((u) => {
      const emp = globalOrgDirectory.employees.find(
        (e) =>
          e.userId === u.id ||
          (Boolean(e.email) && e.email.toLowerCase() === u.email.toLowerCase())
      );
      const resolved = resolveEmployeeWorkspaceRole(
        rawActiveWorkspace,
        u,
        emp,
        globalOrgDirectory.orgGroups
      );
      return {
        id: u.id,
        employeeName: u.name,
        email: u.email,
        roleId: resolved.roleId,
        groupId: emp?.groupId ?? '',
        positionId: emp?.positionId ?? '',
        extraGroupIds: emp?.extraGroupIds,
      };
    });
  }, [appUsers, globalOrgDirectory, rawActiveWorkspace]);

  const activeWorkspace = useMemo(
    () => ({
      ...rawActiveWorkspace,
      integrationConfigs: globalConfigs,
      orgGroups: globalOrgDirectory.orgGroups,
      positions: globalOrgDirectory.positions,
      orgMembers: appUserActors,
    }),
    [rawActiveWorkspace, globalConfigs, globalOrgDirectory, appUserActors]
  );

  // Debounced sync of active workspace state to PostgreSQL (strip global cross-workspace data)
  useEffect(() => {
    if (!authToken || !rawActiveWorkspace || !dbEnabledRef.current || !bootstrappedRef.current) return;
    if (skipWsSyncRef.current) {
      skipWsSyncRef.current = false;
      return;
    }
    const snapshot: CoreGridWorkspace = {
      ...rawActiveWorkspace,
      integrationConfigs: [],
      orgGroups: [],
      positions: [],
      orgMembers: [],
    };
    const t = window.setTimeout(() => {
      authFetch(`/api/workspaces/${encodeURIComponent(snapshot.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshot),
      }).catch(() => {});
    }, 400);
    return () => window.clearTimeout(t);
  }, [rawActiveWorkspace, authToken]);

  useEffect(() => {
    const roles = getWorkspaceRoles(activeWorkspace);
    if (activePlatformUser && !isItUser) {
      const ownActor = appUserActors.find(
        (m) =>
          m.id === activePlatformUser.id ||
          (Boolean(m.email) && m.email!.toLowerCase() === activePlatformUser.email.toLowerCase())
      );
      const fallbackRoleId =
        roles.find((r) => r.id === 'Staff')?.id ??
        roles[roles.length - 1]?.id ??
        roles[0]?.id ??
        'Staff';
      const resolvedRole = ownActor?.roleId ?? fallbackRoleId;
      if (activeRole !== resolvedRole) {
        setActiveRoleState(resolvedRole);
      }
      if (activeMemberId !== activePlatformUser.id) {
        setActiveMemberId(activePlatformUser.id);
      }
      return;
    }

    if (roles.length > 0 && !roles.some((r) => r.id === activeRole)) {
      setActiveRoleState(roles[0].id);
    }
    if (activeMemberId && !appUserActors.some((m) => m.id === activeMemberId)) {
      setActiveMemberId('');
    }
  }, [
    activeWorkspace,
    activeRole,
    activeMemberId,
    appUserActors,
    activePlatformUser,
    isItUser,
  ]);

  useEffect(() => {
    const branch = versionBranches[activeWorkspace.id];
    if (!branch || branch.commits.length === 0) {
      const initCommit = createCommitRecord({
        parentCommit: null,
        workspace: activeWorkspace,
        message: `Initial baseline for ${activeWorkspace.name}`,
        author: 'System',
        type: 'init',
      });
      setVersionBranches((prev) => ({
        ...prev,
        [activeWorkspace.id]: {
          headCommitId: initCommit.id,
          commits: [initCommit],
        },
      }));
      if (authToken && isItUser && dbEnabledRef.current && bootstrappedRef.current) {
        authFetch('/api/commits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...initCommit, workspaceId: activeWorkspace.id }),
        }).catch(() => {});
      }
    }
  }, [activeWorkspace, versionBranches, authToken, isItUser]);

  const setActiveRole = (nextRole: RoleId) => {
    setActiveRoleState(nextRole);
    if (activeMemberId) {
      const m = appUserActors.find((x) => x.id === activeMemberId);
      if (m && m.roleId !== nextRole) {
        setActiveMemberId('');
      }
    }
  };

  const selectOrgMember = (memberId: string) => {
    setActiveMemberId(memberId);
    if (memberId) {
      const m = appUserActors.find((x) => x.id === memberId);
      if (m?.roleId) {
        setActiveRoleState(m.roleId);
      }
    }
  };

  const activeActor: ActorContext = useMemo(() => {
    const member = activeMemberId
      ? appUserActors.find((m) => m.id === activeMemberId)
      : undefined;
    if (member) {
      return {
        roleId: activeRole,
        memberId: member.id,
        employeeName: member.employeeName,
        groupId: member.groupId || undefined,
        positionId: member.positionId || undefined,
      };
    }
    return { roleId: activeRole };
  }, [appUserActors, activeMemberId, activeRole]);

  const actorLabel = activeActor.employeeName
    ? `${activeActor.employeeName} (${activeRole})`
    : activePlatformUser
    ? `${activePlatformUser.name} (${activeRole})`
    : activeRole;

  const activeBranch = versionBranches[activeWorkspace.id];
  const commits = useMemo(() => activeBranch?.commits ?? [], [activeBranch]);
  const headCommit = useMemo(() => {
    if (!activeBranch || activeBranch.commits.length === 0) return null;
    return (
      activeBranch.commits.find((c) => c.id === activeBranch.headCommitId) ??
      activeBranch.commits[0]
    );
  }, [activeBranch]);

  const workingDiff = useMemo(() => {
    if (!headCommit) return { changeCount: 0, items: [] };
    return computeWorkspaceDiff(headCommit.snapshot, activeWorkspace);
  }, [headCommit, activeWorkspace]);

  const workingDiffRef = useRef(workingDiff);
  workingDiffRef.current = workingDiff;

  const uncommittedCount = workingDiff.changeCount;
  const hasPendingDiff = Boolean(
    headCommit && workingDiff.changeCount > 0 && workingDiff.items.length > 0
  );
  const suggestedCommitMessage = useMemo(
    () => suggestCommitMessage(workingDiff.items, workingDiff.changeCount),
    [workingDiff]
  );

  const commitWorkspaceChanges = useCallback(
    (
      message?: string,
      type: CommitType = 'manual',
      targetWorkspace?: CoreGridWorkspace
    ): WorkspaceCommit | null => {
      if (!isItUser) return null;
      const ws = targetWorkspace ?? activeWorkspace;
      const branch = versionBranches[ws.id];
      const currentHead = branch
        ? branch.commits.find((c) => c.id === branch.headCommitId) ?? branch.commits[0] ?? null
        : null;

      const diff = currentHead
        ? computeWorkspaceDiff(currentHead.snapshot, ws)
        : { changeCount: 0, items: [] };

      if (currentHead && diff.changeCount === 0 && type !== 'rollback' && type !== 'import') {
        return null;
      }

      const finalMsg =
        message?.trim() ||
        (type === 'autocommit'
          ? `Auto-commit: ${suggestCommitMessage(diff.items, diff.changeCount)}`
          : suggestCommitMessage(diff.items, diff.changeCount));

      const newCommit = createCommitRecord({
        parentCommit: currentHead,
        workspace: ws,
        message: finalMsg,
        author: actorLabel,
        type,
      });

      setVersionBranches((prev) => {
        const prevBranch = prev[ws.id] ?? { headCommitId: '', commits: [] };
        return {
          ...prev,
          [ws.id]: {
            headCommitId: newCommit.id,
            commits: [newCommit, ...prevBranch.commits],
          },
        };
      });

      setDirtySinceByWs((prev) => {
        if (!(ws.id in prev)) return prev;
        const next = { ...prev };
        delete next[ws.id];
        return next;
      });
      setSnoozedUntilByWs((prev) => {
        if (!(ws.id in prev)) return prev;
        const next = { ...prev };
        delete next[ws.id];
        return next;
      });
      setCommitModalOpen(false);
      setCommitPromptTriggered(false);

      if (type === 'autocommit') {
        setLastAutoCommitNotice({
          commitId: newCommit.id,
          message: newCommit.message,
          changeCount: newCommit.changeCount,
          timestamp: newCommit.timestamp,
        });
      }

      if (authToken && dbEnabledRef.current) {
        const wsPayload: CoreGridWorkspace = {
          ...ws,
          integrationConfigs: [],
          orgGroups: [],
          positions: [],
          orgMembers: [],
        };
        Promise.all([
          authFetch(`/api/workspaces/${encodeURIComponent(ws.id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(wsPayload),
          }),
          authFetch('/api/commits', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...newCommit, workspaceId: ws.id }),
          }),
        ]).catch(() => {});
      }

      return newCommit;
    },
    [activeWorkspace, versionBranches, actorLabel, authToken, isItUser]
  );

  const rollbackToCommit = useCallback(
    (commitId: string): boolean => {
      if (!isItUser) return false;
      const branch = versionBranches[activeWorkspace.id];
      if (!branch) return false;
      const target = branch.commits.find((c) => c.id === commitId);
      if (!target) return false;

      const restored: CoreGridWorkspace = {
        ...cloneCleanSnapshot(target.snapshot),
        id: activeWorkspace.id,
      };

      setWorkspaces((prev) =>
        prev.map((w) => (w.id === activeWorkspace.id ? restored : w))
      );

      const currentHead =
        branch.commits.find((c) => c.id === branch.headCommitId) ?? branch.commits[0] ?? null;

      const rollbackCommit = createCommitRecord({
        parentCommit: currentHead,
        workspace: restored,
        message: `Rollback to ${target.id} (${target.message})`,
        author: actorLabel,
        type: 'rollback',
      });

      setVersionBranches((prev) => {
        const prevBranch = prev[activeWorkspace.id] ?? { headCommitId: '', commits: [] };
        return {
          ...prev,
          [activeWorkspace.id]: {
            headCommitId: rollbackCommit.id,
            commits: [rollbackCommit, ...prevBranch.commits],
          },
        };
      });

      setDirtySinceByWs((prev) => {
        if (!(activeWorkspace.id in prev)) return prev;
        const next = { ...prev };
        delete next[activeWorkspace.id];
        return next;
      });
      setSnoozedUntilByWs((prev) => {
        if (!(activeWorkspace.id in prev)) return prev;
        const next = { ...prev };
        delete next[activeWorkspace.id];
        return next;
      });
      setCommitModalOpen(false);
      setCommitPromptTriggered(false);
      if (authToken && dbEnabledRef.current) {
        const wsPayload: CoreGridWorkspace = {
          ...restored,
          integrationConfigs: [],
          orgGroups: [],
          positions: [],
          orgMembers: [],
        };
        Promise.all([
          authFetch(`/api/workspaces/${encodeURIComponent(restored.id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(wsPayload),
          }),
          authFetch('/api/commits', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...rollbackCommit, workspaceId: restored.id }),
          }),
        ]).catch(() => {});
      }
      return true;
    },
    [activeWorkspace.id, versionBranches, actorLabel, authToken, isItUser]
  );

  const openCommitModal = useCallback(() => {
    setCommitPromptTriggered(false);
    setCommitModalOpen(true);
  }, []);

  const closeCommitModal = useCallback(() => {
    setCommitModalOpen(false);
    setCommitPromptTriggered(false);
  }, []);

  const snoozeCommitPrompt = useCallback(() => {
    const periodMs = Math.max(5, versionSettings.promptAfterSeconds) * 1000;
    setSnoozedUntilByWs((prev) => ({
      ...prev,
      [activeWorkspace.id]: Date.now() + periodMs,
    }));
    setCommitModalOpen(false);
    setCommitPromptTriggered(false);
  }, [activeWorkspace.id, versionSettings.promptAfterSeconds]);

  useEffect(() => {
    const wsId = activeWorkspace.id;
    if (!hasPendingDiff) {
      setDirtySinceByWs((prev) => {
        if (!(wsId in prev)) return prev;
        const next = { ...prev };
        delete next[wsId];
        return next;
      });
      setSnoozedUntilByWs((prev) => {
        if (!(wsId in prev)) return prev;
        const next = { ...prev };
        delete next[wsId];
        return next;
      });
      setCommitPromptTriggered(false);
      if (commitPromptTriggered) {
        setCommitModalOpen(false);
      }
      return;
    }

    setDirtySinceByWs((prev) => {
      if (prev[wsId]) return prev;
      return { ...prev, [wsId]: Date.now() };
    });
  }, [hasPendingDiff, activeWorkspace.id, commitPromptTriggered]);

  useEffect(() => {
    const wsId = activeWorkspace.id;
    const minChanges = Math.max(1, versionSettings.promptAfterChanges);

    if (
      !isAuthenticated ||
      !isItUser ||
      !hasPendingDiff ||
      uncommittedCount < minChanges ||
      commitModalOpen
    ) {
      return;
    }

    const dirtySince = dirtySinceByWs[wsId];
    if (!dirtySince) {
      return;
    }

    const periodMs = Math.max(5, versionSettings.promptAfterSeconds) * 1000;
    const snoozedUntil = snoozedUntilByWs[wsId] ?? 0;
    const periodTarget = Math.max(dirtySince + periodMs, snoozedUntil);
    const quietTarget = lastEditAtRef.current + 1200;
    const triggerAt = Math.max(periodTarget, quietTarget);
    const waitMs = Math.max(250, triggerAt - Date.now());

    const timer = window.setTimeout(() => {
      const latestDiff = workingDiffRef.current;
      if (latestDiff.changeCount >= minChanges && latestDiff.items.length > 0) {
        setCommitPromptTriggered(true);
        setCommitModalOpen(true);
      }
    }, waitMs);

    return () => window.clearTimeout(timer);
  }, [
    activeWorkspace.id,
    isAuthenticated,
    isItUser,
    hasPendingDiff,
    uncommittedCount,
    dirtySinceByWs,
    snoozedUntilByWs,
    commitModalOpen,
    versionSettings.promptAfterChanges,
    versionSettings.promptAfterSeconds,
  ]);

  useEffect(() => {
    if (
      !isAuthenticated ||
      !isItUser ||
      !versionSettings.autoCommitEnabled ||
      uncommittedCount === 0 ||
      commitModalOpen
    ) {
      return;
    }

    if (uncommittedCount >= versionSettings.autoCommitAfterChanges) {
      const quickTimer = window.setTimeout(() => {
        commitWorkspaceChanges(undefined, 'autocommit');
      }, 1800);
      return () => window.clearTimeout(quickTimer);
    }

    const idleMs = Math.max(5000, versionSettings.autoCommitIdleSeconds * 1000);
    const idleTimer = window.setTimeout(() => {
      commitWorkspaceChanges(undefined, 'autocommit');
    }, idleMs);

    return () => window.clearTimeout(idleTimer);
  }, [
    isAuthenticated,
    isItUser,
    versionSettings.autoCommitEnabled,
    versionSettings.autoCommitAfterChanges,
    versionSettings.autoCommitIdleSeconds,
    uncommittedCount,
    commitModalOpen,
    commitWorkspaceChanges,
    activeWorkspace,
  ]);

  useEffect(() => {
    if (!lastAutoCommitNotice) return;
    const timer = window.setTimeout(() => setLastAutoCommitNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [lastAutoCommitNotice]);

  const updateActiveWorkspace = (
    updater: CoreGridWorkspace | ((prev: CoreGridWorkspace) => CoreGridWorkspace)
  ) => {
    lastEditAtRef.current = Date.now();
    const baseHydrated: CoreGridWorkspace = {
      ...rawActiveWorkspace,
      integrationConfigs: globalConfigs,
      orgGroups: globalOrgDirectory.orgGroups,
      positions: globalOrgDirectory.positions,
      orgMembers: appUserActors,
    };
    const nextHydrated = typeof updater === 'function' ? updater(baseHydrated) : updater;
    const nextConfigs = nextHydrated.integrationConfigs;
    if (Array.isArray(nextConfigs) && nextConfigs !== globalConfigs) {
      setGlobalConfigs(nextConfigs);
    }
    const wsWithoutGlobal: CoreGridWorkspace = {
      ...nextHydrated,
      integrationConfigs: [],
      orgGroups: [],
      positions: [],
      orgMembers: [],
    };
    setWorkspaces((prev) =>
      prev.map((w) => (w.id === rawActiveWorkspace.id ? wsWithoutGlobal : w))
    );
  };

  // Admin creates a new user account on the server with explicit credentials (defaults to APP_USERS)
  const registerPlatformUser = useCallback(
    async (
      name: string,
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string; user?: PlatformUser }> => {
      if (!isPlatformAdmin || !authToken) {
        return {
          ok: false,
          error: 'Only the Platform Administrator (#1) can register users from this panel.',
        };
      }
      try {
        const res = await authFetch('/api/platform-users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password }),
        });
        const data = (await res.json()) as { user?: PlatformUser; error?: string };
        if (!res.ok || !data.user) {
          return { ok: false, error: data.error || 'Failed to register platform user.' };
        }
        setPlatformUsers((prev) => [...prev, data.user!]);
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, error: 'Unable to reach user governance server.' };
      }
    },
    [isPlatformAdmin, authToken]
  );

  const assignPlatformRole = useCallback(
    async (
      targetUserId: string,
      nextRole: PlatformRoleId
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!isPlatformAdmin || !authToken) {
        return {
          ok: false,
          error: 'Only the Platform Administrator (first registered user) can assign IT Users.',
        };
      }
      try {
        const res = await authFetch(
          `/api/platform-users/${encodeURIComponent(targetUserId)}/role`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ platformRole: nextRole }),
          }
        );
        const data = (await res.json()) as { user?: PlatformUser; error?: string };
        if (!res.ok || !data.user) {
          return { ok: false, error: data.error || 'Failed to update platform role.' };
        }
        setPlatformUsers((prev) =>
          prev.map((u) => (u.id === targetUserId ? data.user! : u))
        );
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to update platform role.' };
      }
    },
    [isPlatformAdmin, authToken]
  );

  const removePlatformUser = useCallback(
    async (targetUserId: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isPlatformAdmin || !authToken) {
        return {
          ok: false,
          error: 'Only the Platform Administrator can remove platform users.',
        };
      }
      try {
        const res = await authFetch(
          `/api/platform-users/${encodeURIComponent(targetUserId)}`,
          { method: 'DELETE' }
        );
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok) {
          return { ok: false, error: data.error || 'Failed to remove user.' };
        }
        setPlatformUsers((prev) => prev.filter((u) => u.id !== targetUserId));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to remove platform user.' };
      }
    },
    [isPlatformAdmin, authToken]
  );


  const applyImportedSchema = (imported: CoreGridWorkspace, commitMsg?: string) => {
    if (!isItUser) return;
    lastEditAtRef.current = Date.now();
    if (Array.isArray(imported.integrationConfigs) && imported.integrationConfigs.length > 0) {
      setGlobalConfigs((prev) => {
        const existingIds = new Set(prev.map((c) => c.id));
        const extra = imported.integrationConfigs!.filter((c) => c?.id && !existingIds.has(c.id));
        return extra.length > 0 ? [...prev, ...extra] : prev;
      });
    }
    const cleanImported: CoreGridWorkspace = {
      ...imported,
      integrationConfigs: [],
      orgGroups: [],
      positions: [],
      orgMembers: [],
    };
    setWorkspaces((prev) =>
      prev.map((w) => (w.id === activeWorkspace.id ? cleanImported : w))
    );
    commitWorkspaceChanges(
      commitMsg || `Import GitOps schema (${cleanImported.collections.length} collections)`,
      'import',
      cleanImported
    );
  };

  const createWorkspaceFromTemplate = (templateId: WorkspaceTemplateId): boolean => {
    if (!isItUser) return false;
    const rawCreated = buildWorkspaceFromTemplate(templateId, workspaces);
    const created: CoreGridWorkspace = {
      ...rawCreated,
      integrationConfigs: [],
      orgGroups: [],
      positions: [],
      orgMembers: [],
    };
    const initCommit = createCommitRecord({
      parentCommit: null,
      workspace: created,
      message: `Initial baseline for ${created.name}`,
      author: actorLabel,
      type: 'init',
    });
    setWorkspaces((prev) => [...prev, created]);
    setVersionBranches((prev) => ({
      ...prev,
      [created.id]: { headCommitId: initCommit.id, commits: [initCommit] },
    }));
    setActiveWorkspaceId(created.id);
    setActiveRoleState('Admin');
    setActiveMemberId('');
    if (authToken && dbEnabledRef.current) {
      authFetch(`/api/workspaces/${encodeURIComponent(created.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(created),
      })
        .then(() =>
          authFetch('/api/commits', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...initCommit, workspaceId: created.id }),
          })
        )
        .catch(() => {});
    }
    return true;
  };

  const createNewBlankWorkspace = (): boolean => {
    return createWorkspaceFromTemplate('blank');
  };

  const resetDemo = (): boolean => {
    if (!isItUser) return false;
    const templateSeeds: CoreGridWorkspace[] = [
      createProcurementWorkspace(),
      createIotFleetWorkspace(),
      createRecruitmentWorkspace(),
      createAssetOpnameWorkspace(),
      createClinicCareWorkspace(),
      createEcommerceOmsWorkspace(),
      createProjectPmoWorkspace(),
      createHotelOpsWorkspace(),
      createEduLmsWorkspace(),
      createInsuranceClaimsWorkspace(),
      createStyleGuideWorkspace(),
    ].map((ws) => ({
      ...ws,
      integrationConfigs: [],
      orgGroups: [],
      positions: [],
      orgMembers: [],
    }));
    const templateIds = new Set(templateSeeds.map((w) => w.id));
    const initCommitsByWsId: Record<string, WorkspaceCommit> = {};
    for (const ws of templateSeeds) {
      initCommitsByWsId[ws.id] = createCommitRecord({
        parentCommit: null,
        workspace: ws,
        message: `Reset demo baseline (${ws.name})`,
        author: 'System',
        type: 'init',
      });
    }
    const primaryWs = templateSeeds[0];

    setWorkspaces((prev) => {
      const others = prev.filter((w) => !templateIds.has(w.id));
      return [...templateSeeds, ...others];
    });
    setVersionBranches((prev) => {
      const next = { ...prev };
      for (const ws of templateSeeds) {
        const commit = initCommitsByWsId[ws.id];
        next[ws.id] = { headCommitId: commit.id, commits: [commit] };
      }
      return next;
    });
    setActiveWorkspaceId(primaryWs.id);
    setActiveRoleState('Admin');
    setActiveMemberId('');
    setDirtySinceByWs((prev) => {
      const next = { ...prev };
      for (const ws of templateSeeds) {
        delete next[ws.id];
      }
      return next;
    });
    setSnoozedUntilByWs((prev) => {
      const next = { ...prev };
      for (const ws of templateSeeds) {
        delete next[ws.id];
      }
      return next;
    });
    setCommitModalOpen(false);
    setCommitPromptTriggered(false);
    if (authToken && dbEnabledRef.current) {
      for (const ws of templateSeeds) {
        const initCommit = initCommitsByWsId[ws.id];
        authFetch(`/api/workspaces/${encodeURIComponent(ws.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(ws),
        })
          .then(() =>
            authFetch('/api/commits', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...initCommit, workspaceId: ws.id }),
            })
          )
          .catch(() => {});
      }
    }
    return true;
  };

  const deleteWorkspace = useCallback(
    (workspaceId: string): { ok: boolean; error?: string } => {
      if (!isItUser) {
        return { ok: false, error: 'Only IT Users can delete workspaces.' };
      }
      if (workspaces.length <= 1) {
        return { ok: false, error: 'At least one workspace must remain.' };
      }
      const target = workspaces.find((w) => w.id === workspaceId);
      if (!target) {
        return { ok: false, error: 'Workspace not found.' };
      }
      const remaining = workspaces.filter((w) => w.id !== workspaceId);
      if (activeWorkspaceId === workspaceId && remaining[0]) {
        skipWsSyncRef.current = true;
        setActiveWorkspaceId(remaining[0].id);
        setActiveRoleState('Admin');
        setActiveMemberId('');
        setCommitModalOpen(false);
        setCommitPromptTriggered(false);
      }
      setWorkspaces(remaining);
      setVersionBranches((prev) => {
        if (!(workspaceId in prev)) return prev;
        const next = { ...prev };
        delete next[workspaceId];
        return next;
      });
      setDirtySinceByWs((prev) => {
        if (!(workspaceId in prev)) return prev;
        const next = { ...prev };
        delete next[workspaceId];
        return next;
      });
      setSnoozedUntilByWs((prev) => {
        if (!(workspaceId in prev)) return prev;
        const next = { ...prev };
        delete next[workspaceId];
        return next;
      });
      if (authToken && dbEnabledRef.current) {
        authFetch(`/api/workspaces/${encodeURIComponent(workspaceId)}`, {
          method: 'DELETE',
        }).catch(() => {});
      }
      return { ok: true };
    },
    [isItUser, workspaces, activeWorkspaceId, authToken]
  );

  const updateGlobalOrgDirectory = useCallback(
    (
      updater:
        | GlobalOrgDirectory
        | ((prev: GlobalOrgDirectory) => GlobalOrgDirectory)
    ) => {
      setGlobalOrgDirectory((prev) =>
        typeof updater === 'function' ? updater(prev) : updater
      );
    },
    []
  );

  return {
    // Authentication state & actions
    authStatus,
    authToken,
    isAuthenticated,
    loginWithPassword,
    registerWithPassword,
    logout,
    refreshAuthStatus,
    // Workspaces & actor state
    workspaces,
    activeWorkspace,
    activeWorkspaceId,
    setActiveWorkspaceId,
    activeRole,
    setActiveRole,
    activeMemberId,
    selectOrgMember,
    activeActor,
    actorLabel,
    updateActiveWorkspace,
    applyImportedSchema,
    createWorkspaceFromTemplate,
    createNewBlankWorkspace,
    deleteWorkspace,
    resetDemo,
    // Global platform governance & configurations (cross-workspace)
    globalConfigs,
    updateGlobalConfigs: setGlobalConfigs,
    globalOrgDirectory,
    updateGlobalOrgDirectory,
    orgMembersCount: appUsers.length,
    appUserActors,
    platformUsers,
    activePlatformUser,
    isItUser,
    isPlatformAdmin,
    registerPlatformUser,
    assignPlatformRole,
    removePlatformUser,
    // Versioning state & handlers
    commits,
    headCommit,
    workingDiff,
    uncommittedCount,
    suggestedCommitMessage,
    versionSettings,
    setVersionSettings,
    commitWorkspaceChanges,
    rollbackToCommit,
    commitModalOpen,
    setCommitModalOpen,
    openCommitModal,
    closeCommitModal,
    commitPromptTriggered,
    snoozeCommitPrompt,
    lastAutoCommitNotice,
    dismissAutoCommitNotice: () => setLastAutoCommitNotice(null),
  };
}
