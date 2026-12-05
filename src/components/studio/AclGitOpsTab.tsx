import React, { useEffect, useMemo, useRef, useState } from 'react';
import { dump as yamlDump, load as yamlLoad } from 'js-yaml';
import {
  Briefcase,
  Building2,
  Check,
  Copy,
  Download,
  FileCode2,
  FileUp,
  FolderTree,
  Layers,
  Plus,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  checkApprovalMatrixAclAlignment,
  getDescendantGroupIds,
  getEffectiveACL,
  getGroupPath,
  getGroupPathLabel,
  getWorkspaceRoles,
  validateAndNormalizeWorkspace,
} from '../../engine/coreEngine';
import {
  ActorContext,
  CollectionACL,
  CoreGridWorkspace,
  OrgGroup,
  OrgGroupLevel,
  OrgMember,
  OrgPosition,
  RoleDefinition,
  RoleId,
  ScopedACLRule,
} from '../../types/coregrid';
import { LightCodeEditor } from '../common/LightCodeEditor';

interface AclGitOpsTabProps {
  workspace: CoreGridWorkspace;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
}

type AclSectionTab = 'roles_matrix' | 'org_structure' | 'scoped_policies' | 'gitops_yaml';

const GROUP_LEVELS: Array<{ value: OrgGroupLevel; label: string }> = [
  { value: 'entity', label: 'Entity / PT' },
  { value: 'division', label: 'Division' },
  { value: 'department', label: 'Department' },
  { value: 'team', label: 'Team' },
  { value: 'unit', label: 'Unit' },
];

