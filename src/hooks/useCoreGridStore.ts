import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createBlankWorkspace, createProcurementWorkspace } from '../data/seedWorkspaces';
import { getWorkspaceRoles, validateAndNormalizeWorkspace } from '../engine/coreEngine';
import {
  cloneCleanSnapshot,
  computeWorkspaceDiff,
  createCommitRecord,
  DEFAULT_VERSIONING_SETTINGS,
  suggestCommitMessage,
} from '../engine/versionEngine';
import {
  ActorContext,
  CommitType,
  CoreGridWorkspace,
  RoleId,
  VersioningSettings,
  WorkspaceCommit,
} from '../types/coregrid';

const STORAGE_KEY = 'coregrid_workspaces_v1';
const ACTIVE_ID_KEY = 'coregrid_active_workspace_id_v1';
const VERSIONS_KEY = 'coregrid_versions_v1';
const VERSION_SETTINGS_KEY = 'coregrid_version_settings_v1';

interface StoredState {
  workspaces: CoreGridWorkspace[];
  activeId: string;
}

export interface WorkspaceVersionBranch {
  headCommitId: string;
  commits: WorkspaceCommit[];
}

function loadInitialState(): StoredState {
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
          const migrated = validWorkspaces.map((ws) => ({
            ...ws,
            flows: ws.flows.map((f) => {
              if (f.id !== 'flow_po_submission') return f;
              const audit = f.nodes.find((n) => n.id === 'node_audit');
              if (!audit || audit.position.x !== 800 || audit.position.y !== 205) return f;
              const posMap: Record<string, { x: number; y: number }> = {
                node_trigger: { x: 50, y: 135 },
                node_rule: { x: 330, y: 135 },
                node_cond: { x: 610, y: 135 },
                node_webhook: { x: 910, y: 45 },
                node_audit: { x: 1210, y: 135 },
              };
              return {
                ...f,
                nodes: f.nodes.map((n) =>
                  posMap[n.id] ? { ...n, position: posMap[n.id] } : n
                ),
              };
            }),
          }));
          const resolvedId =
            activeId && migrated.some((w) => w.id === activeId)
              ? activeId
              : migrated[0].id;
          return { workspaces: migrated, activeId: resolvedId };
        }
      }
    }
  } catch {
    // Fallback to seeded workspace if storage is corrupted
  }
  const seeded = createProcurementWorkspace();
  return { workspaces: [seeded], activeId: seeded.id };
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

