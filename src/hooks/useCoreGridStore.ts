import { useEffect, useMemo, useState } from 'react';
import { createBlankWorkspace, createProcurementWorkspace } from '../data/seedWorkspaces';
import { getWorkspaceRoles, validateAndNormalizeWorkspace } from '../engine/coreEngine';
import { ActorContext, CoreGridWorkspace, RoleId } from '../types/coregrid';

const STORAGE_KEY = 'coregrid_workspaces_v1';
const ACTIVE_ID_KEY = 'coregrid_active_workspace_id_v1';

interface StoredState {
  workspaces: CoreGridWorkspace[];
  activeId: string;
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

export function useCoreGridStore() {
  const [initial] = useState<StoredState>(() => loadInitialState());
  const [workspaces, setWorkspaces] = useState<CoreGridWorkspace[]>(initial.workspaces);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(initial.activeId);
  const [activeRole, setActiveRoleState] = useState<RoleId>('Admin');
  const [activeMemberId, setActiveMemberId] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces));
      localStorage.setItem(ACTIVE_ID_KEY, activeWorkspaceId);
    } catch {
      // Ignore storage quota errors
    }
  }, [workspaces, activeWorkspaceId]);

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

  const updateActiveWorkspace = (
    updater: CoreGridWorkspace | ((prev: CoreGridWorkspace) => CoreGridWorkspace)
  ) => {
    setWorkspaces((prev) =>
      prev.map((w) => {
        if (w.id !== activeWorkspace.id) return w;
        return typeof updater === 'function' ? updater(w) : updater;
      })
    );
  };

  const createNewBlankWorkspace = () => {
    const blank = createBlankWorkspace();
    const count = workspaces.filter((w) => w.name.startsWith('Blank Workspace')).length;
    if (count > 0) {
      blank.name = `Blank Workspace ${count + 1}`;
    }
    setWorkspaces((prev) => [...prev, blank]);
    setActiveWorkspaceId(blank.id);
    setActiveMemberId('');
  };

  const resetDemo = () => {
    const fresh = createProcurementWorkspace();
    setWorkspaces((prev) => {
      const others = prev.filter((w) => w.id !== fresh.id);
      return [fresh, ...others];
    });
    setActiveWorkspaceId(fresh.id);
    setActiveRoleState('Admin');
    setActiveMemberId('');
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
    updateActiveWorkspace,
    createNewBlankWorkspace,
    resetDemo,
  };
}