export const AclGitOpsTab: React.FC<AclGitOpsTabProps> = ({
  workspace,
  onUpdateWorkspace,
}) => {
  const roles = useMemo(() => getWorkspaceRoles(workspace), [workspace]);
  const orgGroups = workspace.orgGroups ?? [];
  const positions = workspace.positions ?? [];
  const orgMembers = workspace.orgMembers ?? [];
  const aclPolicies = workspace.aclPolicies ?? [];

  const [subTab, setSubTab] = useState<AclSectionTab>('roles_matrix');
  const [selectedRole, setSelectedRole] = useState<RoleId>(roles[0]?.id ?? 'Staff');

  // New Role form
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleRank, setNewRoleRank] = useState(55);
  const [newRoleDesc, setNewRoleDesc] = useState('');

  // New Org Group form
  const [newGroupCode, setNewGroupCode] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupLevel, setNewGroupLevel] = useState<OrgGroupLevel>('department');
  const [newGroupParentId, setNewGroupParentId] = useState<string>('');
  const [newGroupDesc, setNewGroupDesc] = useState('');

  // New Position form
  const [newPosCode, setNewPosCode] = useState('');
  const [newPosTitle, setNewPosTitle] = useState('');
  const [newPosRank, setNewPosRank] = useState(50);
  const [newPosGroupId, setNewPosGroupId] = useState('');
  const [newPosRoleId, setNewPosRoleId] = useState('');

  // New Org Member form
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRoleId, setNewMemberRoleId] = useState(roles[1]?.id ?? roles[0]?.id ?? 'Staff');
  const [newMemberGroupId, setNewMemberGroupId] = useState('');
  const [newMemberPosId, setNewMemberPosId] = useState('');

  // Effective ACL Simulator
  const [simActorMode, setSimActorMode] = useState<'member' | 'custom'>(
    orgMembers.length > 0 ? 'member' : 'custom'
  );
  const [simMemberId, setSimMemberId] = useState<string>(orgMembers[0]?.id ?? '');
  const [simCustomRoleId, setSimCustomRoleId] = useState<string>(roles[0]?.id ?? 'Staff');
  const [simCustomGroupId, setSimCustomGroupId] = useState<string>(orgGroups[0]?.id ?? '');
  const [simCustomPosId, setSimCustomPosId] = useState<string>(positions[0]?.id ?? '');
  const [simCollectionId, setSimCollectionId] = useState<string>(
    workspace.collections[0]?.id ?? ''
  );

  // GitOps YAML / JSON state
  const [schemaFormat, setSchemaFormat] = useState<'yaml' | 'json'>('yaml');
  const [schemaText, setSchemaText] = useState<string>('');
  const [isDirty, setIsDirty] = useState(false);
  const [schemaMessage, setSchemaMessage] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!roles.some((r) => r.id === selectedRole)) {
      setSelectedRole(roles[0]?.id ?? 'Admin');
    }
    if (!roles.some((r) => r.id === newMemberRoleId)) {
      setNewMemberRoleId(roles[0]?.id ?? 'Staff');
    }
    if (!roles.some((r) => r.id === simCustomRoleId)) {
      setSimCustomRoleId(roles[0]?.id ?? 'Staff');
    }
  }, [roles, selectedRole, newMemberRoleId, simCustomRoleId]);

  useEffect(() => {
    if (!workspace.collections.some((c) => c.id === simCollectionId)) {
      setSimCollectionId(workspace.collections[0]?.id ?? '');
    }
  }, [workspace.collections, simCollectionId]);

  useEffect(() => {
    if (orgMembers.length > 0 && !orgMembers.some((m) => m.id === simMemberId)) {
      setSimMemberId(orgMembers[0].id);
    }
  }, [orgMembers, simMemberId]);

  const serializeWorkspace = (ws: CoreGridWorkspace, fmt: 'yaml' | 'json') => {
    try {
      return fmt === 'yaml'
        ? yamlDump(ws, { indent: 2, lineWidth: 100 })
        : JSON.stringify(ws, null, 2);
    } catch {
      return JSON.stringify(ws, null, 2);
    }
  };

  useEffect(() => {
    setSchemaText(serializeWorkspace(workspace, schemaFormat));
    setIsDirty(false);
  }, [workspace, schemaFormat]);

  // ============================================================================
  // Role CRUD & Base Collection ACL
  // ============================================================================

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
      orgMembers: orgMembers.map((m) =>
        m.roleId === roleId ? { ...m, roleId: fallbackRoleId } : m
      ),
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
  // Cascading Org Groups, Positions & Members CRUD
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

  const handleAddOrgGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newGroupName.trim();
    if (!name) return;
    const code =
      newGroupCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_') ||
      name.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const group: OrgGroup = {
      id: `grp_${Date.now()}_${Math.floor(Math.random() * 100)}`,
      code,
      name,
      level: newGroupLevel,
      parentGroupId: newGroupParentId || null,
      description: newGroupDesc.trim() || undefined,
    };
    onUpdateWorkspace({
      ...workspace,
      orgGroups: [...orgGroups, group],
    });
    setNewGroupCode('');
    setNewGroupName('');
    setNewGroupDesc('');
  };

  const handleUpdateOrgGroup = (groupId: string, patch: Partial<OrgGroup>) => {
    if (patch.parentGroupId) {
      const descendants = new Set(getDescendantGroupIds(workspace, groupId));
      if (descendants.has(patch.parentGroupId)) {
        return; // Prevent cycle
      }
    }
    onUpdateWorkspace({
      ...workspace,
      orgGroups: orgGroups.map((g) => (g.id === groupId ? { ...g, ...patch } : g)),
    });
  };

  const handleDeleteOrgGroup = (groupId: string) => {
    const deleted = orgGroups.find((g) => g.id === groupId);
    const parentFallback = deleted?.parentGroupId ?? null;
    onUpdateWorkspace({
      ...workspace,
      orgGroups: orgGroups
        .filter((g) => g.id !== groupId)
        .map((g) =>
          g.parentGroupId === groupId ? { ...g, parentGroupId: parentFallback } : g
        ),
      positions: positions.map((p) =>
        p.groupId === groupId ? { ...p, groupId: parentFallback ?? undefined } : p
      ),
      orgMembers: orgMembers.map((m) => ({
        ...m,
        groupId: m.groupId === groupId ? parentFallback ?? '' : m.groupId,
        extraGroupIds: (m.extraGroupIds ?? []).filter((id) => id !== groupId),
      })),
      aclPolicies: aclPolicies.map((p) => ({
        ...p,
        groupIds: p.groupIds.filter((id) => id !== groupId),
      })),
    });
  };

  const handleAddPosition = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newPosTitle.trim();
    if (!title) return;
    const code =
      newPosCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_') ||
      title.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const pos: OrgPosition = {
      id: `pos_${Date.now()}_${Math.floor(Math.random() * 100)}`,
      code,
      title,
      levelRank: Math.min(100, Math.max(1, Number(newPosRank) || 50)),
      groupId: newPosGroupId || undefined,
      defaultRoleId: newPosRoleId || undefined,
    };
    onUpdateWorkspace({
      ...workspace,
      positions: [...positions, pos],
    });
    setNewPosCode('');
    setNewPosTitle('');
  };

  const handleUpdatePosition = (posId: string, patch: Partial<OrgPosition>) => {
    onUpdateWorkspace({
      ...workspace,
      positions: positions.map((p) => (p.id === posId ? { ...p, ...patch } : p)),
    });
  };

  const handleDeletePosition = (posId: string) => {
    onUpdateWorkspace({
      ...workspace,
      positions: positions.filter((p) => p.id !== posId),
      orgMembers: orgMembers.map((m) =>
        m.positionId === posId ? { ...m, positionId: '' } : m
      ),
      aclPolicies: aclPolicies.map((p) => ({
        ...p,
        positionIds: p.positionIds.filter((id) => id !== posId),
      })),
    });
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const employeeName = newMemberName.trim();
    if (!employeeName) return;
    const member: OrgMember = {
      id: `mem_${Date.now()}_${Math.floor(Math.random() * 100)}`,
      employeeName,
      email: newMemberEmail.trim() || undefined,
      roleId: newMemberRoleId || roles[0]?.id || 'Staff',
      groupId: newMemberGroupId || orgGroups[0]?.id || '',
      positionId: newMemberPosId || positions[0]?.id || '',
    };
    onUpdateWorkspace({
      ...workspace,
      orgMembers: [...orgMembers, member],
    });
    setNewMemberName('');
    setNewMemberEmail('');
  };

  const handleUpdateMember = (memberId: string, patch: Partial<OrgMember>) => {
    onUpdateWorkspace({
      ...workspace,
      orgMembers: orgMembers.map((m) => (m.id === memberId ? { ...m, ...patch } : m)),
    });
  };

  const handleDeleteMember = (memberId: string) => {
    onUpdateWorkspace({
      ...workspace,
      orgMembers: orgMembers.filter((m) => m.id !== memberId),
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

  // Simulated Actor & Effective ACL Evaluation
  const simulatedActor: ActorContext = useMemo(() => {
    if (simActorMode === 'member') {
      const m = orgMembers.find((x) => x.id === simMemberId);
      if (m) {
        return {
          roleId: m.roleId,
          memberId: m.id,
          employeeName: m.employeeName,
          groupId: m.groupId,
          positionId: m.positionId,
        };
      }
    }
    return {
      roleId: simCustomRoleId,
      groupId: simCustomGroupId || undefined,
      positionId: simCustomPosId || undefined,
    };
  }, [simActorMode, simMemberId, orgMembers, simCustomRoleId, simCustomGroupId, simCustomPosId]);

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

  // ============================================================================
  // GitOps YAML / JSON Handlers
  // ============================================================================

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(schemaText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownload = () => {
    const ext = schemaFormat === 'yaml' ? 'yaml' : 'json';
    const blob = new Blob([schemaText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workspace.id}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const isJsonFile = file.name.toLowerCase().endsWith('.json');
      setSchemaFormat(isJsonFile ? 'json' : 'yaml');
      setSchemaText(content);
      setIsDirty(true);
      setSchemaMessage({
        kind: 'ok',
        text: `Loaded "${file.name}". Review lint status and click "Apply / Import Schema" to commit.`,
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplySchema = () => {
    try {
      const rawParsed =
        schemaFormat === 'yaml' ? yamlLoad(schemaText) : JSON.parse(schemaText);
      const validation = validateAndNormalizeWorkspace(rawParsed, workspace.id);
      if (!validation.valid) {
        setSchemaMessage({ kind: 'err', text: validation.error });
        return;
      }

      onUpdateWorkspace(validation.workspace);
      setIsDirty(false);
      setSchemaMessage({
        kind: 'ok',
        text: `Applied ${schemaFormat.toUpperCase()} workspace schema cleanly.`,
      });
    } catch (err) {
      setSchemaMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to parse workspace schema.',
      });
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Sub-Navigation Pills */}
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  id: 'roles_matrix',
                  label: `Roles & Collection ACL (${roles.length})`,
                  icon: Shield,
                },
                {
                  id: 'org_structure',
                  label: `Org Groups, Jabatan & Members (${orgGroups.length}/${positions.length})`,
                  icon: FolderTree,
                },
                {
                  id: 'scoped_policies',
                  label: `Combined Role+Group ACL (${aclPolicies.length})`,
                  icon: Layers,
                },
                {
                  id: 'gitops_yaml',
                  label: 'GitOps YAML / JSON',
                  icon: FileCode2,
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
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    active
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-[11px] text-slate-500">
            <span>
              Approval Nodes Audited:{' '}
              <strong className="text-slate-800">{approvalNodesAudit.length}</strong>
            </span>
            {approvalNodesAudit.some((a) => !a.alignment.aligned) ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-medium">
                <ShieldAlert className="w-3 h-3" />
                {approvalNodesAudit.filter((a) => !a.alignment.aligned).length} ACL Warning
              </span>
            ) : approvalNodesAudit.length > 0 ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                <ShieldCheck className="w-3 h-3" />
                All Approvals Aligned
              </span>
            ) : null}
          </div>
        </div>

        {/* SECTION 1: Role Management & Base Collection ACL Matrix */}
        {subTab === 'roles_matrix' && (
          <div className="space-y-5">
            {/* Role Registry CRUD */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-blue-600" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Dynamic Role Management
                    </h2>
                    <p className="text-xs text-slate-500">
                      Create custom tenant roles (e.g. Finance Approver, Plant Supervisor, Auditor)
                      and bind them to Collections, Combined ACLs, and Approval Nodes.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {roles.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setSelectedRole(r.id)}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors space-y-2 ${
                        selectedRole === r.id
                          ? 'border-blue-400 bg-blue-50/40'
                          : 'border-slate-200 bg-slate-50/40 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-xs font-semibold text-slate-900 truncate">
                            {r.id}
                          </span>
                          {r.isSystem && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                              SYSTEM
                            </span>
                          )}
                        </div>
                        <div
                          className="flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <label className="text-[10px] text-slate-500">Rank</label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            disabled={r.isSystem}
                            value={r.rank}
                            onChange={(e) =>
                              handleUpdateRole(r.id, { rank: Number(e.target.value) || 10 })
                            }
                            className="w-12 px-1.5 py-0.5 text-[11px] font-mono border border-slate-300 rounded bg-white disabled:bg-slate-100"
                          />
                          {!r.isSystem && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRole(r.id)}
                              title="Delete role"
                              className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div
                        className="grid grid-cols-2 gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          value={r.name}
                          onChange={(e) => handleUpdateRole(r.id, { name: e.target.value })}
                          placeholder="Display name"
                          className="px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                        />
                        <input
                          type="text"
                          value={r.description ?? ''}
                          onChange={(e) =>
                            handleUpdateRole(r.id, { description: e.target.value })
                          }
                          placeholder="Description..."
                          className="px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add New Role Form */}
                <form
                  onSubmit={handleAddRole}
                  className="pt-3 border-t border-slate-200 flex flex-wrap items-end gap-2.5"
                >
                  <div className="w-48">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      New Role Name / Key
                    </label>
                    <input
                      type="text"
                      required
                      value={newRoleName}
                      onChange={(e) => setNewRoleName(e.target.value)}
                      placeholder="e.g. Plant_Auditor"
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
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
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Description
                    </label>
                    <input
                      type="text"
                      value={newRoleDesc}
                      onChange={(e) => setNewRoleDesc(e.target.value)}
                      placeholder="Scope and duties..."
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Role
                  </button>
                </form>
              </div>
            </div>

            {/* Base Collection ACL Matrix */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-blue-600" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Base Role Row &amp; Field ACL Matrix
                    </h2>
                    <p className="text-xs text-slate-500">
                      Supports <span className="font-mono">all</span>, predicates like{' '}
                      <span className="font-mono">department == Engineering &amp;&amp; amount &gt; 1000</span>, or actor tokens{' '}
                      <span className="font-mono">{'{{actor.departmentName}}'}</span>.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
                  {roles.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedRole(r.id)}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                        selectedRole === r.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {r.name}
                    </button>
                  ))}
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
                        <th className="py-2.5 px-4 min-w-[240px]">Row-Level Predicate (Linted)</th>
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
          </div>
        )}

        {/* SECTION 2: Cascading Org Groups, Positions (Jabatan) & Employee Directory */}
        {subTab === 'org_structure' && (
          <div className="space-y-6">
            {/* Cascading Groups Table */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Organization Groups Table (Cascading Hierarchy: Entity › Division › Department › Team)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Groups can nest inside parent groups so ACL rules and Human Approval gates
                      can target any branch and cascade down to child units.
                    </p>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Hierarchy Path</th>
                      <th className="py-2.5 px-3">Code</th>
                      <th className="py-2.5 px-3">Group Name</th>
                      <th className="py-2.5 px-3">Level</th>
                      <th className="py-2.5 px-3">Parent Group</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {sortedOrgGroups.list.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-400">
                          No org groups defined yet. Add an Entity or Department below.
                        </td>
                      </tr>
                    ) : (
                      sortedOrgGroups.list.map((g) => {
                        const depth = sortedOrgGroups.depthMap.get(g.id) ?? 0;
                        const descendants = new Set(getDescendantGroupIds(workspace, g.id));
                        return (
                          <tr key={g.id} className="hover:bg-slate-50/60">
                            <td className="py-2.5 px-4">
                              <div
                                className="font-medium text-slate-800 flex items-center gap-1.5"
                                style={{ paddingLeft: `${depth * 14}px` }}
                              >
                                {depth > 0 && <span className="text-slate-400 font-mono">└─</span>}
                                <span>{g.name}</span>
                              </div>
                              <div className="text-[10px] font-mono text-slate-400 truncate max-w-[300px]">
                                {sortedOrgGroups.pathLabelMap.get(g.id)}
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                value={g.code}
                                onChange={(e) =>
                                  handleUpdateOrgGroup(g.id, {
                                    code: e.target.value.toUpperCase(),
                                  })
                                }
                                className="w-24 px-2 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                value={g.name}
                                onChange={(e) =>
                                  handleUpdateOrgGroup(g.id, { name: e.target.value })
                                }
                                className="w-44 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <select
                                value={g.level}
                                onChange={(e) =>
                                  handleUpdateOrgGroup(g.id, {
                                    level: e.target.value as OrgGroupLevel,
                                  })
                                }
                                className="px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                              >
                                {GROUP_LEVELS.map((lv) => (
                                  <option key={lv.value} value={lv.value}>
                                    {lv.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2.5 px-3">
                              <select
                                value={g.parentGroupId ?? ''}
                                onChange={(e) =>
                                  handleUpdateOrgGroup(g.id, {
                                    parentGroupId: e.target.value || null,
                                  })
                                }
                                className="w-48 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                              >
                                <option value="">(Root Entity)</option>
                                {sortedOrgGroups.list
                                  .filter((cand) => !descendants.has(cand.id))
                                  .map((cand) => (
                                    <option key={cand.id} value={cand.id}>
                                      {sortedOrgGroups.pathLabelMap.get(cand.id)}
                                    </option>
                                  ))}
                              </select>
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteOrgGroup(g.id)}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                title="Delete group"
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
                onSubmit={handleAddOrgGroup}
                className="p-4 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-end gap-2.5"
              >
                <div className="w-28">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Code</label>
                  <input
                    type="text"
                    value={newGroupCode}
                    onChange={(e) => setNewGroupCode(e.target.value)}
                    placeholder="OPS_SUB"
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="w-48">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Group Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="e.g. Logistics Squad"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="w-36">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Level</label>
                  <select
                    value={newGroupLevel}
                    onChange={(e) => setNewGroupLevel(e.target.value as OrgGroupLevel)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    {GROUP_LEVELS.map((lv) => (
                      <option key={lv.value} value={lv.value}>
                        {lv.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-56">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Parent Group
                  </label>
                  <select
                    value={newGroupParentId}
                    onChange={(e) => setNewGroupParentId(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="">(Root / Top Entity)</option>
                    {sortedOrgGroups.list.map((g) => (
                      <option key={g.id} value={g.id}>
                        {sortedOrgGroups.pathLabelMap.get(g.id)} ({g.level})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[160px]">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={newGroupDesc}
                    onChange={(e) => setNewGroupDesc(e.target.value)}
                    placeholder="Optional notes..."
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Group
                </button>
              </form>
            </div>

            {/* Positions / Jabatan Table */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-amber-600" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Positions / Jabatan Registry ({positions.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Bind job titles (e.g. VP Engineering, Finance Controller, Procurement Lead) to org groups and default roles.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Code</th>
                      <th className="py-2.5 px-3">Position Title (Jabatan)</th>
                      <th className="py-2.5 px-3">Level Rank</th>
                      <th className="py-2.5 px-3">Home Org Group</th>
                      <th className="py-2.5 px-3">Default Role</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {positions.map((pos) => (
                      <tr key={pos.id} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-4">
                          <input
                            type="text"
                            value={pos.code}
                            onChange={(e) =>
                              handleUpdatePosition(pos.id, {
                                code: e.target.value.toUpperCase(),
                              })
                            }
                            className="w-24 px-2 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            value={pos.title}
                            onChange={(e) =>
                              handleUpdatePosition(pos.id, { title: e.target.value })
                            }
                            className="w-48 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={pos.levelRank}
                            onChange={(e) =>
                              handleUpdatePosition(pos.id, {
                                levelRank: Number(e.target.value) || 50,
                              })
                            }
                            className="w-16 px-2 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            value={pos.groupId ?? ''}
                            onChange={(e) =>
                              handleUpdatePosition(pos.id, {
                                groupId: e.target.value || undefined,
                              })
                            }
                            className="w-48 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                          >
                            <option value="">Global / Unbound</option>
                            {sortedOrgGroups.list.map((g) => (
                              <option key={g.id} value={g.id}>
                                {sortedOrgGroups.pathLabelMap.get(g.id)}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            value={pos.defaultRoleId ?? ''}
                            onChange={(e) =>
                              handleUpdatePosition(pos.id, {
                                defaultRoleId: e.target.value || undefined,
                              })
                            }
                            className="w-36 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                          >
                            <option value="">None</option>
                            {roles.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeletePosition(pos.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form
                onSubmit={handleAddPosition}
                className="p-4 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-end gap-2.5"
              >
                <div className="w-28">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Code</label>
                  <input
                    type="text"
                    value={newPosCode}
                    onChange={(e) => setNewPosCode(e.target.value)}
                    placeholder="DIR_OPS"
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="w-48">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Position Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newPosTitle}
                    onChange={(e) => setNewPosTitle(e.target.value)}
                    placeholder="e.g. Ops Supervisor"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="w-24">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Level Rank
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={newPosRank}
                    onChange={(e) => setNewPosRank(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="w-48">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Org Group
                  </label>
                  <select
                    value={newPosGroupId}
                    onChange={(e) => setNewPosGroupId(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="">Global / Any</option>
                    {sortedOrgGroups.list.map((g) => (
                      <option key={g.id} value={g.id}>
                        {sortedOrgGroups.pathLabelMap.get(g.id)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-40">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Default Role
                  </label>
                  <select
                    value={newPosRoleId}
                    onChange={(e) => setNewPosRoleId(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="">None</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-amber-600 rounded-md hover:bg-amber-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Position
                </button>
              </form>
            </div>

            {/* Employee / Org Members Directory */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Org Members &amp; Actor Assignments ({orgMembers.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Assign employees to Role + Org Group + Jabatan so you can simulate them directly in App Runtime &amp; Approval Gates.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Employee</th>
                      <th className="py-2.5 px-3">Email</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3">Primary Org Group</th>
                      <th className="py-2.5 px-3">Position / Jabatan</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {orgMembers.map((mem) => (
                      <tr key={mem.id} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {mem.employeeName}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-500">
                          {mem.email || '—'}
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            value={mem.roleId}
                            onChange={(e) =>
                              handleUpdateMember(mem.id, { roleId: e.target.value })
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
                        <td className="py-2.5 px-3">
                          <select
                            value={mem.groupId}
                            onChange={(e) =>
                              handleUpdateMember(mem.id, { groupId: e.target.value })
                            }
                            className="w-52 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                          >
                            <option value="">None</option>
                            {sortedOrgGroups.list.map((g) => (
                              <option key={g.id} value={g.id}>
                                {sortedOrgGroups.pathLabelMap.get(g.id)}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            value={mem.positionId}
                            onChange={(e) =>
                              handleUpdateMember(mem.id, { positionId: e.target.value })
                            }
                            className="w-44 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                          >
                            <option value="">None</option>
                            {positions.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title} (L{p.levelRank})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteMember(mem.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form
                onSubmit={handleAddMember}
                className="p-4 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-end gap-2.5"
              >
                <div className="w-44">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Employee Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="e.g. Budi Santoso"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="w-44">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    placeholder="budi@acme.io"
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="w-36">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Role</label>
                  <select
                    value={newMemberRoleId}
                    onChange={(e) => setNewMemberRoleId(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-52">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Org Group
                  </label>
                  <select
                    value={newMemberGroupId}
                    onChange={(e) => setNewMemberGroupId(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="">Select Group...</option>
                    {sortedOrgGroups.list.map((g) => (
                      <option key={g.id} value={g.id}>
                        {sortedOrgGroups.pathLabelMap.get(g.id)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-44">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Position / Jabatan
                  </label>
                  <select
                    value={newMemberPosId}
                    onChange={(e) => setNewMemberPosId(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="">Select Position...</option>
                    {positions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Member
                </button>
              </form>
            </div>
          </div>
        )}

        {/* SECTION 3: Combined Role + Cascading Group + Position ACL Policies + Simulator */}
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
                        Combined Role + Org Group + Jabatan ACL Policies
                      </h2>
                      <p className="text-xs text-slate-500">
                        Combine Role, Cascading Group hierarchy, and Position to enforce dynamic
                        row predicates (<code className="font-mono">{'{{actor.departmentName}}'}</code>) and field masks.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddPolicy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Scoped Policy
                  </button>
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
                                  className="w-14 px-1.5 py-1 text-xs font-mono border border-slate-300 rounded"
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
                                Match Jabatan ({pol.positionIds.length === 0 ? 'Any' : pol.positionIds.length})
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
                      Simulated Employee
                    </label>
                    <select
                      value={simMemberId}
                      onChange={(e) => setSimMemberId(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    >
                      {orgMembers.length === 0 && <option value="">No org members</option>}
                      {orgMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.employeeName} ({m.roleId}) · {getGroupPathLabel(workspace, m.groupId)}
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
                        Jabatan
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
                    <div className="flex flex-wrap gap-1.5">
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
                          className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border ${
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
                            ? ` · Jabatan: ${item.assigneePositionTitle}`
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

        {/* SECTION 4: Light-Theme GitOps YAML / JSON Editor */}
        {subTab === 'gitops_yaml' && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  GitOps Workspace Schema (Light Syntax-Highlighted &amp; Linted Editor)
                </h3>
                <p className="text-xs text-slate-500">
                  The complete application—collections, pages, roles, org groups, positions, Vault
                  integrations, rules, flows, and ACLs—is validated live below.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                  {(['yaml', 'json'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setSchemaFormat(fmt)}
                      className={`px-2.5 py-1 text-xs font-mono font-medium rounded uppercase ${
                        schemaFormat === fmt
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".yaml,.yml,.json"
                  onChange={handleFileImport}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  Load File
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </button>

                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .{schemaFormat}
                </button>

                {isDirty && (
                  <button
                    type="button"
                    onClick={() => {
                      setSchemaText(serializeWorkspace(workspace, schemaFormat));
                      setIsDirty(false);
                      setSchemaMessage(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Discard
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleApplySchema}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Apply / Import Schema
                </button>
              </div>
            </div>

            {schemaMessage && (
              <div
                className={`px-5 py-2.5 text-xs border-b ${
                  schemaMessage.kind === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {schemaMessage.text}
              </div>
            )}

            <div className="p-4 bg-white">
              <LightCodeEditor
                value={schemaText}
                onChange={(next) => {
                  setSchemaText(next);
                  setIsDirty(true);
                }}
                language={schemaFormat}
                label={`Declarative Workspace Blueprint (${schemaFormat.toUpperCase()})`}
                heightClass="h-[440px]"
                lintContext={{
                  validateWorkspaceFn: (parsed) =>
                    validateAndNormalizeWorkspace(parsed, workspace.id),
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