export function useCoreGridStore() {
  const [initial] = useState<StoredState>(() => loadInitialState());
  const [workspaces, setWorkspaces] = useState<CoreGridWorkspace[]>(initial.workspaces);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(initial.activeId);
  const [activeRole, setActiveRoleState] = useState<RoleId>('Admin');
  const [activeMemberId, setActiveMemberId] = useState<string>('');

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

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];

  useEffect(() => {
    const roles = getWorkspaceRoles(activeWorkspace);
    if (roles.length > 0 && !roles.some((r) => r.id === activeRole)) {
      setActiveRoleState(roles[0].id);
    }
    if (
      activeMemberId &&
      !(activeWorkspace.orgMembers ?? []).some((m) => m.id === activeMemberId)
    ) {
      setActiveMemberId('');
    }
  }, [activeWorkspace, activeRole, activeMemberId]);

  // Ensure active workspace always has a baseline commit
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
    }
  }, [activeWorkspace, versionBranches]);

  const setActiveRole = (nextRole: RoleId) => {
    setActiveRoleState(nextRole);
    if (activeMemberId) {
      const m = (activeWorkspace.orgMembers ?? []).find((x) => x.id === activeMemberId);
      if (m && m.roleId !== nextRole) {
        setActiveMemberId('');
      }
    }
  };

  const selectOrgMember = (memberId: string) => {
    setActiveMemberId(memberId);
    if (memberId) {
      const m = (activeWorkspace.orgMembers ?? []).find((x) => x.id === memberId);
      if (m?.roleId) {
        setActiveRoleState(m.roleId);
      }
    }
  };

  const activeActor: ActorContext = useMemo(() => {
    const member = activeMemberId
      ? (activeWorkspace.orgMembers ?? []).find((m) => m.id === activeMemberId)
      : undefined;
    if (member) {
      return {
        roleId: activeRole,
        memberId: member.id,
        employeeName: member.employeeName,
        groupId: member.groupId,
        positionId: member.positionId,
      };
    }
    return { roleId: activeRole };
  }, [activeWorkspace.orgMembers, activeMemberId, activeRole]);

  const actorLabel = activeActor.employeeName
    ? `${activeActor.employeeName} (${activeRole})`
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

      return newCommit;
    },
    [activeWorkspace, versionBranches, actorLabel]
  );

  const rollbackToCommit = useCallback(
    (commitId: string): boolean => {
      const branch = versionBranches[activeWorkspace.id];
      if (!branch) return false;
      const target = branch.commits.find((c) => c.id === commitId);
      if (!target) return false;

      const restored = cloneCleanSnapshot(target.snapshot);
      restored.id = activeWorkspace.id;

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
      return true;
    },
    [activeWorkspace.id, versionBranches, actorLabel]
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

  // Track when pending changes start and auto-clear prompt state if workspace becomes clean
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

  // Prompt popup ONLY when actual pending diffs exist AND have remained uncommitted past promptAfterSeconds
  useEffect(() => {
    const wsId = activeWorkspace.id;
    const minChanges = Math.max(1, versionSettings.promptAfterChanges);

    if (!hasPendingDiff || uncommittedCount < minChanges || commitModalOpen) {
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
    hasPendingDiff,
    uncommittedCount,
    dirtySinceByWs,
    snoozedUntilByWs,
    commitModalOpen,
    versionSettings.promptAfterChanges,
    versionSettings.promptAfterSeconds,
  ]);

  // Auto-commit engine (by high change count OR idle timeout)
  useEffect(() => {
    if (!versionSettings.autoCommitEnabled || uncommittedCount === 0 || commitModalOpen) {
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
    setWorkspaces((prev) =>
      prev.map((w) => {
        if (w.id !== activeWorkspace.id) return w;
        return typeof updater === 'function' ? updater(w) : updater;
      })
    );
  };

  const applyImportedSchema = (imported: CoreGridWorkspace, commitMsg?: string) => {
    lastEditAtRef.current = Date.now();
    setWorkspaces((prev) =>
      prev.map((w) => (w.id === activeWorkspace.id ? imported : w))
    );
    commitWorkspaceChanges(
      commitMsg || `Import GitOps schema (${imported.collections.length} collections)`,
      'import',
      imported
    );
  };

  const createNewBlankWorkspace = () => {
    const blank = createBlankWorkspace();
    const count = workspaces.filter((w) => w.name.startsWith('Blank Workspace')).length;
    if (count > 0) {
      blank.name = `Blank Workspace ${count + 1}`;
    }
    const initCommit = createCommitRecord({
      parentCommit: null,
      workspace: blank,
      message: `Initial baseline for ${blank.name}`,
      author: actorLabel,
      type: 'init',
    });
    setWorkspaces((prev) => [...prev, blank]);
    setVersionBranches((prev) => ({
      ...prev,
      [blank.id]: { headCommitId: initCommit.id, commits: [initCommit] },
    }));
    setActiveWorkspaceId(blank.id);
    setActiveMemberId('');
  };

  const resetDemo = () => {
    const fresh = createProcurementWorkspace();
    const initCommit = createCommitRecord({
      parentCommit: null,
      workspace: fresh,
      message: `Reset demo baseline (${fresh.name})`,
      author: 'System',
      type: 'init',
    });
    setWorkspaces((prev) => {
      const others = prev.filter((w) => w.id !== fresh.id);
      return [fresh, ...others];
    });
    setVersionBranches((prev) => ({
      ...prev,
      [fresh.id]: { headCommitId: initCommit.id, commits: [initCommit] },
    }));
    setActiveWorkspaceId(fresh.id);
    setActiveRoleState('Admin');
    setActiveMemberId('');
    setDirtySinceByWs((prev) => {
      if (!(fresh.id in prev)) return prev;
      const next = { ...prev };
      delete next[fresh.id];
      return next;
    });
    setSnoozedUntilByWs((prev) => {
      if (!(fresh.id in prev)) return prev;
      const next = { ...prev };
      delete next[fresh.id];
      return next;
    });
    setCommitModalOpen(false);
    setCommitPromptTriggered(false);
  };

  return {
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
    createNewBlankWorkspace,
    resetDemo,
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
