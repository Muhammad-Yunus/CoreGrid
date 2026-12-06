import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Layers,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  checkApprovalMatrixAclAlignment,
  getEffectiveACL,
  getGroupPath,
  getGroupPathLabel,
  getWorkspaceRoles,
  resolveEmployeeWorkspaceRole,
} from '../../engine/coreEngine';
import {
  ActorContext,
  CollectionACL,
  CoreGridWorkspace,
  OrgMember,
  PlatformUser,
  RoleAssignmentRule,
  RoleDefinition,
  RoleId,
  ScopedACLRule,
} from '../../types/coregrid';
import { LightCodeEditor } from '../common/LightCodeEditor';

interface AclTabProps {
  workspace: CoreGridWorkspace;
  platformUsers: PlatformUser[];
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
  onOpenAppUserDirectory?: () => void;
}

type AclSectionTab = 'roles' | 'collection_acl' | 'members' | 'scoped_policies';

export const AclTab: React.FC<AclTabProps> = ({
  workspace,
  platformUsers,
  onUpdateWorkspace,
  onOpenAppUserDirectory,
}) => {
  const roles = useMemo(() => getWorkspaceRoles(workspace), [workspace]);
  const orgGroups = workspace.orgGroups ?? [];
  const positions = workspace.positions ?? [];
  const orgMembers = workspace.orgMembers ?? [];
  const roleMappings = workspace.roleMappings ?? [];
  const aclPolicies = workspace.aclPolicies ?? [];

  const appUsers = useMemo(
    () => platformUsers.filter((u) => u.platformRole === 'APP_USERS'),
    [platformUsers]
  );

  const defaultAppUserRoleId = useMemo(
    () =>
      roles.find((r) => r.id === 'Staff')?.id ??
      roles[roles.length - 1]?.id ??
      roles[0]?.id ??
      'Staff',
    [roles]
  );

  const appUserMembers = useMemo(() => {
    return appUsers.map((user) => {
      const existing = orgMembers.find(
        (m) =>
          m.id === user.id ||
          (Boolean(m.email) && m.email!.toLowerCase() === user.email.toLowerCase())
      );
      const member: OrgMember = existing
        ? {
            ...existing,
            id: user.id,
            employeeName: user.name,
            email: user.email,
          }
        : {
            id: user.id,
            employeeName: user.name,
            email: user.email,
            roleId: defaultAppUserRoleId,
            groupId: '',
            positionId: '',
          };
      const resolved = resolveEmployeeWorkspaceRole(workspace, user, member, orgGroups);
      return {
        user,
        assigned: resolved.source !== 'default',
        resolved,
        member: {
          ...member,
          roleId: resolved.roleId,
        },
      };
    });
  }, [appUsers, orgMembers, defaultAppUserRoleId, workspace, orgGroups]);

  const [subTab, setSubTab] = useState<AclSectionTab>('roles');
  const [selectedRole, setSelectedRole] = useState<RoleId>(roles[0]?.id ?? 'Staff');

  // Search filters
  const [roleSearch, setRoleSearch] = useState('');
  const [memberSearch, setMemberSearch] = useState('');

  // New Role form
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleRank, setNewRoleRank] = useState(55);
  const [newRoleDesc, setNewRoleDesc] = useState('');

  // New Position -> Role mapping form
  const [mapPosId, setMapPosId] = useState('');
  const [mapPosRoleId, setMapPosRoleId] = useState(roles[0]?.id ?? 'Staff');

  // New Org Group -> Role mapping form
  const [mapGroupId, setMapGroupId] = useState('');
  const [mapGroupRoleId, setMapGroupRoleId] = useState(roles[0]?.id ?? 'Staff');
  const [mapGroupCascade, setMapGroupCascade] = useState(true);

  // Effective ACL Simulator
  const [simActorMode, setSimActorMode] = useState<'member' | 'custom'>(
    appUserMembers.length > 0 ? 'member' : 'custom'
  );
  const [simMemberId, setSimMemberId] = useState<string>(appUserMembers[0]?.user.id ?? '');
  const [simCustomRoleId, setSimCustomRoleId] = useState<string>(roles[0]?.id ?? 'Staff');
  const [simCustomGroupId, setSimCustomGroupId] = useState<string>(orgGroups[0]?.id ?? '');
  const [simCustomPosId, setSimCustomPosId] = useState<string>(positions[0]?.id ?? '');
  const [simCollectionId, setSimCollectionId] = useState<string>(
    workspace.collections[0]?.id ?? ''
  );

  useEffect(() => {
    if (!roles.some((r) => r.id === selectedRole)) {
      setSelectedRole(roles[0]?.id ?? 'Admin');
    }
    if (!roles.some((r) => r.id === simCustomRoleId)) {
      setSimCustomRoleId(roles[0]?.id ?? 'Staff');
    }
    if (!roles.some((r) => r.id === mapPosRoleId)) {
      setMapPosRoleId(roles[0]?.id ?? 'Staff');
    }
    if (!roles.some((r) => r.id === mapGroupRoleId)) {
      setMapGroupRoleId(roles[0]?.id ?? 'Staff');
    }
  }, [roles, selectedRole, simCustomRoleId, mapPosRoleId, mapGroupRoleId]);

  useEffect(() => {
    if (!workspace.collections.some((c) => c.id === simCollectionId)) {
      setSimCollectionId(workspace.collections[0]?.id ?? '');
    }
  }, [workspace.collections, simCollectionId]);

  useEffect(() => {
    if (
      appUserMembers.length > 0 &&
      !appUserMembers.some((row) => row.user.id === simMemberId)
    ) {
      setSimMemberId(appUserMembers[0].user.id);
    }
  }, [appUserMembers, simMemberId]);

  // ============================================================================
  // Role CRUD & Base Collection ACL
  // ============================================================================

  const filteredRoles = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    const sorted = [...roles].sort((a, b) => b.rank - a.rank);
    if (!q) return sorted;
    return sorted.filter(
      (r) =>
        r.id.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        (r.description ?? '').toLowerCase().includes(q)
    );
  }, [roles, roleSearch]);

  const handleAddRole = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newRoleName.trim();
    if (!cleanName) return;
    const roleId = cleanName.replace(/\s+/g, '_');
    if (roles.some((r) => r.id.toLowerCase() === roleId.toLowerCase())) return;

    const newRole: RoleDefinition = {
      id: roleId,
      name: cleanName,
      description: newRoleDesc.trim() || undefined,
      rank: Math.min(99, Math.max(1, Number(newRoleRank) || 50)),
    };

    const seedAclForCols: Record<string, CollectionACL> = {};
    workspace.collections.forEach((col) => {
      seedAclForCols[col.id] = {
        canRead: true,
        canCreate: true,
        canUpdate: newRole.rank >= 60,
        canDelete: false,
        rowFilter: 'all',
        hiddenFields: [],
        readOnlyFields: [],
      };
    });

    onUpdateWorkspace({
      ...workspace,
      roles: [...roles, newRole],
      acl: {
        ...workspace.acl,
        [newRole.id]: seedAclForCols,
      },
    });
    setSelectedRole(newRole.id);
    setNewRoleName('');
    setNewRoleDesc('');
  };

  const handleUpdateRole = (roleId: string, patch: Partial<RoleDefinition>) => {
    const baseRoles = workspace.roles && workspace.roles.length > 0 ? workspace.roles : roles;
    onUpdateWorkspace({
      ...workspace,
      roles: baseRoles.map((r) => (r.id === roleId ? { ...r, ...patch } : r)),
    });
  };

  const handleDeleteRole = (roleId: string) => {
    const target = roles.find((r) => r.id === roleId);
    if (!target || target.isSystem || roles.length <= 1) return;
    const nextAcl = { ...workspace.acl };
    delete nextAcl[roleId];
    const fallbackRoleId = roles.find((r) => r.id !== roleId)?.id ?? 'Staff';
    onUpdateWorkspace({
      ...workspace,
      roles: roles.filter((r) => r.id !== roleId),
      acl: nextAcl,
      roleMappings: roleMappings.filter((m) => m.roleId !== roleId),
      aclPolicies: aclPolicies.map((p) => ({
        ...p,
        roleIds: p.roleIds.filter((id) => id !== roleId),
      })),
    });
    if (selectedRole === roleId) {
      setSelectedRole(fallbackRoleId);
    }
  };

  const updateCollectionACL = (collectionId: string, patch: Partial<CollectionACL>) => {
    const current = getEffectiveACL(workspace, selectedRole, collectionId);
    const updated: CollectionACL = { ...current, ...patch };
    onUpdateWorkspace({
      ...workspace,
      acl: {
        ...workspace.acl,
        [selectedRole]: {
          ...(workspace.acl[selectedRole] ?? {}),
          [collectionId]: updated,
        },
      },
    });
  };

  const toggleFieldFlag = (
    collectionId: string,
    fieldName: string,
    targetList: 'hiddenFields' | 'readOnlyFields'
  ) => {
    const current = getEffectiveACL(workspace, selectedRole, collectionId);
    const list = current[targetList];
    const nextList = list.includes(fieldName)
      ? list.filter((f) => f !== fieldName)
      : [...list, fieldName];
    updateCollectionACL(collectionId, { [targetList]: nextList });
  };

  // ============================================================================
  // Org Groups Path Lookup (Directory managed in Centralize Config -> App User Directory)
  // ============================================================================

  const sortedOrgGroups = useMemo(() => {
    const depthMap = new Map<string, number>();
    const pathLabelMap = new Map<string, string>();
    orgGroups.forEach((g) => {
      depthMap.set(g.id, Math.max(0, getGroupPath(workspace, g.id).length - 1));
      pathLabelMap.set(g.id, getGroupPathLabel(workspace, g.id));
    });
    return {
      list: [...orgGroups].sort((a, b) =>
        (pathLabelMap.get(a.id) ?? a.name).localeCompare(pathLabelMap.get(b.id) ?? b.name)
      ),
      depthMap,
      pathLabelMap,
    };
  }, [orgGroups, workspace]);

  // ============================================================================
  // Workspace Role Mappings (App User -> Role, Position -> Role, Org Group -> Role)
  // ============================================================================

  const positionRoleRules = useMemo(
    () => roleMappings.filter((r) => r.targetType === 'position'),
    [roleMappings]
  );

  const groupRoleRules = useMemo(
    () => roleMappings.filter((r) => r.targetType === 'group'),
    [roleMappings]
  );

  const filteredMemberRows = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return appUserMembers;
    return appUserMembers.filter(({ user, member }) => {
      const grp = member.groupId ? sortedOrgGroups.pathLabelMap.get(member.groupId) ?? '' : '';
      const pos = member.positionId
        ? positions.find((p) => p.id === member.positionId)?.title ?? ''
        : '';
      return (
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        member.roleId.toLowerCase().includes(q) ||
        grp.toLowerCase().includes(q) ||
        pos.toLowerCase().includes(q)
      );
    });
  }, [appUserMembers, memberSearch, sortedOrgGroups.pathLabelMap, positions]);

  const handleSetUserDirectRole = (userId: string, roleId: string) => {
    const withoutUser = roleMappings.filter(
      (r) => !(r.targetType === 'user' && r.targetId === userId)
    );
    if (!roleId) {
      onUpdateWorkspace({
        ...workspace,
        roleMappings: withoutUser,
      });
      return;
    }
    const nextRule: RoleAssignmentRule = {
      id: `rm_usr_${userId}`,
      targetType: 'user',
      targetId: userId,
      roleId,
    };
    onUpdateWorkspace({
      ...workspace,
      roleMappings: [...withoutUser, nextRule],
    });
  };

  const handleUpsertPositionRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapPosId || !mapPosRoleId) return;
    const withoutPos = roleMappings.filter(
      (r) => !(r.targetType === 'position' && r.targetId === mapPosId)
    );
    const nextRule: RoleAssignmentRule = {
      id: `rm_pos_${mapPosId}`,
      targetType: 'position',
      targetId: mapPosId,
      roleId: mapPosRoleId,
    };
    onUpdateWorkspace({
      ...workspace,
      roleMappings: [...withoutPos, nextRule],
    });
    setMapPosId('');
  };

  const handleUpsertGroupRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapGroupId || !mapGroupRoleId) return;
    const withoutGrp = roleMappings.filter(
      (r) => !(r.targetType === 'group' && r.targetId === mapGroupId)
    );
    const nextRule: RoleAssignmentRule = {
      id: `rm_grp_${mapGroupId}`,
      targetType: 'group',
      targetId: mapGroupId,
      roleId: mapGroupRoleId,
      cascadeChildGroups: mapGroupCascade,
    };
    onUpdateWorkspace({
      ...workspace,
      roleMappings: [...withoutGrp, nextRule],
    });
    setMapGroupId('');
  };

  const handleUpdateRoleMapping = (ruleId: string, patch: Partial<RoleAssignmentRule>) => {
    onUpdateWorkspace({
      ...workspace,
      roleMappings: roleMappings.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)),
    });
  };

  const handleDeleteRoleMapping = (ruleId: string) => {
    onUpdateWorkspace({
      ...workspace,
      roleMappings: roleMappings.filter((r) => r.id !== ruleId),
    });
  };

  // ============================================================================
  // Combined Role + Group + Position ACL Policies
  // ============================================================================

  const handleAddPolicy = () => {
    const nextPolicy: ScopedACLRule = {
      id: `aclpol_${Date.now()}`,
      name: `Scoped Policy ${aclPolicies.length + 1}`,
      enabled: true,
      priority: (aclPolicies.length + 1) * 10,
      collectionId: workspace.collections[0]?.id ?? '*',
      roleIds: [],
      groupIds: orgGroups[0] ? [orgGroups[0].id] : [],
      cascadeChildGroups: true,
      positionIds: [],
      effect: 'restrict',
      canRead: true,
      canCreate: true,
      canUpdate: true,
      canDelete: false,
      rowFilter: 'all',
      hiddenFields: [],
      readOnlyFields: [],
    };
    onUpdateWorkspace({
      ...workspace,
      aclPolicies: [...aclPolicies, nextPolicy],
    });
  };

  const handleUpdatePolicy = (policyId: string, patch: Partial<ScopedACLRule>) => {
    onUpdateWorkspace({
      ...workspace,
      aclPolicies: aclPolicies.map((p) => (p.id === policyId ? { ...p, ...patch } : p)),
    });
  };

  const handleDeletePolicy = (policyId: string) => {
    onUpdateWorkspace({
      ...workspace,
      aclPolicies: aclPolicies.filter((p) => p.id !== policyId),
    });
  };

  const togglePolicyIdInArray = (
    policy: ScopedACLRule,
    key: 'roleIds' | 'groupIds' | 'positionIds' | 'hiddenFields' | 'readOnlyFields',
    itemId: string
  ) => {
    const curr = policy[key];
    const next = curr.includes(itemId)
      ? curr.filter((x) => x !== itemId)
      : [...curr, itemId];
    handleUpdatePolicy(policy.id, { [key]: next });
  };

  const simulatedActor: ActorContext = useMemo(() => {
    if (simActorMode === 'member') {
      const match = appUserMembers.find((row) => row.user.id === simMemberId)?.member;
      if (match) {
        return {
          roleId: match.roleId,
          memberId: match.id,
          employeeName: match.employeeName,
          groupId: match.groupId || undefined,
          positionId: match.positionId || undefined,
        };
      }
    }
    return {
      roleId: simCustomRoleId,
      groupId: simCustomGroupId || undefined,
      positionId: simCustomPosId || undefined,
    };
  }, [simActorMode, simMemberId, appUserMembers, simCustomRoleId, simCustomGroupId, simCustomPosId]);

  const simulatedEffectiveAcl = useMemo(() => {
    if (!simCollectionId) return null;
    return getEffectiveACL(workspace, simulatedActor, simCollectionId);
  }, [workspace, simulatedActor, simCollectionId]);

  const approvalNodesAudit = useMemo(() => {
    const items: Array<{
      flowName: string;
      nodeLabel: string;
      collectionId: string;
      assigneeRole: string;
      assigneeGroupName?: string;
      assigneePositionTitle?: string;
      alignment: ReturnType<typeof checkApprovalMatrixAclAlignment>;
    }> = [];
    workspace.flows.forEach((flow) => {
      flow.nodes.forEach((node) => {
        if (node.type !== 'approval_wait') return;
        const assigneeRole = String(node.config.assigneeRole ?? 'Manager');
        const assigneeGroupId = String(node.config.assigneeGroupId ?? '') || undefined;
        const assigneePositionId = String(node.config.assigneePositionId ?? '') || undefined;
        const watchField = String(node.config.watchField ?? 'status');
        const alignment = checkApprovalMatrixAclAlignment(
          workspace,
          { assigneeRole, assigneeGroupId, assigneePositionId, watchField },
          flow.collectionId
        );
        items.push({
          flowName: flow.name,
          nodeLabel: node.label,
          collectionId: flow.collectionId,
          assigneeRole,
          assigneeGroupName: assigneeGroupId
            ? getGroupPathLabel(workspace, assigneeGroupId)
            : undefined,
          assigneePositionTitle: assigneePositionId
            ? positions.find((p) => p.id === assigneePositionId)?.title
            : undefined,
          alignment,
        });
      });
    });
    return items;
  }, [workspace, positions]);

  const selectedRoleObj = roles.find((r) => r.id === selectedRole) ?? roles[0];

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* ACL Sub-Navigation Bar */}
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                {
                  id: 'roles',
                  label: `Roles (${roles.length})`,
                  icon: UserCheck,
                },
                {
                  id: 'collection_acl',
                  label: `Collection ACL (${workspace.collections.length})`,
                  icon: Shield,
                },
                {
                  id: 'members',
                  label: `Members (${roleMappings.length})`,
                  icon: Users,
                },
                {
                  id: 'scoped_policies',
                  label: `Combined Role+Group ACL (${aclPolicies.length})`,
                  icon: Layers,
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = subTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSubTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="tabular-nums">
              Approval Nodes Audited:{' '}
              <strong className="text-slate-800">{approvalNodesAudit.length}</strong>
            </span>
            {approvalNodesAudit.some((a) => !a.alignment.aligned) ? (
              <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
                <ShieldAlert className="w-3.5 h-3.5" />
                {approvalNodesAudit.filter((a) => !a.alignment.aligned).length} ACL Warning
              </span>
            ) : approvalNodesAudit.length > 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                All Approvals Aligned
              </span>
            ) : null}
          </div>
        </div>

        {/* SECTION 1: Dedicated Dynamic Role Management */}
        {subTab === 'roles' && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Dynamic Role Registry ({roles.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Manage custom platform roles (e.g. Finance Approver, Plant Supervisor, Auditor), set hierarchy rank, and inspect assigned members or ACL policies.
                  </p>
                </div>
              </div>

              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={roleSearch}
                  onChange={(e) => setRoleSearch(e.target.value)}
                  placeholder="Search roles by name or key..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-blue-500"
                />
              </div>
            </div>

            {/* Add New Role Bar */}
            <form
              onSubmit={handleAddRole}
              className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-end gap-2.5"
            >
              <div className="w-52">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  New Role Name / Key
                </label>
                <input
                  type="text"
                  required
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="e.g. Finance_Approver"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md bg-white"
                />
              </div>
              <div className="w-24">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Rank (1-99)
                </label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={newRoleRank}
                  onChange={(e) => setNewRoleRank(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md bg-white"
                />
              </div>
              <div className="flex-1 min-w-[220px]">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Scope, responsibilities, and approval authority..."
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Role
              </button>
            </form>

            {/* Scalable High-Density Roles Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Role Key</th>
                    <th className="py-2.5 px-3">Display Name</th>
                    <th className="py-2.5 px-3 w-24">Rank</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3 text-right">Members</th>
                    <th className="py-2.5 px-3 text-right">Scoped Policies</th>
                    <th className="py-2.5 px-4 text-right">Collection ACL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredRoles.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        No roles match &ldquo;{roleSearch}&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    filteredRoles.map((r) => {
                      const memberCount = appUserMembers.filter(
                        (row) => row.member.roleId === r.id
                      ).length;
                      const policyCount = aclPolicies.filter((p) =>
                        p.roleIds.includes(r.id)
                      ).length;
                      return (
                        <tr key={r.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-semibold text-slate-900">
                                {r.id}
                              </span>
                              {r.isSystem && (
                                <span className="text-[10px] font-mono text-slate-500">
                                  · system
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="text"
                              value={r.name}
                              onChange={(e) => handleUpdateRole(r.id, { name: e.target.value })}
                              className="w-44 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="number"
                              min={1}
                              max={100}
                              disabled={r.isSystem}
                              value={r.rank}
                              onChange={(e) =>
                                handleUpdateRole(r.id, { rank: Number(e.target.value) || 10 })
                              }
                              className="w-16 px-2 py-1 text-xs font-mono tabular-nums border border-slate-200 rounded bg-white disabled:bg-slate-100"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="text"
                              value={r.description ?? ''}
                              onChange={(e) =>
                                handleUpdateRole(r.id, { description: e.target.value })
                              }
                              placeholder="Role description..."
                              className="w-full min-w-[200px] px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            {memberCount}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            {policyCount}
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRole(r.id);
                                  setSubTab('collection_acl');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                              >
                                <span>Configure ACL</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                              {!r.isSystem && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRole(r.id)}
                                  title="Delete role"
                                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SECTION 2: Dedicated Base Collection ACL Matrix */}
        {subTab === 'collection_acl' && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Shield className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Collection ACL Matrix — Role: {selectedRoleObj?.name ?? selectedRole}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Configure base Read/Create/Update/Delete permissions, row predicates (e.g.{' '}
                    <span className="font-mono">department == Engineering</span> or{' '}
                    <span className="font-mono">{'{{actor.departmentName}}'}</span>), and field visibility masks.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label htmlFor="acl-role-select" className="text-xs font-medium text-slate-600">
                  Target Role:
                </label>
                <select
                  id="acl-role-select"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white text-slate-900"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} (Rank {r.rank})
                    </option>
                  ))}
                </select>
                {roles.length <= 6 && (
                  <div className="hidden lg:flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                    {roles.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedRole(r.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                          selectedRole === r.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {r.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {workspace.collections.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Create collections in Data Modeler to configure role permissions.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Collection</th>
                      <th className="py-2.5 px-3 text-center">Read</th>
                      <th className="py-2.5 px-3 text-center">Create</th>
                      <th className="py-2.5 px-3 text-center">Update</th>
                      <th className="py-2.5 px-3 text-center">Delete</th>
                      <th className="py-2.5 px-4 min-w-[260px]">Row-Level Predicate (Linted)</th>
                      <th className="py-2.5 px-4">Hidden Fields</th>
                      <th className="py-2.5 px-4">Read-Only Fields</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {workspace.collections.map((col) => {
                      const acl = getEffectiveACL(workspace, selectedRole, col.id);
                      return (
                        <tr key={col.id} className="align-top hover:bg-slate-50/50">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">{col.name}</div>
                            <div className="font-mono text-[11px] text-slate-400">{col.id}</div>
                          </td>
                          {(['canRead', 'canCreate', 'canUpdate', 'canDelete'] as const).map(
                            (perm) => (
                              <td key={perm} className="py-3 px-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={acl[perm]}
                                  onChange={(e) =>
                                    updateCollectionACL(col.id, { [perm]: e.target.checked })
                                  }
                                  className="w-4 h-4 rounded border-slate-300 text-blue-600"
                                />
                              </td>
                            )
                          )}
                          <td className="py-3 px-4">
                            <LightCodeEditor
                              value={acl.rowFilter}
                              onChange={(next) =>
                                updateCollectionACL(col.id, { rowFilter: next })
                              }
                              language="predicate"
                              compact
                              showLintPanel
                              lintContext={{ knownFields: col.fields.map((f) => f.name) }}
                              placeholder="all or field == {{actor.departmentName}}"
                            />
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap gap-1 max-w-[220px]">
                              {col.fields.map((f) => {
                                const active = acl.hiddenFields.includes(f.name);
                                return (
                                  <button
                                    key={f.name}
                                    type="button"
                                    onClick={() =>
                                      toggleFieldFlag(col.id, f.name, 'hiddenFields')
                                    }
                                    className={`px-1.5 py-0.5 rounded border font-mono text-[11px] transition-colors ${
                                      active
                                        ? 'bg-rose-50 border-rose-300 text-rose-700 font-medium'
                                        : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800'
                                    }`}
                                  >
                                    {f.name}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap gap-1 max-w-[220px]">
                              {col.fields.map((f) => {
                                const active = acl.readOnlyFields.includes(f.name);
                                return (
                                  <button
                                    key={f.name}
                                    type="button"
                                    onClick={() =>
                                      toggleFieldFlag(col.id, f.name, 'readOnlyFields')
                                    }
                                    className={`px-1.5 py-0.5 rounded border font-mono text-[11px] transition-colors ${
                                      active
                                        ? 'bg-amber-50 border-amber-300 text-amber-800 font-medium'
                                        : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800'
                                    }`}
                                  >
                                    {f.name}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* SECTION 3: Workspace Role Mappings (App Users, Positions & Org Groups -> Workspace Roles) */}
        {subTab === 'members' && (
          <div className="space-y-5">
            {/* Card 1: Direct App User -> Workspace Role Mapping */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Workspace Members — App User Role Mapping ({appUserMembers.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Map global Employees (App Users), Positions, or Org Groups to Roles in{' '}
                      <strong className="text-slate-700">{workspace.name}</strong>. Priority:
                      Direct User Override › Position › Org Group › Default ({defaultAppUserRoleId}).
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Filter employees..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-blue-500"
                    />
                  </div>
                  {onOpenAppUserDirectory && (
                    <button
                      type="button"
                      onClick={onOpenAppUserDirectory}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <span>App User Directory</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Employee (App User)</th>
                      <th className="py-2.5 px-3">Global Org Group</th>
                      <th className="py-2.5 px-3">Global Position</th>
                      <th className="py-2.5 px-3">Effective Workspace Role</th>
                      <th className="py-2.5 px-4">Direct Role Override</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredMemberRows.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          {appUserMembers.length === 0
                            ? 'No App Users registered yet. Manage users and global Employee profiles in Centralize Platform Configuration.'
                            : `No employees match "${memberSearch}".`}
                        </td>
                      </tr>
                    ) : (
                      filteredMemberRows.map(({ user, member, resolved }) => {
                        const directRule = roleMappings.find(
                          (r) => r.targetType === 'user' && r.targetId === user.id
                        );
                        const groupPath = member.groupId
                          ? sortedOrgGroups.pathLabelMap.get(member.groupId)
                          : '';
                        const posTitle = member.positionId
                          ? positions.find((p) => p.id === member.positionId)?.title
                          : '';
                        const sourceBadge =
                          resolved.source === 'user'
                            ? { label: 'Direct User', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
                            : resolved.source === 'position'
                            ? { label: 'Via Position', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
                            : resolved.source === 'group'
                            ? { label: 'Via Org Group', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
                            : { label: 'Default', cls: 'bg-slate-100 text-slate-600 border-slate-200' };

                        return (
                          <tr key={user.id} className="hover:bg-slate-50/60">
                            <td className="py-2.5 px-4">
                              <div className="font-medium text-slate-900">{user.name}</div>
                              <div className="text-[11px] font-mono text-slate-400">
                                {user.email}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-slate-700">
                              {groupPath ? (
                                <span className="inline-block max-w-[240px] truncate" title={groupPath}>
                                  {groupPath}
                                </span>
                              ) : (
                                <span className="text-slate-400 italic">Unassigned</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700">
                              {posTitle ? (
                                <span>{posTitle}</span>
                              ) : (
                                <span className="text-slate-400 italic">Unassigned</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="inline-flex items-center gap-1.5">
                                <span className="font-semibold text-slate-900">
                                  {roles.find((r) => r.id === resolved.roleId)?.name ?? resolved.roleId}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 text-[10px] font-medium border rounded ${sourceBadge.cls}`}
                                >
                                  {sourceBadge.label}
                                </span>
                              </div>
                            </td>
                            <td className="py-2.5 px-4">
                              <select
                                value={directRule?.roleId ?? ''}
                                onChange={(e) => handleSetUserDirectRole(user.id, e.target.value)}
                                className="w-56 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                              >
                                <option value="">
                                  Auto (Inherit Position / Group / {defaultAppUserRoleId})
                                </option>
                                {roles.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.name}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Card 2 & 3: Position -> Role & Org Group -> Role Mappings */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
              {/* Assign Position (Jabatan) -> Workspace Role */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2.5">
                  <Briefcase className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Position → Workspace Role ({positionRoleRules.length})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Assign a global Position so any employee holding that Position automatically receives the selected Role in this workspace.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-2 px-4">Global Position</th>
                        <th className="py-2 px-3">Assigned Role</th>
                        <th className="py-2 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {positionRoleRules.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="py-6 text-center text-slate-400">
                            No Position-to-Role rules yet. Assign one below.
                          </td>
                        </tr>
                      ) : (
                        positionRoleRules.map((rule) => {
                          const pos = positions.find((p) => p.id === rule.targetId);
                          return (
                            <tr key={rule.id} className="hover:bg-slate-50/60">
                              <td className="py-2.5 px-4">
                                <div className="font-medium text-slate-900">
                                  {pos ? `${pos.title} (L${pos.levelRank})` : rule.targetId}
                                </div>
                                {pos?.code && (
                                  <div className="text-[10px] font-mono text-slate-400">
                                    {pos.code}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={rule.roleId}
                                  onChange={(e) =>
                                    handleUpdateRoleMapping(rule.id, { roleId: e.target.value })
                                  }
                                  className="px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                                >
                                  {roles.map((r) => (
                                    <option key={r.id} value={r.id}>
                                      {r.name}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-2.5 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRoleMapping(rule.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                  title="Remove mapping"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <form
                  onSubmit={handleUpsertPositionRole}
                  className="p-4 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-end gap-2"
                >
                  <div className="flex-1 min-w-[160px]">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Global Position
                    </label>
                    <select
                      required
                      value={mapPosId}
                      onChange={(e) => setMapPosId(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    >
                      <option value="">Select Position...</option>
                      {positions.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} (L{p.levelRank})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-40">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Workspace Role
                    </label>
                    <select
                      value={mapPosRoleId}
                      onChange={(e) => setMapPosRoleId(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={!mapPosId}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-amber-600 rounded-md hover:bg-amber-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Assign Position
                  </button>
                </form>
              </div>

              {/* Assign Org Group (Entity / Division / Department / Team / Unit) -> Workspace Role */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2.5">
                  <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Org Group → Workspace Role ({groupRoleRules.length})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Assign a Team, Division, Department, or Entity so employees in that branch automatically receive the selected Role.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-2 px-4">Org Group</th>
                        <th className="py-2 px-2 text-center">Cascade</th>
                        <th className="py-2 px-3">Assigned Role</th>
                        <th className="py-2 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {groupRoleRules.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-slate-400">
                            No Org Group-to-Role rules yet. Assign one below.
                          </td>
                        </tr>
                      ) : (
                        groupRoleRules.map((rule) => {
                          const grp = orgGroups.find((g) => g.id === rule.targetId);
                          const pathLabel =
                            sortedOrgGroups.pathLabelMap.get(rule.targetId) ?? rule.targetId;
                          return (
                            <tr key={rule.id} className="hover:bg-slate-50/60">
                              <td className="py-2.5 px-4">
                                <div className="font-medium text-slate-900">
                                  {grp?.name ?? rule.targetId}
                                  {grp?.level && (
                                    <span className="ml-1.5 text-[10px] font-mono text-indigo-700 bg-indigo-50 border border-indigo-200 px-1 py-0.5 rounded">
                                      {grp.level}
                                    </span>
                                  )}
                                </div>
                                <div
                                  className="text-[10px] font-mono text-slate-400 truncate max-w-[200px]"
                                  title={pathLabel}
                                >
                                  {pathLabel}
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-center">
                                <input
                                  type="checkbox"
                                  checked={rule.cascadeChildGroups !== false}
                                  onChange={(e) =>
                                    handleUpdateRoleMapping(rule.id, {
                                      cascadeChildGroups: e.target.checked,
                                    })
                                  }
                                  title="Cascade role assignment to child teams/units"
                                  className="rounded border-slate-300 text-indigo-600"
                                />
                              </td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={rule.roleId}
                                  onChange={(e) =>
                                    handleUpdateRoleMapping(rule.id, { roleId: e.target.value })
                                  }
                                  className="px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                                >
                                  {roles.map((r) => (
                                    <option key={r.id} value={r.id}>
                                      {r.name}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-2.5 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRoleMapping(rule.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                  title="Remove mapping"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <form
                  onSubmit={handleUpsertGroupRole}
                  className="p-4 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-end gap-2"
                >
                  <div className="flex-1 min-w-[170px]">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Global Org Group
                    </label>
                    <select
                      required
                      value={mapGroupId}
                      onChange={(e) => setMapGroupId(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    >
                      <option value="">Select Group...</option>
                      {sortedOrgGroups.list.map((g) => (
                        <option key={g.id} value={g.id}>
                          {sortedOrgGroups.pathLabelMap.get(g.id)} ({g.level})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-36">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Workspace Role
                    </label>
                    <select
                      value={mapGroupRoleId}
                      onChange={(e) => setMapGroupRoleId(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 pb-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mapGroupCascade}
                      onChange={(e) => setMapGroupCascade(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    <span>Cascade</span>
                  </label>
                  <button
                    type="submit"
                    disabled={!mapGroupId}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Assign Group
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 4: Combined Role + Cascading Group + Position ACL Policies + Simulator */}
        {subTab === 'scoped_policies' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left 8 cols: Scoped Policies Builder */}
            <div className="xl:col-span-8 space-y-4">
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-600" />
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        Combined Role + Org Group + Position ACL Policies
                      </h2>
                      <p className="text-xs text-slate-500">
                        Combine Role, Cascading Group hierarchy, and Position to enforce dynamic
                        row predicates (<code className="font-mono">{'{{actor.departmentName}}'}</code>) and field masks.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {onOpenAppUserDirectory && (
                      <button
                        type="button"
                        onClick={onOpenAppUserDirectory}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        <span>App User Directory</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleAddPolicy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      New Scoped Policy
                    </button>
                  </div>
                </div>

                {aclPolicies.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No combined ACL policies configured yet. Click <strong>+ New Scoped Policy</strong> to layer Group &amp; Position rules onto roles.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {aclPolicies.map((pol) => {
                      const targetCol = workspace.collections.find(
                        (c) => c.id === pol.collectionId
                      );
                      const knownFields = targetCol
                        ? targetCol.fields.map((f) => f.name)
                        : [];

                      return (
                        <div key={pol.id} className="p-4 space-y-3 bg-white">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 flex-1">
                              <input
                                type="checkbox"
                                checked={pol.enabled}
                                onChange={(e) =>
                                  handleUpdatePolicy(pol.id, { enabled: e.target.checked })
                                }
                                className="rounded border-slate-300 text-blue-600"
                              />
                              <input
                                type="text"
                                value={pol.name}
                                onChange={(e) =>
                                  handleUpdatePolicy(pol.id, { name: e.target.value })
                                }
                                className="w-60 px-2 py-1 text-xs font-semibold border border-slate-300 rounded"
                              />
                              <select
                                value={pol.effect}
                                onChange={(e) =>
                                  handleUpdatePolicy(pol.id, {
                                    effect: e.target.value as 'allow' | 'restrict',
                                  })
                                }
                                className={`px-2 py-1 text-xs font-mono font-semibold border rounded ${
                                  pol.effect === 'allow'
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    : 'bg-amber-50 border-amber-300 text-amber-800'
                                }`}
                              >
                                <option value="restrict">RESTRICT (AND/Mask)</option>
                                <option value="allow">ALLOW (Grant)</option>
                              </select>
                              <select
                                value={pol.collectionId}
                                onChange={(e) =>
                                  handleUpdatePolicy(pol.id, { collectionId: e.target.value })
                                }
                                className="px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-slate-50"
                              >
                                <option value="*">* (All Collections)</option>
                                {workspace.collections.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.id}
                                  </option>
                                ))}
                              </select>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-slate-400">Priority:</span>
                                <input
                                  type="number"
                                  value={pol.priority}
                                  onChange={(e) =>
                                    handleUpdatePolicy(pol.id, {
                                      priority: Number(e.target.value) || 0,
                                    })
                                  }
                                  className="w-14 px-1.5 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                                />
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeletePolicy(pol.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Target Roles, Groups (Cascade), Positions */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
                            <div className="p-2.5 rounded border border-slate-200 bg-slate-50/50 space-y-1.5">
                              <div className="font-semibold text-slate-600">
                                Match Roles ({pol.roleIds.length === 0 ? 'Any' : pol.roleIds.length})
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {roles.map((r) => {
                                  const on = pol.roleIds.includes(r.id);
                                  return (
                                    <button
                                      key={r.id}
                                      type="button"
                                      onClick={() =>
                                        togglePolicyIdInArray(pol, 'roleIds', r.id)
                                      }
                                      className={`px-1.5 py-0.5 rounded border text-[10px] font-mono ${
                                        on
                                          ? 'bg-blue-600 border-blue-600 text-white'
                                          : 'bg-white border-slate-200 text-slate-600'
                                      }`}
                                    >
                                      {r.name}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="p-2.5 rounded border border-slate-200 bg-slate-50/50 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-600">
                                  Match Groups ({pol.groupIds.length === 0 ? 'Any' : pol.groupIds.length})
                                </span>
                                <label className="inline-flex items-center gap-1 text-[10px] text-indigo-700 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={pol.cascadeChildGroups}
                                    onChange={(e) =>
                                      handleUpdatePolicy(pol.id, {
                                        cascadeChildGroups: e.target.checked,
                                      })
                                    }
                                    className="rounded border-slate-300"
                                  />
                                  <span>Cascade</span>
                                </label>
                              </div>
                              <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                                {sortedOrgGroups.list.map((g) => {
                                  const on = pol.groupIds.includes(g.id);
                                  return (
                                    <button
                                      key={g.id}
                                      type="button"
                                      onClick={() =>
                                        togglePolicyIdInArray(pol, 'groupIds', g.id)
                                      }
                                      title={sortedOrgGroups.pathLabelMap.get(g.id)}
                                      className={`px-1.5 py-0.5 rounded border text-[10px] font-mono ${
                                        on
                                          ? 'bg-indigo-600 border-indigo-600 text-white'
                                          : 'bg-white border-slate-200 text-slate-600'
                                      }`}
                                    >
                                      {g.name}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="p-2.5 rounded border border-slate-200 bg-slate-50/50 space-y-1.5">
                              <div className="font-semibold text-slate-600">
                                Match Position ({pol.positionIds.length === 0 ? 'Any' : pol.positionIds.length})
                              </div>
                              <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                                {positions.map((pos) => {
                                  const on = pol.positionIds.includes(pos.id);
                                  return (
                                    <button
                                      key={pos.id}
                                      type="button"
                                      onClick={() =>
                                        togglePolicyIdInArray(pol, 'positionIds', pos.id)
                                      }
                                      className={`px-1.5 py-0.5 rounded border text-[10px] font-mono ${
                                        on
                                          ? 'bg-amber-600 border-amber-600 text-white'
                                          : 'bg-white border-slate-200 text-slate-600'
                                      }`}
                                    >
                                      {pos.title}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          {/* Permissions + Row Filter + Field Masks */}
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                            <div className="md:col-span-4 flex flex-wrap gap-3 pt-1 text-xs">
                              {(['canRead', 'canCreate', 'canUpdate', 'canDelete'] as const).map(
                                (perm) => (
                                  <label
                                    key={perm}
                                    className="inline-flex items-center gap-1 text-[11px] text-slate-700 cursor-pointer"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={pol[perm] !== false}
                                      onChange={(e) =>
                                        handleUpdatePolicy(pol.id, { [perm]: e.target.checked })
                                      }
                                      className="rounded border-slate-300 text-blue-600"
                                    />
                                    <span>{perm.replace('can', '')}</span>
                                  </label>
                                )
                              )}
                            </div>

                            <div className="md:col-span-8">
                              <LightCodeEditor
                                value={pol.rowFilter}
                                onChange={(next) =>
                                  handleUpdatePolicy(pol.id, { rowFilter: next })
                                }
                                language="predicate"
                                compact
                                showLintPanel
                                label="Row Filter Predicate (supports {{actor.departmentName}}, {{actor.entityName}})"
                                lintContext={{ knownFields }}
                                placeholder="department == {{actor.departmentName}}"
                              />
                            </div>
                          </div>

                          {targetCol && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                              <div>
                                <span className="block text-[10px] font-semibold text-rose-700 mb-1">
                                  Hide Fields
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  {targetCol.fields.map((f) => (
                                    <button
                                      key={f.name}
                                      type="button"
                                      onClick={() =>
                                        togglePolicyIdInArray(pol, 'hiddenFields', f.name)
                                      }
                                      className={`px-1.5 py-0.5 rounded border font-mono text-[10px] ${
                                        pol.hiddenFields.includes(f.name)
                                          ? 'bg-rose-50 border-rose-300 text-rose-700 font-semibold'
                                          : 'bg-slate-50 border-slate-200 text-slate-500'
                                      }`}
                                    >
                                      {f.name}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <span className="block text-[10px] font-semibold text-amber-800 mb-1">
                                  Force Read-Only Fields
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  {targetCol.fields.map((f) => (
                                    <button
                                      key={f.name}
                                      type="button"
                                      onClick={() =>
                                        togglePolicyIdInArray(pol, 'readOnlyFields', f.name)
                                      }
                                      className={`px-1.5 py-0.5 rounded border font-mono text-[10px] ${
                                        pol.readOnlyFields.includes(f.name)
                                          ? 'bg-amber-50 border-amber-300 text-amber-800 font-semibold'
                                          : 'bg-slate-50 border-slate-200 text-slate-500'
                                      }`}
                                    >
                                      {f.name}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right 4 cols: Live Effective ACL Simulator + Approval Matrix Alignment */}
            <div className="xl:col-span-4 space-y-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Effective ACL Simulator
                  </h3>
                  <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded text-[11px]">
                    <button
                      type="button"
                      onClick={() => setSimActorMode('member')}
                      className={`px-2 py-0.5 rounded ${
                        simActorMode === 'member'
                          ? 'bg-white text-slate-900 shadow-xs font-medium'
                          : 'text-slate-600'
                      }`}
                    >
                      Member
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimActorMode('custom')}
                      className={`px-2 py-0.5 rounded ${
                        simActorMode === 'custom'
                          ? 'bg-white text-slate-900 shadow-xs font-medium'
                          : 'text-slate-600'
                      }`}
                    >
                      Custom
                    </button>
                  </div>
                </div>

                {simActorMode === 'member' ? (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Simulated App User
                    </label>
                    <select
                      value={simMemberId}
                      onChange={(e) => setSimMemberId(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    >
                      {appUserMembers.length === 0 && (
                        <option value="">No App Users registered</option>
                      )}
                      {appUserMembers.map(({ member }) => (
                        <option key={member.id} value={member.id}>
                          {member.employeeName} ({member.roleId})
                          {member.groupId ? ` · ${getGroupPathLabel(workspace, member.groupId)}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Role
                      </label>
                      <select
                        value={simCustomRoleId}
                        onChange={(e) => setSimCustomRoleId(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      >
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Org Group
                      </label>
                      <select
                        value={simCustomGroupId}
                        onChange={(e) => setSimCustomGroupId(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      >
                        <option value="">None</option>
                        {sortedOrgGroups.list.map((g) => (
                          <option key={g.id} value={g.id}>
                            {sortedOrgGroups.pathLabelMap.get(g.id)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Position
                      </label>
                      <select
                        value={simCustomPosId}
                        onChange={(e) => setSimCustomPosId(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      >
                        <option value="">None</option>
                        {positions.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Target Collection
                  </label>
                  <select
                    value={simCollectionId}
                    onChange={(e) => setSimCollectionId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
                  >
                    {workspace.collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id}
                      </option>
                    ))}
                  </select>
                </div>

                {simulatedEffectiveAcl && (
                  <div className="p-3 rounded-md border border-slate-200 bg-slate-50 space-y-2 text-xs">
                    <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                      {(
                        [
                          ['Read', simulatedEffectiveAcl.canRead],
                          ['Create', simulatedEffectiveAcl.canCreate],
                          ['Update', simulatedEffectiveAcl.canUpdate],
                          ['Delete', simulatedEffectiveAcl.canDelete],
                        ] as const
                      ).map(([lbl, ok]) => (
                        <span
                          key={lbl}
                          className={`px-2 py-0.5 rounded font-semibold border ${
                            ok
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-rose-50 border-rose-200 text-rose-700'
                          }`}
                        >
                          {lbl}: {ok ? 'YES' : 'NO'}
                        </span>
                      ))}
                    </div>
                    <div className="font-mono text-[11px] text-slate-700">
                      <span className="text-slate-400">rowFilter:</span>{' '}
                      <strong>{simulatedEffectiveAcl.rowFilter || 'all'}</strong>
                    </div>
                    <div className="font-mono text-[11px] text-slate-700">
                      <span className="text-slate-400">hiddenFields:</span>{' '}
                      {simulatedEffectiveAcl.hiddenFields.length > 0
                        ? simulatedEffectiveAcl.hiddenFields.join(', ')
                        : 'none'}
                    </div>
                    <div className="font-mono text-[11px] text-slate-700">
                      <span className="text-slate-400">readOnlyFields:</span>{' '}
                      {simulatedEffectiveAcl.readOnlyFields.length > 0
                        ? simulatedEffectiveAcl.readOnlyFields.join(', ')
                        : 'none'}
                    </div>
                  </div>
                )}
              </div>

              {/* Human Approval Matrix Alignment Audit */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Flow Approval Matrix Alignment
                </h3>
                {approvalNodesAudit.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No <code className="font-mono">approval_wait</code> nodes in workspace flows yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {approvalNodesAudit.map((item, idx) => (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-md border text-[11px] space-y-1 ${
                          item.alignment.aligned
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                            : 'bg-rose-50 border-rose-200 text-rose-900'
                        }`}
                      >
                        <div className="font-mono font-semibold flex items-center justify-between gap-2">
                          <span className="truncate">
                            {item.flowName} · {item.nodeLabel}
                          </span>
                          {item.alignment.aligned ? (
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          )}
                        </div>
                        <div className="text-[10px] opacity-80">
                          Role: {item.assigneeRole}
                          {item.assigneeGroupName ? ` · Group: ${item.assigneeGroupName}` : ''}
                          {item.assigneePositionTitle
                            ? ` · Position: ${item.assigneePositionTitle}`
                            : ''}
                        </div>
                        <div className="text-[10px]">{item.alignment.note}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
