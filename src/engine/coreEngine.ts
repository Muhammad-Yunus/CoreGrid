import {
  ActorContext,
  AggregateFilterOperator,
  CollectionACL,
  CollectionField,
  CoreGridRecord,
  CoreGridWorkspace,
  DebugMessageEntry,
  DecisionCondition,
  DecisionRuleRow,
  DecisionTableSchema,
  FlowBranchLabel,
  FlowControlAction,
  FlowNode,
  FlowRunLog,
  FlowSchema,
  FlowTriggerEvent,
  IntegrationConfig,
  IntegrationKind,
  NodeRedMessage,
  OrgGroup,
  OrgMember,
  OrgPosition,
  PendingApprovalTask,
  RoleAssignmentRule,
  RoleDefinition,
  RoleId,
  RuleAction,
  RuleAggregateSource,
  ScopedACLRule,
  StepExecutionLog,
  WaitingNodeTask,
} from '../types/coregrid';
import {
  deriveConditionExpression,
  evalConditionExpression,
  evalDateTimeExpression,
  evaluateSwitchCases,
  FlowControlCommand,
  getMsgPathValue,
  interpolateNodeRedTemplate,
  makeDebugEntry,
  matchMqttTopic,
  resolveHttpResponseOutput,
  runNodeRedFunctionScript,
  setMsgPathValue,
  validateHttpRequestInput,
  verifyHttpRequestAuth,
} from './flowRuntime';

export interface ConditionEvalTrace {
  conditionId: string;
  field: string;
  operator: string;
  compareToType: 'static' | 'variable';
  expected: string;
  resolvedExpected: unknown;
  actual: unknown;
  passed: boolean;
}

export interface AggregateEvalTrace {
  id: string;
  alias: string;
  kind: RuleAggregateSource['kind'];
  sourceCollectionId: string;
  matchedCount: number;
  value: unknown;
  previewText: string;
}

export interface RuleRowTrace {
  ruleId: string;
  ruleName: string;
  enabled: boolean;
  matched: boolean;
  suppressedByFirstMatch?: boolean;
  conditions: ConditionEvalTrace[];
  outputs: Record<string, string>;
  actions: RuleAction[];
}

export interface RuleMutateRequest {
  sourceRuleName: string;
  targetCollectionId: string;
  operation: 'create' | 'update';
  matchField?: string;
  matchValue?: string;
  targetField: string;
  value: unknown;
}

export interface RuleFlowRequest {
  sourceTableId: string;
  sourceTableName: string;
  sourceRuleId: string;
  sourceRuleName: string;
  flowId: string;
  extraPayload: Record<string, unknown>;
}

export interface RuleControlFlowRequest {
  sourceTableId: string;
  sourceTableName: string;
  sourceRuleId: string;
  sourceRuleName: string;
  action: FlowControlAction;
  targetMode: 'bound_record' | 'process_id' | 'node_transaction_id';
  targetId: string;
  flowId?: string;
  note?: string;
}

export interface DecisionEvalResult {
  matchedRuleId: string | null;
  matchedRuleIds: string[];
  matchedRuleName: string | null;
  outputs: Record<string, string>;
  aggregates: Record<string, unknown>;
  aggTraces: AggregateEvalTrace[];
  rowTraces: RuleRowTrace[];
  mutateRequests: RuleMutateRequest[];
  flowRequests: RuleFlowRequest[];
  controlFlowRequests: RuleControlFlowRequest[];
  rejectedMessage: string | null;
}

export const DEFAULT_ROLES: RoleDefinition[] = [
  { id: 'Admin', name: 'Admin', description: 'Full platform & tenant control', rank: 100, isSystem: true },
  { id: 'Manager', name: 'Manager', description: 'Departmental approval & edit access', rank: 70 },
  { id: 'Staff', name: 'Staff', description: 'Standard operational contributor', rank: 30 },
];

export function getWorkspaceRoles(workspace: CoreGridWorkspace): RoleDefinition[] {
  if (Array.isArray(workspace.roles) && workspace.roles.length > 0) {
    return workspace.roles;
  }
  const aclKeys = Object.keys(workspace.acl ?? {});
  if (aclKeys.length === 0) return DEFAULT_ROLES;
  const merged = [...DEFAULT_ROLES];
  aclKeys.forEach((k) => {
    if (!merged.some((r) => r.id === k)) {
      merged.push({ id: k, name: k, rank: 50 });
    }
  });
  return merged;
}

export function getGroupPath(
  workspace: Pick<CoreGridWorkspace, 'orgGroups'>,
  groupId?: string
): OrgGroup[] {
  if (!groupId) return [];
  const groups = workspace.orgGroups ?? [];
  const byId = new Map(groups.map((g) => [g.id, g]));
  const chain: OrgGroup[] = [];
  const visited = new Set<string>();
  let curr = byId.get(groupId);
  while (curr && !visited.has(curr.id)) {
    visited.add(curr.id);
    chain.unshift(curr);
    curr = curr.parentGroupId ? byId.get(curr.parentGroupId) : undefined;
  }
  return chain;
}

export function getGroupPathLabel(
  workspace: Pick<CoreGridWorkspace, 'orgGroups'>,
  groupId?: string
): string {
  const path = getGroupPath(workspace, groupId);
  return path.map((g) => g.name).join(' › ');
}

export function getDescendantGroupIds(
  workspace: Pick<CoreGridWorkspace, 'orgGroups'>,
  rootGroupId: string
): string[] {
  const groups = workspace.orgGroups ?? [];
  if (!groups.some((g) => g.id === rootGroupId)) return [rootGroupId];
  const childrenMap = new Map<string, string[]>();
  groups.forEach((g) => {
    if (g.parentGroupId) {
      const list = childrenMap.get(g.parentGroupId) ?? [];
      list.push(g.id);
      childrenMap.set(g.parentGroupId, list);
    }
  });
  const result: string[] = [];
  const visited = new Set<string>();
  const queue = [rootGroupId];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    result.push(id);
    const kids = childrenMap.get(id) ?? [];
    kids.forEach((k) => {
      if (!visited.has(k)) queue.push(k);
    });
  }
  return result;
}

export function getAncestorGroupIds(
  workspace: Pick<CoreGridWorkspace, 'orgGroups'>,
  leafGroupId: string
): string[] {
  return getGroupPath(workspace, leafGroupId).map((g) => g.id);
}

export interface ResolvedEmployeeRole {
  roleId: RoleId;
  source: 'user' | 'position' | 'group' | 'default';
  matchedRule?: RoleAssignmentRule;
}

export function resolveEmployeeWorkspaceRole(
  workspace: CoreGridWorkspace,
  user: { id: string; email?: string },
  employee: { groupId?: string; positionId?: string } | undefined,
  orgGroups: OrgGroup[]
): ResolvedEmployeeRole {
  const roles = getWorkspaceRoles(workspace);
  const validRoleIds = new Set(roles.map((r) => r.id));
  const defaultRoleId =
    roles.find((r) => r.id === 'Staff')?.id ??
    roles[roles.length - 1]?.id ??
    roles[0]?.id ??
    'Staff';

  const rules = workspace.roleMappings ?? [];

  // 1. Direct App User -> Role mapping
  const userRule = rules.find(
    (r) => r.targetType === 'user' && r.targetId === user.id && validRoleIds.has(r.roleId)
  );
  if (userRule) {
    return { roleId: userRule.roleId, source: 'user', matchedRule: userRule };
  }

  // 2. Position (Jabatan) -> Role mapping
  if (employee?.positionId) {
    const posRule = rules.find(
      (r) =>
        r.targetType === 'position' &&
        r.targetId === employee.positionId &&
        validRoleIds.has(r.roleId)
    );
    if (posRule) {
      return { roleId: posRule.roleId, source: 'position', matchedRule: posRule };
    }
  }

  // 3. Org Group (Entity/Division/Department/Team/Unit) -> Role mapping (nearest group wins)
  if (employee?.groupId) {
    const path = getGroupPath({ orgGroups }, employee.groupId);
    for (let i = path.length - 1; i >= 0; i--) {
      const grp = path[i];
      const isExact = i === path.length - 1;
      const grpRule = rules.find(
        (r) =>
          r.targetType === 'group' &&
          r.targetId === grp.id &&
          validRoleIds.has(r.roleId) &&
          (isExact || r.cascadeChildGroups !== false)
      );
      if (grpRule) {
        return { roleId: grpRule.roleId, source: 'group', matchedRule: grpRule };
      }
    }
  }

  // 4. Legacy workspace.orgMembers fallback (for pre-migration workspaces)
  const legacyMember = (workspace.orgMembers ?? []).find(
    (m) =>
      m.id === user.id ||
      (Boolean(m.email) && Boolean(user.email) && m.email!.toLowerCase() === user.email!.toLowerCase())
  );
  if (legacyMember && validRoleIds.has(legacyMember.roleId)) {
    return { roleId: legacyMember.roleId, source: 'user' };
  }

  return { roleId: defaultRoleId, source: 'default' };
}

export function doesActorMatchGroup(
  workspace: CoreGridWorkspace,
  actorGroupIds: string[],
  targetGroupId: string,
  cascadeChildGroups: boolean
): boolean {
  if (!targetGroupId) return true;
  if (actorGroupIds.length === 0) return false;
  if (!cascadeChildGroups) {
    return actorGroupIds.includes(targetGroupId);
  }
  const allowed = new Set(getDescendantGroupIds(workspace, targetGroupId));
  return actorGroupIds.some((gid) => allowed.has(gid));
}

export function normalizeActorContext(
  workspace: CoreGridWorkspace,
  actorOrRole: RoleId | ActorContext
): ActorContext {
  if (typeof actorOrRole === 'string') {
    return { roleId: actorOrRole };
  }
  const member: OrgMember | undefined = actorOrRole.memberId
    ? (workspace.orgMembers ?? []).find((m) => m.id === actorOrRole.memberId)
    : undefined;
  return {
    roleId: actorOrRole.roleId || member?.roleId || 'Staff',
    memberId: actorOrRole.memberId ?? member?.id,
    employeeName: actorOrRole.employeeName ?? member?.employeeName,
    groupId: actorOrRole.groupId ?? member?.groupId,
    positionId: actorOrRole.positionId ?? member?.positionId,
  };
}

export function resolveActorContextVars(
  workspace: CoreGridWorkspace,
  actor: ActorContext
): Record<string, string> {
  const path = getGroupPath(workspace, actor.groupId);
  const leafGroup = path[path.length - 1];
  const entityGroup = path.find((g) => g.level === 'entity');
  const divGroup = path.find((g) => g.level === 'division');
  const deptGroup = path.find((g) => g.level === 'department');
  const teamGroup = path.find((g) => g.level === 'team');
  const pos: OrgPosition | undefined = actor.positionId
    ? (workspace.positions ?? []).find((p) => p.id === actor.positionId)
    : undefined;
  return {
    role: actor.roleId,
    employeeName: actor.employeeName ?? '',
    groupId: actor.groupId ?? '',
    groupName: leafGroup?.name ?? '',
    groupCode: leafGroup?.code ?? '',
    groupLevel: leafGroup?.level ?? '',
    groupPath: path.map((g) => g.name).join(' > '),
    entityName: entityGroup?.name ?? '',
    divisionName: divGroup?.name ?? '',
    departmentName: deptGroup?.name ?? leafGroup?.name ?? '',
    teamName: teamGroup?.name ?? '',
    positionId: pos?.id ?? '',
    positionTitle: pos?.title ?? '',
    positionCode: pos?.code ?? '',
  };
}

function interpolateActorTokens(
  expr: string,
  workspace?: CoreGridWorkspace,
  actor?: ActorContext
): string {
  if (!expr || !workspace || !actor || !expr.includes('{{')) return expr;
  const vars = resolveActorContextVars(workspace, actor);
  return expr.replace(/\{\{\s*actor\.([A-Za-z0-9_]+)\s*\}\}/g, (_m, key: string) => {
    return vars[key] ?? '';
  });
}

function getBaseRoleACL(
  workspace: CoreGridWorkspace,
  roleId: RoleId,
  collectionId: string
): CollectionACL {
  const roleMap = workspace.acl?.[roleId] ?? {};
  if (roleMap[collectionId]) {
    return roleMap[collectionId];
  }
  const roleDef = getWorkspaceRoles(workspace).find((r) => r.id === roleId);
  const rank = roleDef?.rank ?? (roleId === 'Admin' ? 100 : roleId === 'Manager' ? 70 : 30);
  if (roleId === 'Admin' || rank >= 95) {
    return {
      canCreate: true,
      canRead: true,
      canUpdate: true,
      canDelete: true,
      rowFilter: 'all',
      hiddenFields: [],
      readOnlyFields: [],
    };
  }
  if (rank >= 60) {
    return {
      canCreate: true,
      canRead: true,
      canUpdate: true,
      canDelete: false,
      rowFilter: 'all',
      hiddenFields: [],
      readOnlyFields: [],
    };
  }
  return {
    canCreate: true,
    canRead: true,
    canUpdate: false,
    canDelete: false,
    rowFilter: 'all',
    hiddenFields: [],
    readOnlyFields: [],
  };
}

export function getEffectiveACL(
  workspace: CoreGridWorkspace,
  actorOrRole: RoleId | ActorContext,
  collectionId: string
): CollectionACL {
  const actor = normalizeActorContext(workspace, actorOrRole);
  let effective: CollectionACL = {
    ...getBaseRoleACL(workspace, actor.roleId, collectionId),
  };

  const policies = [...(workspace.aclPolicies ?? [])]
    .filter((p) => p.enabled && (p.collectionId === '*' || p.collectionId === collectionId))
    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));

  if (policies.length === 0) {
    return effective;
  }

  const member = actor.memberId
    ? (workspace.orgMembers ?? []).find((m) => m.id === actor.memberId)
    : undefined;
  const actorGroupIds = Array.from(
    new Set(
      [actor.groupId, ...(member?.extraGroupIds ?? [])].filter((g): g is string => Boolean(g))
    )
  );

  for (const policy of policies) {
    const roleMatch =
      policy.roleIds.length === 0 || policy.roleIds.includes(actor.roleId);
    const groupMatch =
      policy.groupIds.length === 0 ||
      (actorGroupIds.length > 0 &&
        policy.groupIds.some((gid) =>
          doesActorMatchGroup(workspace, actorGroupIds, gid, policy.cascadeChildGroups)
        ));
    const positionMatch =
      policy.positionIds.length === 0 ||
      (Boolean(actor.positionId) && policy.positionIds.includes(actor.positionId!));

    if (!roleMatch || !groupMatch || !positionMatch) {
      continue;
    }

    const resolvedPolicyFilter = interpolateActorTokens(
      (policy.rowFilter || '').trim(),
      workspace,
      actor
    );

    if (policy.effect === 'allow') {
      effective = {
        canRead: typeof policy.canRead === 'boolean' ? policy.canRead : effective.canRead,
        canCreate: typeof policy.canCreate === 'boolean' ? policy.canCreate : effective.canCreate,
        canUpdate: typeof policy.canUpdate === 'boolean' ? policy.canUpdate : effective.canUpdate,
        canDelete: typeof policy.canDelete === 'boolean' ? policy.canDelete : effective.canDelete,
        rowFilter: resolvedPolicyFilter || effective.rowFilter,
        hiddenFields: Array.from(new Set([...effective.hiddenFields, ...(policy.hiddenFields ?? [])])),
        readOnlyFields: Array.from(
          new Set([...effective.readOnlyFields, ...(policy.readOnlyFields ?? [])])
        ),
      };
    } else {
      // restrict
      const currFilter = (effective.rowFilter || 'all').trim();
      let combinedFilter = currFilter;
      if (resolvedPolicyFilter && resolvedPolicyFilter.toLowerCase() !== 'all' && resolvedPolicyFilter !== '*') {
        combinedFilter =
          !currFilter || currFilter.toLowerCase() === 'all' || currFilter === '*'
            ? resolvedPolicyFilter
            : `${currFilter} && ${resolvedPolicyFilter}`;
      }
      effective = {
        canRead: effective.canRead && (policy.canRead !== undefined ? policy.canRead : true),
        canCreate: effective.canCreate && (policy.canCreate !== undefined ? policy.canCreate : true),
        canUpdate: effective.canUpdate && (policy.canUpdate !== undefined ? policy.canUpdate : true),
        canDelete: effective.canDelete && (policy.canDelete !== undefined ? policy.canDelete : true),
        rowFilter: combinedFilter,
        hiddenFields: Array.from(new Set([...effective.hiddenFields, ...(policy.hiddenFields ?? [])])),
        readOnlyFields: Array.from(
          new Set([...effective.readOnlyFields, ...(policy.readOnlyFields ?? [])])
        ),
      };
    }
  }

  return effective;
}

function parseComparableValue(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isNaN(raw) ? null : raw;
  }
  const str = String(raw ?? '').trim();
  if (!str) return null;
  const num = Number(str);
  if (!Number.isNaN(num)) return num;
  // Support ISO date / datetime strings (YYYY-MM-DD or YYYY-MM-DDTHH:mm...)
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const ms = Date.parse(str);
    if (!Number.isNaN(ms)) return ms;
  }
  return null;
}

function evaluateSingleRowClause(clause: string, record: CoreGridRecord): boolean {
  const trimmed = clause.trim();
  if (!trimmed || trimmed.toLowerCase() === 'all' || trimmed === '*') {
    return true;
  }

  const operators = ['!=', '==', '>=', '<=', '>', '<'];
  for (const op of operators) {
    const idx = trimmed.indexOf(op);
    if (idx !== -1) {
      const field = trimmed.slice(0, idx).trim();
      const rawExpected = trimmed.slice(idx + op.length).trim().replace(/^["']|["']$/g, '');
      const actual = record[field];

      if (op === '==') {
        return String(actual ?? '').toLowerCase() === rawExpected.toLowerCase();
      }
      if (op === '!=') {
        return String(actual ?? '').toLowerCase() !== rawExpected.toLowerCase();
      }
      const numActual = parseComparableValue(actual);
      const numExpected = parseComparableValue(rawExpected);
      if (numActual === null || numExpected === null) {
        return false;
      }
      if (op === '>') return numActual > numExpected;
      if (op === '<') return numActual < numExpected;
      if (op === '>=') return numActual >= numExpected;
      if (op === '<=') return numActual <= numExpected;
    }
  }

  return true;
}

export function evaluateRowPredicate(
  predicate: string,
  record: CoreGridRecord,
  workspace?: CoreGridWorkspace,
  actorOrRole?: RoleId | ActorContext
): boolean {
  const actor =
    workspace && actorOrRole ? normalizeActorContext(workspace, actorOrRole) : undefined;
  const resolved = interpolateActorTokens(predicate || 'all', workspace, actor);
  const trimmed = (resolved || 'all').trim();
  if (!trimmed || trimmed.toLowerCase() === 'all' || trimmed === '*') {
    return true;
  }
  const clauses = trimmed.split(/&&|\s+AND\s+/i).map((c) => c.trim()).filter(Boolean);
  return clauses.every((clause) => evaluateSingleRowClause(clause, record));
}

export function filterRecordsByACL(
  workspace: CoreGridWorkspace,
  actorOrRole: RoleId | ActorContext,
  collectionId: string
): CoreGridRecord[] {
  const acl = getEffectiveACL(workspace, actorOrRole, collectionId);
  if (!acl.canRead) return [];
  const rows = workspace.records[collectionId] ?? [];
  return rows.filter((row) => evaluateRowPredicate(acl.rowFilter, row, workspace, actorOrRole));
}

export function checkApprovalMatrixAclAlignment(
  workspace: CoreGridWorkspace,
  config: {
    assigneeRole?: string;
    assigneeGroupId?: string;
    assigneePositionId?: string;
    watchField?: string;
  },
  collectionId: string
): { aligned: boolean; note: string; effectiveAcl: CollectionACL } {
  const roleId =
    !config.assigneeRole || config.assigneeRole === 'Any' ? 'Manager' : config.assigneeRole;
  const effectiveAcl = getEffectiveACL(
    workspace,
    {
      roleId,
      groupId: config.assigneeGroupId || undefined,
      positionId: config.assigneePositionId || undefined,
    },
    collectionId
  );
  const watchField = config.watchField || 'status';
  if (!effectiveAcl.canRead) {
    return {
      aligned: false,
      note: `ACL Mismatch: "${roleId}" cannot read collection "${collectionId}".`,
      effectiveAcl,
    };
  }
  if (!effectiveAcl.canUpdate) {
    return {
      aligned: false,
      note: `ACL Mismatch: "${roleId}" lacks canUpdate permission on "${collectionId}".`,
      effectiveAcl,
    };
  }
  if (effectiveAcl.hiddenFields.includes(watchField)) {
    return {
      aligned: false,
      note: `ACL Warning: watchField "${watchField}" is hidden for "${roleId}".`,
      effectiveAcl,
    };
  }
  if (effectiveAcl.readOnlyFields.includes(watchField)) {
    return {
      aligned: false,
      note: `ACL Warning: "${watchField}" is read-only in UI for "${roleId}" (button approve still works via engine).`,
      effectiveAcl,
    };
  }
  return {
    aligned: true,
    note: `ACL Aligned: ${roleId}${
      config.assigneeGroupId ? ` · ${getGroupPathLabel(workspace, config.assigneeGroupId)}` : ''
    } has read + update access (filter: ${effectiveAcl.rowFilter || 'all'}).`,
    effectiveAcl,
  };
}

export function evaluateActorCanApproveTask(
  workspace: CoreGridWorkspace,
  actorOrRole: RoleId | ActorContext,
  task: PendingApprovalTask,
  record?: CoreGridRecord
): { allowed: boolean; reason?: string; aclAligned: boolean } {
  const actor = normalizeActorContext(workspace, actorOrRole);
  const roleMatch =
    actor.roleId === 'Admin' ||
    task.assigneeRole === 'Any' ||
    task.assigneeRole === actor.roleId;
  if (!roleMatch) {
    return {
      allowed: false,
      reason: `Requires Role "${task.assigneeRole}"`,
      aclAligned: false,
    };
  }

  if (actor.roleId !== 'Admin' && task.assigneeGroupId) {
    const member = actor.memberId
      ? (workspace.orgMembers ?? []).find((m) => m.id === actor.memberId)
      : undefined;
    const actorGroups = Array.from(
      new Set([actor.groupId, ...(member?.extraGroupIds ?? [])].filter((g): g is string => Boolean(g)))
    );
    const cascade = task.cascadeChildGroups !== false;
    if (actorGroups.length === 0) {
      return {
        allowed: false,
        reason: `Requires Group "${task.assigneeGroupName || task.assigneeGroupId}"`,
        aclAligned: false,
      };
    }
    const groupOk = doesActorMatchGroup(workspace, actorGroups, task.assigneeGroupId, cascade);
    if (!groupOk) {
      return {
        allowed: false,
        reason: `Scoped to Group "${task.assigneeGroupName || task.assigneeGroupId}"${
          cascade ? ' (+ sub-groups)' : ''
        }`,
        aclAligned: false,
      };
    }
  }

  if (actor.roleId !== 'Admin' && task.assigneePositionId) {
    if (actor.positionId !== task.assigneePositionId) {
      return {
        allowed: false,
        reason: `Requires Position "${task.assigneePositionTitle || task.assigneePositionId}"`,
        aclAligned: false,
      };
    }
  }

  const acl = getEffectiveACL(workspace, actor, task.collectionId);
  if (!acl.canRead || !acl.canUpdate) {
    return {
      allowed: false,
      reason: `Blocked by ACL (${task.collectionId}: read=${acl.canRead}, update=${acl.canUpdate})`,
      aclAligned: false,
    };
  }

  if (record && !evaluateRowPredicate(acl.rowFilter, record, workspace, actor)) {
    return {
      allowed: false,
      reason: `Record outside actor's ACL rowFilter (${acl.rowFilter})`,
      aclAligned: false,
    };
  }

  return { allowed: true, aclAligned: true };
}

function resolveIntegrationProfile(
  workspace: CoreGridWorkspace,
  kind: IntegrationKind,
  configId?: string
): { profile?: IntegrationConfig; error?: string } {
  if (!configId) return {};
  const found = (workspace.integrationConfigs ?? []).find(
    (c) => c.id === configId && c.kind === kind
  );
  if (!found) {
    return { error: `Integration config "${configId}" (${kind}) not found in Vault.` };
  }
  if (!found.enabled) {
    return { error: `Integration config "${found.name}" is disabled.` };
  }
  return { profile: found };
}

function evaluateAggregateFilterMatch(
  operator: AggregateFilterOperator,
  actual: unknown,
  expected: unknown
): boolean {
  const expectedStr = String(expected ?? '').trim();
  switch (operator) {
    case '==':
      return String(actual ?? '').toLowerCase() === expectedStr.toLowerCase();
    case '!=':
      return String(actual ?? '').toLowerCase() !== expectedStr.toLowerCase();
    case 'contains':
      return String(actual ?? '').toLowerCase().includes(expectedStr.toLowerCase());
    case 'in': {
      const allowed = expectedStr
        .split(',')
        .map((i) => i.trim().toLowerCase())
        .filter(Boolean);
      return allowed.includes(String(actual ?? '').toLowerCase());
    }
    case '>':
    case '<':
    case '>=':
    case '<=': {
      const a = parseComparableValue(actual);
      const b = parseComparableValue(expected);
      if (a === null || b === null) return false;
      if (operator === '>') return a > b;
      if (operator === '<') return a < b;
      if (operator === '>=') return a >= b;
      return a <= b;
    }
    default:
      return false;
  }
}

export interface RuleVariableScope {
  record: Record<string, unknown>;
  agg: Record<string, unknown>;
  context: {
    role: RoleId;
    hookEvent: string;
    topic?: string;
    today: string;
    now: string;
  };
}

export function resolveVariablePath(path: string, scope: RuleVariableScope): unknown {
  const clean = path.trim().replace(/^\$/, '');
  if (!clean) return undefined;

  if (clean === 'msg.payload') {
    return scope.record;
  }
  if (clean.startsWith('msg.payload.')) {
    const key = clean.slice(12);
    return scope.record[key];
  }
  if (clean === 'msg.topic') {
    return scope.context.topic ?? '';
  }
  if (clean === 'msg.meta.event') {
    return scope.context.hookEvent;
  }
  if (clean === 'msg.meta.role') {
    return scope.context.role;
  }
  if (clean.startsWith('msg.')) {
    const key = clean.slice(4);
    if (Object.prototype.hasOwnProperty.call(scope.record, key)) {
      return scope.record[key];
    }
    return undefined;
  }

  if (clean.startsWith('agg.')) {
    const parts = clean.slice(4).split('.');
    let curr: unknown = scope.agg;
    for (const p of parts) {
      if (curr && typeof curr === 'object') {
        curr = (curr as Record<string, unknown>)[p];
      } else {
        return undefined;
      }
    }
    return curr;
  }

  if (clean.startsWith('context.')) {
    const key = clean.slice(8) as keyof RuleVariableScope['context'];
    return scope.context[key];
  }

  if (clean.startsWith('record.')) {
    const key = clean.slice(7);
    return scope.record[key];
  }

  if (Object.prototype.hasOwnProperty.call(scope.record, clean)) {
    return scope.record[clean];
  }
  if (Object.prototype.hasOwnProperty.call(scope.agg, clean)) {
    return scope.agg[clean];
  }
  return scope.record[clean];
}

export function resolveDecisionAggregates(
  workspace: CoreGridWorkspace | undefined,
  table: DecisionTableSchema,
  recordPayload: Record<string, unknown>,
  actorRole: RoleId = 'Admin'
): { aggData: Record<string, unknown>; aggTraces: AggregateEvalTrace[] } {
  const aggData: Record<string, unknown> = {};
  const aggTraces: AggregateEvalTrace[] = [];
  const sources = table.aggregates ?? [];
  if (!workspace || sources.length === 0) {
    return { aggData, aggTraces };
  }

  const nowDate = new Date();
  const scope: RuleVariableScope = {
    record: recordPayload,
    agg: aggData,
    context: {
      role: actorRole,
      hookEvent: table.hookEvent,
      topic: `${table.collectionId}/${table.hookEvent}`,
      today: `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${String(
        nowDate.getDate()
      ).padStart(2, '0')}`,
      now: nowDate.toISOString(),
    },
  };

  for (const src of sources) {
    const alias = src.alias.trim() || src.id;
    const rows = workspace.records[src.sourceCollectionId] ?? [];
    const matched = rows.filter((row) =>
      (src.filters ?? []).every((flt) => {
        if (!flt.field) return true;
        const actual = row[flt.field];
        const expected =
          flt.valueSource === 'record_field'
            ? resolveVariablePath(flt.value, scope)
            : flt.value;
        return evaluateAggregateFilterMatch(flt.operator, actual, expected);
      })
    );

    let value: unknown = null;
    let previewText = '';

    if (src.kind === 'lookup') {
      const first = matched[0] ?? null;
      value = first ? { ...first, _found: true } : { _found: false };
      if (first) {
        const col = workspace.collections.find((c) => c.id === src.sourceCollectionId);
        const disp = col ? first[col.displayField] : undefined;
        previewText = String(disp ?? first.name ?? first.id);
      } else {
        previewText = 'No matching row';
      }
    } else if (src.kind === 'count') {
      value = matched.length;
      previewText = `${matched.length} row(s)`;
    } else {
      const nums = matched
        .map((r) => Number(r[src.targetField ?? '']))
        .filter((n) => !Number.isNaN(n));
      if (nums.length === 0) {
        value = 0;
      } else if (src.kind === 'sum') {
        value = nums.reduce((a, b) => a + b, 0);
      } else if (src.kind === 'avg') {
        value = Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
      } else if (src.kind === 'min') {
        value = Math.min(...nums);
      } else {
        value = Math.max(...nums);
      }
      previewText = String(value);
    }

    aggData[alias] = value;
    aggTraces.push({
      id: src.id,
      alias,
      kind: src.kind,
      sourceCollectionId: src.sourceCollectionId,
      matchedCount: matched.length,
      value,
      previewText,
    });
  }

  return { aggData, aggTraces };
}

function safeEvalArithmetic(expr: string): number | null {
  const tokens: string[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if ('+-*/()%'.includes(ch)) {
      tokens.push(ch);
      i++;
      continue;
    }
    if (/\d|\./.test(ch)) {
      let numStr = '';
      while (i < expr.length && /[\d.]/.test(expr[i])) {
        numStr += expr[i];
        i++;
      }
      tokens.push(numStr);
      continue;
    }
    return null;
  }
  if (tokens.length === 0) return null;

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseExpr = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number | null => {
    let left = parseFactor();
    if (left === null) return null;
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parseFactor();
      if (right === null) return null;
      if ((op === '/' || op === '%') && right === 0) return 0;
      left = op === '*' ? left * right : op === '/' ? left / right : left % right;
    }
    return left;
  };

  const parseFactor = (): number | null => {
    if (peek() === '-') {
      consume();
      const val = parseFactor();
      return val === null ? null : -val;
    }
    if (peek() === '+') {
      consume();
      return parseFactor();
    }
    if (peek() === '(') {
      consume();
      const val = parseExpr();
      if (consume() !== ')') return null;
      return val;
    }
    const tok = consume();
    if (!tok) return null;
    const n = Number(tok);
    return Number.isNaN(n) ? null : n;
  };

  const result = parseExpr();
  if (pos !== tokens.length || result === null || !Number.isFinite(result)) {
    return null;
  }
  return Number.isInteger(result) ? result : Number(result.toFixed(4));
}

export function evaluateRuleExpression(
  template: string,
  scope: RuleVariableScope,
  recordCount = 0,
  collectionId = ''
): string {
  if (!template) return '';
  if (!template.includes('{{')) {
    return template;
  }
  return template.replace(/\{\{([^}]+)\}\}/g, (match, innerRaw) => {
    const inner = String(innerRaw).trim();
    // 1. Check built-in date/sequence/context expressions
    const builtIn = evalSingleExpressionToken(inner, {
      role: scope.context.role,
      collectionId,
      recordCount,
    });
    if (builtIn !== null) return builtIn;

    // 2. Check direct variable lookup (agg.*, record.*, context.*, or field name)
    if (/^\$?[a-zA-Z_][a-zA-Z0-9_.]*$/.test(inner)) {
      const val = resolveVariablePath(inner, scope);
      if (val !== undefined && val !== null) {
        return typeof val === 'object' ? JSON.stringify(val) : String(val);
      }
      return '';
    }

    // 3. Support safe arithmetic expression with embedded variable paths
    const substituted = inner.replace(/\$?[a-zA-Z_][a-zA-Z0-9_.]*/g, (ident) => {
      const val = resolveVariablePath(ident, scope);
      const num = Number(val ?? 0);
      return Number.isNaN(num) ? '0' : String(num);
    });
    const arith = safeEvalArithmetic(substituted);
    if (arith !== null) return String(arith);

    return match;
  });
}

export function getEffectiveRuleActions(rule: DecisionRuleRow): RuleAction[] {
  if (rule.actions && rule.actions.length > 0) {
    return rule.actions;
  }
  return (rule.outputs ?? [])
    .filter((o) => Boolean(o.field))
    .map((o, idx) => ({
      id: `legacy_out_${rule.id}_${idx}`,
      type: 'set_field' as const,
      field: o.field,
      value: o.value,
    }));
}

export function evaluateConditionValue(
  operator: DecisionCondition['operator'],
  actual: unknown,
  expectedRaw: unknown
): boolean {
  const rawExpected = String(expectedRaw ?? '').trim();

  switch (operator) {
    case '<=': {
      const a = parseComparableValue(actual);
      const b = parseComparableValue(rawExpected);
      return a !== null && b !== null && a <= b;
    }
    case '<': {
      const a = parseComparableValue(actual);
      const b = parseComparableValue(rawExpected);
      return a !== null && b !== null && a < b;
    }
    case '>': {
      const a = parseComparableValue(actual);
      const b = parseComparableValue(rawExpected);
      return a !== null && b !== null && a > b;
    }
    case '>=': {
      const a = parseComparableValue(actual);
      const b = parseComparableValue(rawExpected);
      return a !== null && b !== null && a >= b;
    }
    case '==': {
      return String(actual ?? '').toLowerCase() === rawExpected.toLowerCase();
    }
    case '!=': {
      return String(actual ?? '').toLowerCase() !== rawExpected.toLowerCase();
    }
    case 'contains': {
      return String(actual ?? '').toLowerCase().includes(rawExpected.toLowerCase());
    }
    case 'is_empty': {
      return actual === undefined || actual === null || String(actual).trim() === '';
    }
    case 'is_not_empty': {
      return actual !== undefined && actual !== null && String(actual).trim() !== '';
    }
    case 'in': {
      const allowed = rawExpected
        .split(',')
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);
      return allowed.includes(String(actual ?? '').toLowerCase());
    }
    case 'not_in': {
      const disallowed = rawExpected
        .split(',')
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);
      return !disallowed.includes(String(actual ?? '').toLowerCase());
    }
    case 'between': {
      const cleaned = rawExpected.replace(/[[\]]/g, '');
      const rawParts = cleaned.split(/,|\.\./).map((p) => p.trim()).filter(Boolean);
      const parts = rawParts.map((p) => parseComparableValue(p));
      if (parts.length < 2 || parts[0] === null || parts[1] === null) return false;
      const [minVal, maxVal] = parts[0] <= parts[1] ? [parts[0], parts[1]] : [parts[1], parts[0]];
      const a = parseComparableValue(actual);
      return a !== null && a >= minVal && a <= maxVal;
    }
    default:
      return false;
  }
}

export function evaluateCondition(
  condition: DecisionCondition,
  payload: Record<string, unknown>
): boolean {
  const actual = payload[condition.field];
  return evaluateConditionValue(condition.operator, actual, condition.value);
}

export function evaluateDecisionTable(
  table: DecisionTableSchema,
  payload: Record<string, unknown>,
  workspace?: CoreGridWorkspace,
  actorRole: RoleId = 'Admin'
): DecisionEvalResult {
  const { aggData, aggTraces } = resolveDecisionAggregates(
    workspace,
    table,
    payload,
    actorRole
  );
  const workingRecord: Record<string, unknown> = { ...payload };
  const nowDate = new Date();
  const scope: RuleVariableScope = {
    record: workingRecord,
    agg: aggData,
    context: {
      role: actorRole,
      hookEvent: table.hookEvent,
      topic: `${table.collectionId}/${table.hookEvent}`,
      today: `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${String(
        nowDate.getDate()
      ).padStart(2, '0')}`,
      now: nowDate.toISOString(),
    },
  };

  const hitPolicy = table.hitPolicy ?? 'first_match';
  let matchedRuleId: string | null = null;
  let matchedRuleName: string | null = null;
  const matchedRuleIds: string[] = [];
  const mergedOutputs: Record<string, string> = {};
  const mutateRequests: RuleMutateRequest[] = [];
  const flowRequests: RuleFlowRequest[] = [];
  const controlFlowRequests: RuleControlFlowRequest[] = [];
  let rejectedMessage: string | null = null;
  const recCount = workspace ? (workspace.records[table.collectionId] ?? []).length : 0;

  const rowTraces: RuleRowTrace[] = table.rules.map((rule) => {
    const enabled = rule.enabled !== false;
    const condTraces: ConditionEvalTrace[] = rule.conditions.map((cond) => {
      const actual = resolveVariablePath(cond.field, scope);
      const compareToType = cond.compareToType ?? 'static';
      const resolvedExpected =
        compareToType === 'variable'
          ? resolveVariablePath(cond.value, scope)
          : cond.value.includes('{{')
          ? evaluateRuleExpression(cond.value, scope, recCount, table.collectionId)
          : cond.value;

      return {
        conditionId: cond.id,
        field: cond.field,
        operator: cond.operator,
        compareToType,
        expected: cond.value,
        resolvedExpected,
        actual,
        passed: enabled && evaluateConditionValue(cond.operator, actual, resolvedExpected),
      };
    });

    const allPassed = enabled && condTraces.length > 0 && condTraces.every((c) => c.passed);
    const suppressedByFirstMatch =
      allPassed && hitPolicy === 'first_match' && matchedRuleId !== null;
    const isActiveMatch = allPassed && !suppressedByFirstMatch;

    const actions = getEffectiveRuleActions(rule);
    const outMap: Record<string, string> = {};

    for (const act of actions) {
      if (act.type === 'set_field' && act.field) {
        const evalVal = evaluateRuleExpression(
          String(act.value ?? ''),
          scope,
          recCount,
          table.collectionId
        );
        outMap[act.field] = evalVal;
        if (isActiveMatch) {
          mergedOutputs[act.field] = evalVal;
          workingRecord[act.field] = evalVal;
        }
      } else if (isActiveMatch && act.type === 'mutate_record' && act.targetCollectionId && act.targetField) {
        const val = evaluateRuleExpression(
          String(act.value ?? ''),
          scope,
          recCount,
          table.collectionId
        );
        const matchVal = act.matchValueExpr
          ? evaluateRuleExpression(act.matchValueExpr, scope, recCount, table.collectionId)
          : undefined;
        mutateRequests.push({
          sourceRuleName: rule.name,
          targetCollectionId: act.targetCollectionId,
          operation: act.operation ?? 'update',
          matchField: act.matchField ?? 'id',
          matchValue: matchVal,
          targetField: act.targetField,
          value: val,
        });
      } else if (isActiveMatch && act.type === 'trigger_flow' && act.flowId) {
        let extraPayload: Record<string, unknown> = {
          _triggeredByRule: rule.name,
          _triggeredByTable: table.name,
        };
        if (act.flowPayloadTemplate?.trim()) {
          const interpolated = evaluateRuleExpression(
            act.flowPayloadTemplate.trim(),
            scope,
            recCount,
            table.collectionId
          );
          try {
            const parsed = JSON.parse(interpolated);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              extraPayload = { ...extraPayload, ...parsed };
            }
          } catch {
            extraPayload._ruleNote = interpolated;
          }
        }
        flowRequests.push({
          sourceTableId: table.id,
          sourceTableName: table.name,
          sourceRuleId: rule.id,
          sourceRuleName: rule.name,
          flowId: act.flowId,
          extraPayload,
        });
      } else if (isActiveMatch && act.type === 'control_flow') {
        const mode = act.controlTargetMode ?? 'bound_record';
        let targetId = '';
        if (mode === 'bound_record') {
          targetId = String(workingRecord.id ?? payload.id ?? '');
        } else if (act.controlTargetExpr?.trim()) {
          targetId = evaluateRuleExpression(
            act.controlTargetExpr.trim(),
            scope,
            recCount,
            table.collectionId
          );
        }
        const noteVal = act.controlNote?.trim()
          ? evaluateRuleExpression(act.controlNote.trim(), scope, recCount, table.collectionId)
          : `Controlled by Rule "${rule.name}"`;
        if (targetId) {
          controlFlowRequests.push({
            sourceTableId: table.id,
            sourceTableName: table.name,
            sourceRuleId: rule.id,
            sourceRuleName: rule.name,
            action: act.controlAction ?? 'close',
            targetMode: mode,
            targetId,
            flowId: act.controlFlowId || undefined,
            note: noteVal,
          });
        }
      } else if (isActiveMatch && act.type === 'reject_save' && rejectedMessage === null) {
        rejectedMessage = evaluateRuleExpression(
          act.rejectMessage || `Blocked by rule "${rule.name}".`,
          scope,
          recCount,
          table.collectionId
        );
      }
    }

    if (isActiveMatch) {
      if (matchedRuleId === null) {
        matchedRuleId = rule.id;
        matchedRuleName = rule.name;
      }
      matchedRuleIds.push(rule.id);
    }

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      enabled,
      matched: isActiveMatch,
      suppressedByFirstMatch,
      conditions: condTraces,
      outputs: outMap,
      actions,
    };
  });

  return {
    matchedRuleId,
    matchedRuleIds,
    matchedRuleName,
    outputs: mergedOutputs,
    aggregates: aggData,
    aggTraces,
    rowTraces,
    mutateRequests,
    flowRequests,
    controlFlowRequests,
    rejectedMessage,
  };
}

export interface ExpressionContext {
  role?: RoleId;
  collectionId?: string;
  recordCount?: number;
  targetType?: string;
}

export const EXPRESSION_PRESETS: Array<{ label: string; token: string; hint: string }> = [
  { label: 'Today (YYYY-MM-DD)', token: '{{getDate()}}', hint: 'Current date' },
  { label: 'Due +7 Days', token: '{{getDate(+7)}}', hint: '7 days from today' },
  { label: 'Now (Date & Time)', token: '{{getDateTime()}}', hint: 'Current timestamp' },
  { label: 'Current Time', token: '{{getTime()}}', hint: 'HH:mm' },
  { label: 'Year', token: '{{year}}', hint: '4-digit year' },
  { label: 'Auto Sequence', token: '{{seq()}}', hint: 'Zero-padded counter' },
  { label: 'Short UUID', token: '{{uuid()}}', hint: '8-char unique ID' },
  { label: 'Actor Role', token: '{{role}}', hint: 'Current role' },
];

function formatLocalDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function evalSingleExpressionToken(expr: string, ctx?: ExpressionContext): string | null {
  const clean = expr.trim();
  const now = new Date();

  // getDate(), getDate(+7), getDate(-3), today(), today(+7)
  const dateOffsetMatch = clean.match(/^(?:getDate|today)\s*(?:\(\s*([+-]?\d+)?\s*\))?$/i);
  if (dateOffsetMatch) {
    const d = new Date(now);
    const offset = dateOffsetMatch[1] ? parseInt(dateOffsetMatch[1], 10) : 0;
    if (!Number.isNaN(offset) && offset !== 0) {
      d.setDate(d.getDate() + offset);
    }
    return formatLocalDate(d);
  }

  // getDateTime(), now(), now
  if (/^(?:getDateTime|now)\s*(?:\(\s*\))?$/i.test(clean)) {
    const datePart = formatLocalDate(now);
    const timePart = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    if (ctx?.targetType === 'date') return datePart;
    if (ctx?.targetType === 'datetime') return `${datePart}T${timePart}`;
    return `${datePart} ${timePart}`;
  }

  // getTime(), time()
  if (/^(?:getTime|time)\s*(?:\(\s*\))?$/i.test(clean)) {
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
      2,
      '0'
    )}`;
  }

  // getYear(), year
  if (/^(?:getYear|year)\s*(?:\(\s*\))?$/i.test(clean)) {
    return String(now.getFullYear());
  }

  // getMonth(), month
  if (/^(?:getMonth|month)\s*(?:\(\s*\))?$/i.test(clean)) {
    return String(now.getMonth() + 1).padStart(2, '0');
  }

  // getDay(), day
  if (/^(?:getDay|day)\s*(?:\(\s*\))?$/i.test(clean)) {
    return String(now.getDate()).padStart(2, '0');
  }

  // seq(), nextSeq()
  if (/^(?:seq|nextSeq)\s*(?:\(\s*\))?$/i.test(clean)) {
    const nextNum = (ctx?.recordCount ?? 0) + 1;
    return String(nextNum).padStart(3, '0');
  }

  // uuid(), shortId()
  if (/^(?:uuid|shortId)\s*(?:\(\s*\))?$/i.test(clean)) {
    return Math.random().toString(36).slice(2, 10);
  }

  // timestamp()
  if (/^timestamp\s*(?:\(\s*\))?$/i.test(clean)) {
    return String(Date.now());
  }

  // role, currentRole()
  if (/^(?:role|currentRole)\s*(?:\(\s*\))?$/i.test(clean)) {
    return ctx?.role ?? 'Admin';
  }

  // collection, collectionId
  if (/^(?:collection|collectionId)\s*(?:\(\s*\))?$/i.test(clean)) {
    return ctx?.collectionId ?? '';
  }

  return null;
}

export function hasExpressionTokens(raw: string | undefined | null): boolean {
  if (!raw) return false;
  const str = String(raw).trim();
  if (/\{\{[^}]+\}\}/.test(str)) return true;
  return evalSingleExpressionToken(str) !== null;
}

export function evaluateExpression(raw: string, ctx?: ExpressionContext): string {
  if (!raw) return '';
  const trimmed = raw.trim();

  // Support bare expression calls without braces e.g. "getDate()" or "getDate(+7)"
  if (!trimmed.includes('{{')) {
    const direct = evalSingleExpressionToken(trimmed, ctx);
    if (direct !== null) return direct;
    return raw;
  }

  return raw.replace(/\{\{([^}]+)\}\}/g, (match, inner) => {
    const evaluated = evalSingleExpressionToken(String(inner), ctx);
    return evaluated !== null ? evaluated : match;
  });
}

export function resolveFieldDefaultValue(
  field: CollectionField,
  ctx?: ExpressionContext
): unknown {
  const def = field.defaultValue;
  const evalCtx: ExpressionContext = { ...ctx, targetType: field.type };

  if (def !== undefined && def !== '') {
    const strDef = String(def).trim();
    const resolved = hasExpressionTokens(strDef)
      ? evaluateExpression(strDef, evalCtx)
      : strDef;

    if (field.type === 'number' || field.type === 'currency') {
      const n = Number(resolved);
      return Number.isNaN(n) ? 0 : n;
    }
    if (field.type === 'boolean') {
      return typeof def === 'boolean' ? def : resolved.toLowerCase() === 'true';
    }
    if (field.type === 'json') {
      if (typeof def === 'string') {
        try {
          return JSON.parse(resolved);
        } catch {
          return resolved;
        }
      }
      return def;
    }
    return resolved;
  }

  if (field.type === 'boolean') return false;
  if (field.type === 'number' || field.type === 'currency') return 0;
  if (field.type === 'enum' && field.options?.length) return field.options[0];
  if (field.type === 'json') return {};
  if (field.type === 'binary') return null;
  return '';
}

export function validateRecordPayload(
  workspace: CoreGridWorkspace,
  collectionId: string,
  payload: Record<string, unknown>,
  excludeRecordId?: string
): string | null {
  const collection = workspace.collections.find((c) => c.id === collectionId);
  if (!collection) return null;
  const existingRows = workspace.records[collectionId] ?? [];

  for (const field of collection.fields) {
    const val = payload[field.name];
    const isEmpty =
      val === undefined ||
      val === null ||
      (typeof val === 'string' && val.trim() === '') ||
      (field.type === 'binary' &&
        (typeof val !== 'object' || !('objectKey' in (val as Record<string, unknown>))));

    if (field.required && field.type !== 'boolean' && isEmpty) {
      return `Field "${field.label}" is required.`;
    }

    if (!isEmpty && (field.type === 'number' || field.type === 'currency')) {
      const num = Number(val);
      if (Number.isNaN(num)) {
        return `Field "${field.label}" must be a valid number.`;
      }
      if (field.min !== undefined && num < field.min) {
        return `Field "${field.label}" must be at least ${field.min}.`;
      }
      if (field.max !== undefined && num > field.max) {
        return `Field "${field.label}" must not exceed ${field.max}.`;
      }
    }

    if (!isEmpty && field.type === 'email') {
      const emailStr = String(val).trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr)) {
        return `Field "${field.label}" must be a valid email address.`;
      }
    }

    if (!isEmpty && field.type === 'url') {
      try {
        new URL(String(val).trim());
      } catch {
        return `Field "${field.label}" must be a valid URL (including https://).`;
      }
    }

    if (!isEmpty && field.type === 'json' && typeof val === 'string') {
      try {
        JSON.parse(val);
      } catch {
        return `Field "${field.label}" contains invalid JSON.`;
      }
    }

    if (field.unique && !isEmpty) {
      const normalizedVal = String(val).trim().toLowerCase();
      const conflict = existingRows.some(
        (r) =>
          r.id !== excludeRecordId &&
          String(r[field.name] ?? '').trim().toLowerCase() === normalizedVal
      );
      if (conflict) {
        return `Field "${field.label}" must be unique; "${String(val)}" already exists.`;
      }
    }
  }

  return null;
}

function applyDefaultsAndCoerce(
  workspace: CoreGridWorkspace,
  collectionId: string,
  rawPayload: Record<string, unknown>,
  fillMissingDefaults: boolean,
  actorRole?: RoleId
): Record<string, unknown> {
  const collection = workspace.collections.find((c) => c.id === collectionId);
  if (!collection) return { ...rawPayload };
  const out: Record<string, unknown> = { ...rawPayload };
  const exprCtx: ExpressionContext = {
    role: actorRole,
    collectionId,
    recordCount: (workspace.records[collectionId] ?? []).length,
  };

  for (const field of collection.fields) {
    if (
      fillMissingDefaults &&
      (out[field.name] === undefined ||
        (out[field.name] === '' && field.defaultValue !== undefined && field.defaultValue !== ''))
    ) {
      out[field.name] = resolveFieldDefaultValue(field, exprCtx);
    }

    const val = out[field.name];
    if (val === undefined || val === null) continue;
    if (field.type === 'number' || field.type === 'currency') {
      const n = Number(val);
      if (!Number.isNaN(n)) out[field.name] = n;
    } else if (field.type === 'boolean') {
      out[field.name] = typeof val === 'boolean' ? val : String(val).toLowerCase() === 'true';
    } else if (field.type === 'json' && typeof val === 'string') {
      try {
        out[field.name] = JSON.parse(val);
      } catch {
        // Leave string if invalid JSON
      }
    }
  }
  return out;
}

function coerceTypedOutputs(
  workspace: CoreGridWorkspace,
  collectionId: string,
  outputs: Record<string, string>
): Record<string, unknown> {
  const collection = workspace.collections.find((c) => c.id === collectionId);
  const coerced: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(outputs)) {
    const field = collection?.fields.find((f) => f.name === key);
    if (field?.type === 'number' || field?.type === 'currency') {
      const n = Number(raw);
      coerced[key] = Number.isNaN(n) ? raw : n;
    } else if (field?.type === 'boolean') {
      coerced[key] = String(raw).toLowerCase() === 'true';
    } else if (field?.type === 'json') {
      try {
        coerced[key] = JSON.parse(raw);
      } catch {
        coerced[key] = raw;
      }
    } else {
      coerced[key] = raw;
    }
  }
  return coerced;
}

export function applyDecisionTables(
  workspace: CoreGridWorkspace,
  collectionId: string,
  hookEvent: 'beforeSave' | 'onCreate' | 'onUpdate' | 'onDelete',
  payload: Record<string, unknown>,
  actorRole: RoleId = 'Admin'
): Record<string, unknown> {
  const matchingTables = workspace.decisionTables.filter(
    (dt) => dt.collectionId === collectionId && dt.hookEvent === hookEvent
  );
  let nextPayload = { ...payload };
  for (const table of matchingTables) {
    const result = evaluateDecisionTable(table, nextPayload, workspace, actorRole);
    if (result.matchedRuleIds.length > 0) {
      const typed = coerceTypedOutputs(workspace, collectionId, result.outputs);
      nextPayload = { ...nextPayload, ...typed };
    }
  }
  return nextPayload;
}

export interface QueuedFlowPreview {
  flow: FlowSchema;
  primaryTriggerEvent: FlowTriggerEvent;
  primaryTriggeredBy: string;
  suppressedTriggers: string[];
}

export function buildIdempotentFlowDispatchQueue(
  workspace: CoreGridWorkspace,
  collectionId: string,
  hookEvent: 'onCreate' | 'onUpdate' | 'onDelete',
  matchedTablesMeta: Array<{ tableId: string; tableName: string; matchedRuleIds: string[] }>,
  explicitFlowRequests: RuleFlowRequest[]
): QueuedFlowPreview[] {
  const queueMap = new Map<string, QueuedFlowPreview>();

  const registerCandidate = (
    flow: FlowSchema,
    triggerEvent: FlowTriggerEvent,
    triggerLabel: string
  ) => {
    if (!flow.enabled) return;
    const existing = queueMap.get(flow.id);
    if (!existing) {
      queueMap.set(flow.id, {
        flow,
        primaryTriggerEvent: triggerEvent,
        primaryTriggeredBy: triggerLabel,
        suppressedTriggers: [],
      });
    } else {
      existing.suppressedTriggers.push(triggerLabel);
    }
  };

  // Priority 1: Explicit rule trigger_flow actions
  for (const req of explicitFlowRequests) {
    const flow = workspace.flows.find((f) => f.id === req.flowId);
    if (flow) {
      registerCandidate(
        flow,
        'onRuleMatch',
        `Rule Action: ${req.sourceTableName} -> ${req.sourceRuleName}`
      );
    }
  }

  // Priority 2: Flows listening specifically on onRuleMatch
  for (const flow of workspace.flows) {
    if (!flow.enabled || flow.collectionId !== collectionId || flow.triggerEvent !== 'onRuleMatch') {
      continue;
    }
    const matchingTable = matchedTablesMeta.find(
      (mt) =>
        mt.matchedRuleIds.length > 0 &&
        (!flow.triggerRuleTableId || flow.triggerRuleTableId === mt.tableId) &&
        (!flow.triggerRuleId || mt.matchedRuleIds.includes(flow.triggerRuleId))
    );
    if (matchingTable) {
      registerCandidate(flow, 'onRuleMatch', `onRuleMatch: ${matchingTable.tableName}`);
    }
  }

  // Priority 3: Standard collection event flows (onCreate / onUpdate / onDelete)
  for (const flow of workspace.flows) {
    if (flow.enabled && flow.collectionId === collectionId && flow.triggerEvent === hookEvent) {
      registerCandidate(flow, hookEvent, `Event: ${hookEvent}`);
    }
  }

  return Array.from(queueMap.values());
}

function asPayloadObject(payload: unknown): Record<string, unknown> {
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    return payload as Record<string, unknown>;
  }
  return { value: payload };
}

interface MutatedRecordInstruction {
  collectionId: string;
  mode: 'create' | 'update' | 'delete';
  record: CoreGridRecord;
}

function makeFlowProcessId(): string {
  return `proc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function makeFlowNodeTransactionId(): string {
  return `ntx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

interface SingleNodeExecResult {
  stepLog: StepExecutionLog;
  outputMsg: NodeRedMessage;
  nextBranch?: FlowBranchLabel;
  nextBranches?: FlowBranchLabel[];
  failed: boolean;
  halted?: boolean;
  errorMessage?: string;
  errorStatusCode?: number;
  httpResponse?: FlowRunLog['httpResponse'];
  pausedForApproval?: PendingApprovalTask;
  pausedForWait?: WaitingNodeTask;
  splitMessages?: NodeRedMessage[];
  mutatedRecords?: MutatedRecordInstruction[];
  debugEntries: DebugMessageEntry[];
  extraApprovals?: PendingApprovalTask[];
  extraWaits?: WaitingNodeTask[];
  flowControlCommands?: FlowControlCommand[];
}

function buildInitialMsg(
  flow: FlowSchema,
  record: CoreGridRecord,
  eventType: FlowTriggerEvent,
  actorRole: RoleId,
  meta?: FlowExecutionMeta
): NodeRedMessage {
  const payload = { ...record, ...(meta?.extraPayload ?? {}) };
  const entryNode = flow.nodes.find(
    (n) => n.type === 'trigger' || n.type === 'http_request' || n.type === 'mqtt_in'
  );
  const configuredTopic = String(
    entryNode?.config?.topic ??
      entryNode?.config?.topicPattern ??
      entryNode?.config?.path ??
      ''
  ).trim();
  const flowProcessId = meta?.flowProcessId ?? makeFlowProcessId();
  return {
    _msgid: `msg_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    topic: configuredTopic || `${flow.collectionId}/${eventType}`,
    payload,
    httpMeta:
      entryNode?.type === 'http_request'
        ? {
            method: String(entryNode.config.method ?? 'POST').toUpperCase(),
            path: String(entryNode.config.path ?? '/api/v1/ingest'),
            receivedAt: new Date().toISOString(),
          }
        : undefined,
    meta: {
      collectionId: flow.collectionId,
      recordId: record.id,
      event: eventType,
      actorRole,
      transactionId: meta?.transactionId,
      flowId: flow.id,
      flow_process_id: flowProcessId,
    },
  };
}

function executeSingleNode(
  workspace: CoreGridWorkspace,
  flow: FlowSchema,
  node: FlowNode,
  inputMsg: NodeRedMessage,
  actorRole: RoleId,
  callStack: string[],
  overrideInput?: Record<string, unknown>
): SingleNodeExecResult {
  const flowProcessId = inputMsg.meta?.flow_process_id ?? makeFlowProcessId();
  const nodeTxId = makeFlowNodeTransactionId();
  const enrichedInput: NodeRedMessage = {
    ...inputMsg,
    meta: {
      ...(inputMsg.meta ?? {}),
      collectionId: inputMsg.meta?.collectionId ?? flow.collectionId,
      flowId: flow.id,
      flow_process_id: flowProcessId,
      flow_node_transaction_id: nodeTxId,
    },
  };
  const res = executeSingleNodeCore(
    workspace,
    flow,
    node,
    enrichedInput,
    actorRole,
    callStack,
    flowProcessId,
    nodeTxId,
    overrideInput
  );
  return {
    ...res,
    stepLog: {
      ...res.stepLog,
      flow_node_transaction_id: res.stepLog.flow_node_transaction_id ?? nodeTxId,
    },
    outputMsg: {
      ...res.outputMsg,
      meta: {
        ...(res.outputMsg.meta ?? {}),
        flow_process_id: flowProcessId,
        flow_node_transaction_id: nodeTxId,
      },
    },
  };
}

function executeSingleNodeCore(
  workspace: CoreGridWorkspace,
  flow: FlowSchema,
  node: FlowNode,
  inputMsg: NodeRedMessage,
  actorRole: RoleId,
  callStack: string[],
  flowProcessId: string,
  nodeTxId: string,
  overrideInput?: Record<string, unknown>
): SingleNodeExecResult {
  const now = new Date().toISOString();
  let outputMsg: NodeRedMessage = {
    ...inputMsg,
    payload: Array.isArray(inputMsg.payload)
      ? [...inputMsg.payload]
      : inputMsg.payload && typeof inputMsg.payload === 'object'
      ? { ...(inputMsg.payload as Record<string, unknown>) }
      : inputMsg.payload,
  };
  const payloadObj = asPayloadObject(outputMsg.payload);
  const mutatedRecords: MutatedRecordInstruction[] = [];
  const debugEntries: DebugMessageEntry[] = [];

  if (node.type === 'trigger') {
    const topic = String(node.config.topic || outputMsg.topic || `${flow.collectionId}/${flow.triggerEvent}`);
    outputMsg = { ...outputMsg, topic };
    const inputJson = overrideInput ?? {
      collection: node.config.collectionId ?? flow.collectionId,
      event: node.config.event ?? flow.triggerEvent,
      topic,
      _msgid: outputMsg._msgid,
    };
    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 2,
        inputJson,
        outputJson: {
          _msgid: outputMsg._msgid,
          topic: outputMsg.topic,
          payload: outputMsg.payload,
          ...payloadObj,
        },
      },
      outputMsg,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'http_request') {
    const method = String(
      outputMsg.httpMeta?.method ?? node.config.method ?? 'POST'
    ).toUpperCase();
    const path = String(
      outputMsg.httpMeta?.path ?? node.config.path ?? `/api/v1/${flow.collectionId}`
    );
    const boundCol = workspace.collections.find((c) => c.id === flow.collectionId);
    const inputJson = overrideInput ?? {
      method,
      path,
      headers: outputMsg.headers ?? {},
      query: outputMsg.query ?? {},
      params: outputMsg.params ?? {},
      payload: outputMsg.payload,
    };

    const authRes = verifyHttpRequestAuth(node, outputMsg, workspace);
    if (!authRes.ok) {
      outputMsg = { ...outputMsg, statusCode: authRes.statusCode };
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 3,
          inputJson,
          outputJson: {
            authenticated: false,
            scheme: authRes.scheme,
            vaultProfile: authRes.vaultProfileName,
            statusCode: authRes.statusCode,
            error: authRes.error,
          },
        },
        outputMsg,
        failed: true,
        errorStatusCode: authRes.statusCode,
        errorMessage: authRes.error,
        debugEntries,
      };
    }

    const valRes = validateHttpRequestInput(node, outputMsg, boundCol);
    if (!valRes.ok) {
      outputMsg = { ...outputMsg, statusCode: valRes.statusCode };
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 4,
          inputJson,
          outputJson: {
            authenticated: true,
            scheme: authRes.scheme,
            validated: false,
            checksApplied: valRes.checksApplied,
            statusCode: valRes.statusCode,
            errors: valRes.errors,
            error: valRes.errors.join(' | '),
          },
        },
        outputMsg,
        failed: true,
        errorStatusCode: valRes.statusCode,
        errorMessage: valRes.errors.join(' | '),
        debugEntries,
      };
    }

    let finalPayload: unknown = outputMsg.payload;
    let ingestedRecordId: string | undefined;

    if (
      Boolean(node.config.autoIngestOnWrite) &&
      boundCol &&
      ['POST', 'PUT', 'PATCH'].includes(method) &&
      outputMsg.payload &&
      typeof outputMsg.payload === 'object' &&
      !Array.isArray(outputMsg.payload)
    ) {
      const existingRows = workspace.records[boundCol.id] ?? [];
      const candidateId = String(payloadObj.id ?? '');
      const existing = candidateId ? existingRows.find((r) => r.id === candidateId) : undefined;
      if (existing && (method === 'PUT' || method === 'PATCH')) {
        const merged = applyDefaultsAndCoerce(
          workspace,
          boundCol.id,
          { ...existing, ...payloadObj },
          false,
          actorRole
        );
        const updatedRec: CoreGridRecord = { ...merged, id: existing.id };
        mutatedRecords.push({ collectionId: boundCol.id, mode: 'update', record: updatedRec });
        finalPayload = updatedRec;
        ingestedRecordId = updatedRec.id;
      } else {
        const createdBase = applyDefaultsAndCoerce(
          workspace,
          boundCol.id,
          payloadObj,
          true,
          actorRole
        );
        const createdRec: CoreGridRecord = {
          ...createdBase,
          id:
            typeof payloadObj.id === 'string' && payloadObj.id.trim()
              ? payloadObj.id.trim()
              : `${boundCol.id.slice(0, 3)}_${Date.now()}_${Math.floor(Math.random() * 100)}`,
        };
        mutatedRecords.push({ collectionId: boundCol.id, mode: 'create', record: createdRec });
        finalPayload = createdRec;
        ingestedRecordId = createdRec.id;
      }
    } else if (Boolean(node.config.autoSupplyOnGet) && boundCol && method === 'GET') {
      const rows = workspace.records[boundCol.id] ?? [];
      const q = outputMsg.query ?? {};
      const filtered = rows.filter((row) =>
        Object.entries(q).every(([qk, qv]) => {
          if (qv === undefined || qv === '') return true;
          return String(row[qk] ?? '').toLowerCase() === String(qv).toLowerCase();
        })
      );
      finalPayload = {
        collection: boundCol.id,
        count: filtered.length,
        records: filtered,
      };
    }

    outputMsg = {
      ...outputMsg,
      topic: `${method} ${path}`,
      statusCode: method === 'POST' && ingestedRecordId ? 201 : 200,
      httpMeta: {
        method,
        path,
        receivedAt: outputMsg.httpMeta?.receivedAt ?? now,
        authenticatedAs: authRes.identity,
      },
      payload: finalPayload,
    };

    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 6,
        inputJson,
        outputJson: {
          authenticated: true,
          scheme: authRes.scheme,
          vaultProfile: authRes.vaultProfileName,
          validated: true,
          checksApplied: valRes.checksApplied,
          method,
          path,
          ingestedRecordId,
          statusCode: outputMsg.statusCode,
          payload: outputMsg.payload,
        },
      },
      outputMsg,
      mutatedRecords,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'http_response') {
    const resOut = resolveHttpResponseOutput(node, outputMsg);
    const inputJson = overrideInput ?? {
      statusCode: node.config.statusCode ?? outputMsg.statusCode ?? 200,
      bodyMode: node.config.bodyMode ?? 'msg_payload',
      payload: outputMsg.payload,
      error: outputMsg.error,
    };
    if (!resOut.ok) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 2,
          inputJson,
          outputJson: { error: resOut.error },
        },
        outputMsg,
        failed: true,
        errorStatusCode: 500,
        errorMessage: resOut.error,
        debugEntries,
      };
    }
    const httpResponse: FlowRunLog['httpResponse'] = {
      statusCode: resOut.statusCode,
      headers: resOut.headers,
      body: resOut.body,
      path: outputMsg.httpMeta?.path,
      method: outputMsg.httpMeta?.method,
    };
    outputMsg = {
      ...outputMsg,
      statusCode: resOut.statusCode,
      payload: resOut.body,
    };
    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 3,
        inputJson,
        outputJson: httpResponse,
      },
      outputMsg,
      httpResponse,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'mqtt_in') {
    const configId = String(node.config.integrationConfigId ?? '').trim();
    const mqttProfile = configId
      ? (workspace.integrationConfigs ?? []).find(
          (c) => c.id === configId && (c.kind === 'mqtt_in' || c.kind === 'mqtt_out')
        )
      : undefined;
    if (configId && !mqttProfile) {
      const errMsg = `MQTT Subscribe profile "${configId}" not found in Configuration Vault.`;
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 3,
          inputJson: overrideInput ?? { integrationConfigId: configId },
          outputJson: { subscribed: false, error: errMsg },
        },
        outputMsg,
        failed: true,
        errorStatusCode: 500,
        errorMessage: errMsg,
        debugEntries,
      };
    }
    if (mqttProfile && !mqttProfile.enabled) {
      const errMsg = `MQTT Subscribe profile "${mqttProfile.name}" is disabled.`;
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 3,
          inputJson: overrideInput ?? { integrationConfigId: configId },
          outputJson: { subscribed: false, error: errMsg },
        },
        outputMsg,
        failed: true,
        errorStatusCode: 503,
        errorMessage: errMsg,
        debugEntries,
      };
    }

    const brokerUrl = String(
      node.config.brokerUrl ||
        mqttProfile?.settings?.brokerUrl ||
        'mqtts://broker.internal.acme:8883'
    );
    const topicPattern = String(
      node.config.topicPattern || mqttProfile?.settings?.defaultTopicPattern || '#'
    ).trim();
    const qos = Number(node.config.qos ?? mqttProfile?.settings?.defaultQos ?? 1);
    const payloadFormat = String(
      node.config.payloadFormat || mqttProfile?.settings?.payloadFormat || 'json'
    );
    const incomingTopic = String(outputMsg.topic || topicPattern.replace(/[#\+]/g, 'sample'));
    const inputJson = overrideInput ?? {
      integrationConfigId: mqttProfile?.id || undefined,
      integrationConfigName: mqttProfile?.name || 'Inline MQTT Broker',
      brokerUrl,
      topicPattern,
      incomingTopic,
      qos,
      payloadFormat,
      payload: outputMsg.payload,
    };

    if (topicPattern && !matchMqttTopic(topicPattern, incomingTopic)) {
      const errMsg = `MQTT topic "${incomingTopic}" does not match subscription filter "${topicPattern}".`;
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 3,
          inputJson,
          outputJson: { matchedTopic: false, error: errMsg },
        },
        outputMsg,
        failed: true,
        errorStatusCode: 400,
        errorMessage: errMsg,
        debugEntries,
      };
    }

    let parsedPayload: unknown = outputMsg.payload;
    if (payloadFormat === 'json' && typeof outputMsg.payload === 'string') {
      try {
        parsedPayload = JSON.parse(outputMsg.payload);
      } catch {
        const errMsg = 'MQTT Subscribe expected JSON payload but received malformed JSON string.';
        return {
          stepLog: {
            nodeId: node.id,
            nodeLabel: node.label,
            nodeType: node.type,
            flow_node_transaction_id: nodeTxId,
            status: 'FAILED',
            startedAt: now,
            durationMs: 3,
            inputJson,
            outputJson: { error: errMsg },
          },
          outputMsg,
          failed: true,
          errorStatusCode: 400,
          errorMessage: errMsg,
          debugEntries,
        };
      }
    }

    const boundCol = workspace.collections.find((c) => c.id === flow.collectionId);
    let ingestedRecordId: string | undefined;
    if (
      Boolean(node.config.autoIngest) &&
      boundCol &&
      parsedPayload &&
      typeof parsedPayload === 'object' &&
      !Array.isArray(parsedPayload)
    ) {
      const recObj = parsedPayload as Record<string, unknown>;
      const existingRows = workspace.records[boundCol.id] ?? [];
      const candidateId = String(recObj.id ?? '');
      const existing = candidateId ? existingRows.find((r) => r.id === candidateId) : undefined;
      if (existing) {
        const merged = applyDefaultsAndCoerce(
          workspace,
          boundCol.id,
          { ...existing, ...recObj },
          false,
          actorRole
        );
        const updatedRec: CoreGridRecord = { ...merged, id: existing.id };
        mutatedRecords.push({ collectionId: boundCol.id, mode: 'update', record: updatedRec });
        parsedPayload = updatedRec;
        ingestedRecordId = updatedRec.id;
      } else {
        const coerced = applyDefaultsAndCoerce(workspace, boundCol.id, recObj, true, actorRole);
        const createdRec: CoreGridRecord = {
          ...coerced,
          id:
            typeof recObj.id === 'string' && recObj.id.trim()
              ? recObj.id.trim()
              : `${boundCol.id.slice(0, 3)}_${Date.now()}_${Math.floor(Math.random() * 100)}`,
        };
        mutatedRecords.push({ collectionId: boundCol.id, mode: 'create', record: createdRec });
        parsedPayload = createdRec;
        ingestedRecordId = createdRec.id;
      }
    }

    outputMsg = {
      ...outputMsg,
      topic: incomingTopic,
      payload: parsedPayload,
    };

    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 5,
        inputJson,
        outputJson: {
          subscribed: true,
          brokerUrl,
          topicPattern,
          topic: incomingTopic,
          qos,
          ingestedRecordId,
          payload: outputMsg.payload,
        },
      },
      outputMsg,
      mutatedRecords,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'catch_error') {
    const errInfo = outputMsg.error ?? {
      message: 'Triggered Catch Error handler',
      statusCode: outputMsg.statusCode ?? 500,
      source: { id: node.id, type: node.type, name: node.label },
      timestamp: now,
    };
    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 2,
        inputJson: overrideInput ?? {
          scope: node.config.scope ?? 'all',
          caughtError: errInfo,
          payload: outputMsg.payload,
        },
        outputJson: {
          caught: true,
          error: errInfo,
          statusCode: errInfo.statusCode ?? 500,
        },
      },
      outputMsg,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'rule_eval') {
    const dtId = String(node.config.decisionTableId ?? '');
    const table = workspace.decisionTables.find((t) => t.id === dtId);
    const inputJson = overrideInput ?? {
      decisionTableId: dtId,
      topic: outputMsg.topic,
      payload: payloadObj,
    };
    if (!table) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          status: 'SUCCESS',
          startedAt: now,
          durationMs: 4,
          inputJson,
          outputJson: { warning: 'Decision table not selected or not found; msg unchanged.' },
        },
        outputMsg,
        failed: false,
        debugEntries,
      };
    }
    const evalRes = evaluateDecisionTable(table, payloadObj, workspace, actorRole);
    const typedOutputs = coerceTypedOutputs(workspace, table.collectionId, evalRes.outputs);
    const mergedPayload = { ...payloadObj, ...typedOutputs };
    outputMsg = {
      ...outputMsg,
      payload: mergedPayload,
      rule: {
        matchedRule: evalRes.matchedRuleName ?? null,
        matchedRuleIds: evalRes.matchedRuleIds,
        aggregates: evalRes.aggregates,
      },
    };
    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 8,
        inputJson,
        outputJson: {
          matchedRule: evalRes.matchedRuleName ?? 'None',
          matchedRules: evalRes.matchedRuleIds,
          aggregates: evalRes.aggregates,
          appliedOutputs: typedOutputs,
          ...typedOutputs,
        },
      },
      outputMsg,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'condition') {
    const condMode = node.config.mode === 'switch' ? 'switch' : 'expression';
    if (condMode === 'switch') {
      const switchConfig =
        overrideInput && typeof overrideInput === 'object'
          ? { ...node.config, ...overrideInput }
          : node.config;
      const switchRes = evaluateSwitchCases(switchConfig, outputMsg);
      const inputJson = overrideInput ?? {
        mode: 'switch',
        switchProperty: switchRes.targetProperty,
        targetValue: switchRes.targetValue,
        topic: outputMsg.topic,
        payload: outputMsg.payload,
      };
      if (!switchRes.ok) {
        return {
          stepLog: {
            nodeId: node.id,
            nodeLabel: node.label,
            nodeType: node.type,
            status: 'FAILED',
            startedAt: now,
            durationMs: 3,
            inputJson,
            outputJson: {
              mode: 'switch',
              error: switchRes.error,
            },
          },
          outputMsg,
          failed: true,
          debugEntries,
        };
      }
      const nextBranches = switchRes.matchedBranches;
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          status: 'SUCCESS',
          startedAt: now,
          durationMs: 2,
          inputJson,
          outputJson: {
            mode: 'switch',
            targetValue: switchRes.targetValue,
            matchedBranches: nextBranches,
            branch: nextBranches[0] ?? 'None (Halted)',
          },
        },
        outputMsg,
        nextBranch: nextBranches[0],
        nextBranches,
        halted: nextBranches.length === 0,
        failed: false,
        debugEntries,
      };
    }

    const expression =
      typeof overrideInput?.expression === 'string'
        ? overrideInput.expression
        : deriveConditionExpression(node.config);
    const boundCol = workspace.collections.find((c) => c.id === flow.collectionId);
    const evalRes = evalConditionExpression(expression, outputMsg, boundCol);
    const inputJson = overrideInput ?? {
      mode: 'expression',
      expression,
      topic: outputMsg.topic,
      payload: outputMsg.payload,
    };

    if (!evalRes.ok || typeof evalRes.value !== 'boolean') {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          status: 'FAILED',
          startedAt: now,
          durationMs: 2,
          inputJson,
          outputJson: {
            mode: 'expression',
            expression,
            error: evalRes.error ?? 'Expression did not evaluate to a strict boolean (true/false).',
            actualValue: evalRes.actualValue,
          },
        },
        outputMsg,
        failed: true,
        debugEntries,
      };
    }

    const nextBranch: FlowBranchLabel = evalRes.value ? 'True' : 'False';
    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 2,
        inputJson,
        outputJson: {
          mode: 'expression',
          expression,
          evaluated: evalRes.value,
          branch: nextBranch,
        },
      },
      outputMsg,
      nextBranch,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'function') {
    const script = String(
      overrideInput?.script ??
        node.config.script ??
        '// Transform msg and return it\nreturn msg;'
    );
    const inputJson = overrideInput ?? {
      _msgid: outputMsg._msgid,
      topic: outputMsg.topic,
      payload: outputMsg.payload,
      flow_process_id: flowProcessId,
      flow_node_transaction_id: nodeTxId,
      script,
    };
    const scriptRes = runNodeRedFunctionScript(script, outputMsg, {
      collectionId: flow.collectionId,
      role: actorRole,
      flowId: flow.id,
      flowName: flow.name,
      flow_process_id: flowProcessId,
      flow_node_transaction_id: nodeTxId,
    });
    scriptRes.logs.forEach((l) => {
      debugEntries.push(makeDebugEntry(flow, node, scriptRes.outputMsg, l.level, 'node.log', l.data));
    });

    if (scriptRes.error) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 6,
          inputJson,
          outputJson: {
            error: scriptRes.error,
            logs: scriptRes.logs,
          },
        },
        outputMsg,
        failed: true,
        debugEntries,
      };
    }

    outputMsg = scriptRes.outputMsg;
    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 5,
        inputJson,
        outputJson: {
          halted: scriptRes.halted,
          topic: outputMsg.topic,
          payload: outputMsg.payload,
          logs: scriptRes.logs,
          flowControlCommands:
            scriptRes.flowControlCommands.length > 0 ? scriptRes.flowControlCommands : undefined,
        },
      },
      outputMsg,
      failed: false,
      halted: scriptRes.halted,
      debugEntries,
      flowControlCommands: scriptRes.flowControlCommands,
    };
  }

  if (node.type === 'transform') {
    const rawTarget = String(node.config.targetField ?? 'notes').trim();
    const expression = String(node.config.expression ?? '{{msg.payload.po_number}} processed');
    const computedValue = interpolateNodeRedTemplate(expression, outputMsg);
    const targetPath = rawTarget.startsWith('msg.') ? rawTarget : `msg.payload.${rawTarget}`;
    const inputJson = overrideInput ?? {
      targetPath,
      expression,
      msg: { topic: outputMsg.topic, payload: outputMsg.payload },
    };
    outputMsg = setMsgPathValue(outputMsg, targetPath, computedValue);
    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 3,
        inputJson,
        outputJson: {
          targetPath,
          value: computedValue,
          [rawTarget.replace(/^msg\.payload\./, '')]: computedValue,
        },
      },
      outputMsg,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'split') {
    const splitField = String(node.config.splitField ?? '').trim();
    const delimiter = String(node.config.delimiter ?? ',');
    const rawTarget = splitField
      ? getMsgPathValue(outputMsg, splitField.startsWith('msg.') ? splitField : `payload.${splitField}`)
      : outputMsg.payload;

    let items: unknown[] = [];
    if (Array.isArray(rawTarget)) {
      items = rawTarget;
    } else if (typeof rawTarget === 'string' && rawTarget.trim()) {
      items = rawTarget
        .split(delimiter)
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (rawTarget && typeof rawTarget === 'object') {
      items = Object.entries(rawTarget as Record<string, unknown>).map(([key, value]) => ({
        key,
        value,
      }));
    } else if (rawTarget !== undefined) {
      items = [rawTarget];
    }

    const batchId = `part_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const splitMessages: NodeRedMessage[] = items.map((item, idx) => ({
      ...outputMsg,
      _msgid: `${outputMsg._msgid}_p${idx}`,
      payload: item,
      _parts: {
        id: batchId,
        index: idx,
        count: items.length,
      },
    }));

    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 4,
        inputJson: overrideInput ?? { splitField: splitField || 'msg.payload', delimiter, source: rawTarget },
        outputJson: {
          batchId,
          partCount: splitMessages.length,
          sampleParts: splitMessages.slice(0, 5).map((m) => m.payload),
        },
      },
      outputMsg: splitMessages[0] ?? outputMsg,
      splitMessages,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'batch') {
    const mode = String(node.config.mode ?? 'join_parts');
    const count = Number(node.config.batchSize ?? 10);
    const items = Array.isArray(outputMsg.payload) ? outputMsg.payload : [outputMsg.payload];
    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 4,
        inputJson: overrideInput ?? { mode, batchSize: count, incomingCount: items.length },
        outputJson: {
          mode,
          batchedCount: items.length,
          payload: items,
        },
      },
      outputMsg: {
        ...outputMsg,
        payload: items,
        _parts: undefined,
      },
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'delay') {
    const delayMs = Math.max(0, Number(node.config.delayMs ?? 500));
    const unit = String(node.config.unit ?? 'ms');
    const inputJson = overrideInput ?? { delayMs, unit, topic: outputMsg.topic };
    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: delayMs,
        inputJson,
        outputJson: { waitedMs: delayMs, unit, resumedAt: now },
      },
      outputMsg,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'wait') {
    const waitUntilExpr = String(
      overrideInput?.waitUntilExpr ?? node.config.waitUntilExpr ?? 'now() + 5m'
    );
    const skipIfPast = node.config.skipIfPast !== false;
    const dtRes = evalDateTimeExpression(waitUntilExpr, outputMsg);
    const inputJson = overrideInput ?? {
      waitUntilExpr,
      skipIfPast,
      flow_process_id: flowProcessId,
      flow_node_transaction_id: nodeTxId,
      topic: outputMsg.topic,
      payload: payloadObj,
    };

    if (!dtRes.ok || !dtRes.date || !dtRes.iso) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 2,
          inputJson,
          outputJson: {
            waitUntilExpr,
            error: dtRes.error ?? 'Wait Until expression did not resolve to a valid DateTime.',
          },
        },
        outputMsg,
        failed: true,
        debugEntries,
      };
    }

    if (dtRes.date.getTime() <= Date.now() && skipIfPast) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'SUCCESS',
          startedAt: now,
          durationMs: 2,
          inputJson,
          outputJson: {
            waitUntilExpr,
            waitUntilIso: dtRes.iso,
            waitUntilFormatted: dtRes.formatted,
            pastTargetReached: true,
            resumedAt: now,
            flow_process_id: flowProcessId,
            flow_node_transaction_id: nodeTxId,
          },
        },
        outputMsg,
        failed: false,
        debugEntries,
      };
    }

    const recCol = workspace.collections.find((c) => c.id === flow.collectionId);
    const recordId = String(payloadObj.id ?? outputMsg.meta?.recordId ?? 'RECORD');
    const summaryVal = recCol ? payloadObj[recCol.displayField] : undefined;
    const recordSummary = String(summaryVal ?? payloadObj.name ?? payloadObj.po_number ?? recordId);

    const waitTask: WaitingNodeTask = {
      id: `wait_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      runLogId: '',
      flow_process_id: flowProcessId,
      flow_node_transaction_id: nodeTxId,
      flowId: flow.id,
      flowName: flow.name,
      nodeId: node.id,
      nodeLabel: node.label,
      collectionId: flow.collectionId,
      recordId,
      recordSummary,
      waitUntilExpr,
      waitUntilIso: dtRes.iso,
      pausedMsg: outputMsg,
      status: 'WAITING',
      createdAt: now,
    };

    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'WAITING',
        startedAt: now,
        durationMs: 1,
        inputJson,
        outputJson: {
          status: 'WAITING',
          waitTaskId: waitTask.id,
          waitUntilExpr,
          waitUntilIso: dtRes.iso,
          waitUntilFormatted: dtRes.formatted,
          flow_process_id: flowProcessId,
          flow_node_transaction_id: nodeTxId,
        },
      },
      outputMsg,
      failed: false,
      pausedForWait: waitTask,
      debugEntries,
    };
  }

  if (node.type === 'subflow') {
    const targetFlowId = String(node.config.targetFlowId ?? '');
    const targetFlow = workspace.flows.find((f) => f.id === targetFlowId);
    const inputJson = overrideInput ?? {
      targetFlowId,
      topic: outputMsg.topic,
      payload: outputMsg.payload,
    };

    if (!targetFlow) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          status: 'FAILED',
          startedAt: now,
          durationMs: 3,
          inputJson,
          outputJson: { error: `Subflow "${targetFlowId}" not found.` },
        },
        outputMsg,
        failed: true,
        debugEntries,
      };
    }

    if (callStack.includes(targetFlow.id)) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          status: 'FAILED',
          startedAt: now,
          durationMs: 2,
          inputJson,
          outputJson: {
            error: `Cross-flow cycle blocked: ${[...callStack, targetFlow.id].join(' -> ')}`,
          },
        },
        outputMsg,
        failed: true,
        debugEntries,
      };
    }

    const subRecord: CoreGridRecord = {
      id: String(payloadObj.id ?? outputMsg.meta?.recordId ?? `sub_${Date.now()}`),
      ...payloadObj,
    };
    const subRes = executeFlowPipeline(
      workspace,
      targetFlow,
      subRecord,
      targetFlow.triggerEvent,
      actorRole,
      {
        triggeredBy: `Subflow from ${flow.name}`,
        callStack: [...callStack, targetFlow.id],
        initialMsg: outputMsg,
      }
    );
    mutatedRecords.push(...subRes.createdAuditRecords);
    debugEntries.push(...subRes.debugEntries);

    const lastSubSuccess = [...subRes.runLog.steps].reverse().find((s) => s.status === 'SUCCESS');
    const mergedPayload =
      lastSubSuccess && lastSubSuccess.outputJson && typeof lastSubSuccess.outputJson.payload === 'object'
        ? { ...payloadObj, ...(lastSubSuccess.outputJson.payload as Record<string, unknown>) }
        : payloadObj;
    outputMsg = { ...outputMsg, payload: mergedPayload };

    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: subRes.runLog.status === 'FAILED' ? 'FAILED' : 'SUCCESS',
        startedAt: now,
        durationMs: subRes.runLog.steps.reduce((acc, s) => acc + s.durationMs, 0),
        inputJson,
        outputJson: {
          subflowName: targetFlow.name,
          subflowProcessId: subRes.runLog.flow_process_id,
          subflowStatus: subRes.runLog.status,
          stepsExecuted: subRes.runLog.steps.length,
          payload: mergedPayload,
        },
      },
      outputMsg,
      failed: subRes.runLog.status === 'FAILED',
      mutatedRecords,
      debugEntries,
      extraApprovals: subRes.pendingApprovals,
      extraWaits: subRes.waitingTasks,
      flowControlCommands: subRes.flowControlCommands,
    };
  }

  if (node.type === 'approval_wait') {
    const assigneeRole = String(node.config.assigneeRole ?? 'Manager') as RoleId | 'Any';
    const assigneeGroupId = String(node.config.assigneeGroupId ?? '').trim() || undefined;
    const cascadeChildGroups = node.config.cascadeChildGroups !== false;
    const assigneePositionId = String(node.config.assigneePositionId ?? '').trim() || undefined;
    const assigneeGroupName = assigneeGroupId
      ? getGroupPathLabel(workspace, assigneeGroupId) || assigneeGroupId
      : undefined;
    const assigneePositionTitle = assigneePositionId
      ? (workspace.positions ?? []).find((p) => p.id === assigneePositionId)?.title || assigneePositionId
      : undefined;

    const waitMode = String(node.config.waitMode ?? 'manual_or_status') as PendingApprovalTask['waitMode'];
    const watchField = String(node.config.watchField ?? 'status');
    const approveStatusValue = String(node.config.approveStatusValue ?? 'Approved');
    const rejectStatusValue = String(node.config.rejectStatusValue ?? 'Rejected');
    const alignment = checkApprovalMatrixAclAlignment(
      workspace,
      { assigneeRole, assigneeGroupId, assigneePositionId, watchField },
      flow.collectionId
    );
    const instructions = interpolateNodeRedTemplate(
      String(
        node.config.instructions ??
          'Review {{msg.payload.po_number}} (Amount: {{msg.payload.amount}}) and click Approve or Reject.'
      ),
      outputMsg
    );

    const recCol = workspace.collections.find((c) => c.id === flow.collectionId);
    const recordId = String(payloadObj.id ?? outputMsg.meta?.recordId ?? 'RECORD');
    const summaryVal = recCol ? payloadObj[recCol.displayField] : undefined;
    const recordSummary = String(summaryVal ?? payloadObj.name ?? payloadObj.po_number ?? recordId);

    const task: PendingApprovalTask = {
      id: `appr_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      runLogId: '',
      flow_process_id: flowProcessId,
      flow_node_transaction_id: nodeTxId,
      flowId: flow.id,
      flowName: flow.name,
      nodeId: node.id,
      nodeLabel: node.label,
      collectionId: flow.collectionId,
      recordId,
      recordSummary,
      assigneeRole,
      assigneeGroupId,
      assigneeGroupName,
      cascadeChildGroups,
      assigneePositionId,
      assigneePositionTitle,
      aclAligned: alignment.aligned,
      aclAlignmentNote: alignment.note,
      waitMode,
      watchField,
      approveStatusValue,
      rejectStatusValue,
      instructions,
      pausedMsg: outputMsg,
      status: 'PENDING',
      createdAt: now,
    };

    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'WAITING',
        startedAt: now,
        durationMs: 1,
        inputJson: overrideInput ?? {
          assigneeRole,
          assigneeGroupId,
          assigneeGroupName,
          cascadeChildGroups,
          assigneePositionId,
          assigneePositionTitle,
          aclAligned: alignment.aligned,
          aclAlignmentNote: alignment.note,
          waitMode,
          watchField,
          approveStatusValue,
          rejectStatusValue,
          recordId,
          flow_process_id: flowProcessId,
          flow_node_transaction_id: nodeTxId,
          payload: payloadObj,
        },
        outputJson: {
          status: 'WAITING_APPROVAL',
          approvalTaskId: task.id,
          flow_process_id: flowProcessId,
          flow_node_transaction_id: nodeTxId,
          assigneeRole,
          assigneeGroupName,
          assigneePositionTitle,
          aclAligned: alignment.aligned,
          aclAlignmentNote: alignment.note,
          watchCondition: `${watchField} == "${approveStatusValue}" | "${rejectStatusValue}"`,
          instructions,
        },
      },
      outputMsg,
      failed: false,
      pausedForApproval: task,
      debugEntries,
    };
  }

  if (node.type === 'telegram') {
    const configId = String(node.config.integrationConfigId ?? '').trim();
    const { profile, error: cfgErr } = resolveIntegrationProfile(workspace, 'telegram', configId);
    if (cfgErr) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 4,
          inputJson: overrideInput ?? { integrationConfigId: configId },
          outputJson: { ok: false, error: cfgErr },
        },
        outputMsg,
        failed: true,
        debugEntries,
      };
    }

    const botTokenEnv = profile?.encryptedSecrets?.botToken;
    const botTokenRef = profile
      ? `${profile.name} (${botTokenEnv?.maskedPreview ?? 'AES-GCM'})`
      : String(node.config.botTokenRef ?? 'TELEGRAM_BOT_TOKEN');
    const chatId = interpolateNodeRedTemplate(
      String(
        node.config.chatId ||
          profile?.settings?.defaultChatId ||
          '@ops_approvals_channel'
      ),
      outputMsg
    );
    const parseMode = String(node.config.parseMode || profile?.settings?.parseMode || 'Markdown');
    const includeApproveButtons = Boolean(node.config.includeApproveButtons);
    const renderedText = interpolateNodeRedTemplate(
      String(
        node.config.messageTemplate ??
          '*CoreGrid Alert*\nTopic: `{{msg.topic}}`\nRecord: {{msg.payload.po_number}} ({{msg.payload.status}})'
      ),
      outputMsg
    );

    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 44,
        inputJson: overrideInput ?? {
          integrationConfigId: profile?.id || undefined,
          integrationConfigName: profile?.name || 'Inline Config',
          vaultEncrypted: Boolean(botTokenEnv),
          botTokenRef,
          chatId,
          parseMode,
          includeApproveButtons,
          renderedText,
        },
        outputJson: {
          ok: true,
          channel: 'telegram',
          integrationConfigName: profile?.name || 'Inline Config',
          vaultAlgorithm: botTokenEnv?.alg,
          chatId,
          parseMode,
          inlineKeyboard: includeApproveButtons ? [['✅ Approve', '❌ Reject']] : undefined,
          renderedText,
          telegramMessageId: Math.floor(100000 + Math.random() * 900000),
        },
      },
      outputMsg,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'email') {
    const configId = String(node.config.integrationConfigId ?? '').trim();
    const { profile, error: cfgErr } = resolveIntegrationProfile(workspace, 'email', configId);
    if (cfgErr) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 4,
          inputJson: overrideInput ?? { integrationConfigId: configId },
          outputJson: { delivered: false, error: cfgErr },
        },
        outputMsg,
        failed: true,
        debugEntries,
      };
    }

    const smtpHost = String(profile?.settings?.smtpHost ?? 'smtp.internal.coregrid');
    const smtpPort = Number(profile?.settings?.smtpPort ?? 587);
    const fromEmail = String(profile?.settings?.fromEmail ?? 'noreply@coregrid.local');
    const smtpPassEnv = profile?.encryptedSecrets?.password;

    const to = interpolateNodeRedTemplate(String(node.config.to ?? 'approvers@acme.io'), outputMsg);
    const cc = interpolateNodeRedTemplate(String(node.config.cc ?? ''), outputMsg);
    const subject = interpolateNodeRedTemplate(
      String(node.config.subject ?? '[CoreGrid] Action Required: {{msg.payload.po_number}}'),
      outputMsg
    );
    const body = interpolateNodeRedTemplate(
      String(
        node.config.bodyTemplate ??
          'Hello,\n\nRecord {{msg.payload.po_number}} triggered workflow {{msg.topic}}.\nCurrent status: {{msg.payload.status}}'
      ),
      outputMsg
    );

    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 52,
        inputJson: overrideInput ?? {
          integrationConfigId: profile?.id || undefined,
          integrationConfigName: profile?.name || 'Inline SMTP',
          smtpHost,
          smtpPort,
          fromEmail,
          vaultEncrypted: Boolean(smtpPassEnv),
          authSecretMasked: smtpPassEnv?.maskedPreview,
          to,
          cc,
          subject,
          body,
        },
        outputJson: {
          delivered: true,
          channel: 'smtp_email',
          integrationConfigName: profile?.name || 'Inline SMTP',
          smtpHost,
          smtpPort,
          fromEmail,
          vaultAlgorithm: smtpPassEnv?.alg,
          accepted: [to],
          cc: cc || undefined,
          subject,
          bodyPreview: body,
          messageId: `<cg_${Date.now()}@coregrid.mail>`,
        },
      },
      outputMsg,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'mqtt_out') {
    const configId = String(node.config.integrationConfigId ?? '').trim();
    const { profile, error: cfgErr } = resolveIntegrationProfile(workspace, 'mqtt_out', configId);
    if (cfgErr) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 4,
          inputJson: overrideInput ?? { integrationConfigId: configId },
          outputJson: { published: false, error: cfgErr },
        },
        outputMsg,
        failed: true,
        debugEntries,
      };
    }

    const mqttPassEnv = profile?.encryptedSecrets?.password;
    const brokerUrl = String(
      node.config.brokerUrl || profile?.settings?.brokerUrl || 'mqtts://broker.internal.acme:8883'
    );
    const topic = interpolateNodeRedTemplate(
      String(node.config.topic || outputMsg.topic || `${flow.collectionId}/events`),
      outputMsg
    );
    const qos = Number(node.config.qos ?? profile?.settings?.defaultQos ?? 1);
    const retain = Boolean(node.config.retain);

    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 18,
        inputJson: overrideInput ?? {
          integrationConfigId: profile?.id || undefined,
          integrationConfigName: profile?.name || 'Inline Broker',
          brokerUrl,
          clientId: profile?.settings?.clientId || undefined,
          vaultEncrypted: Boolean(mqttPassEnv),
          authSecretMasked: mqttPassEnv?.maskedPreview,
          topic,
          qos,
          retain,
          payload: outputMsg.payload,
        },
        outputJson: {
          published: true,
          integrationConfigName: profile?.name || 'Inline Broker',
          vaultAlgorithm: mqttPassEnv?.alg,
          brokerUrl,
          topic,
          qos,
          retain,
          packetId: Math.floor(1000 + Math.random() * 64000),
        },
      },
      outputMsg: { ...outputMsg, topic },
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'notification') {
    const configId = String(node.config.integrationConfigId ?? '').trim();
    const { profile, error: cfgErr } = resolveIntegrationProfile(workspace, 'notification', configId);
    if (cfgErr) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 4,
          inputJson: overrideInput ?? { integrationConfigId: configId },
          outputJson: { delivered: false, error: cfgErr },
        },
        outputMsg,
        failed: true,
        debugEntries,
      };
    }

    const webhookEnv = profile?.encryptedSecrets?.webhookUrl;
    const channel = String(node.config.channel || profile?.settings?.provider || 'Slack');
    const recipient = interpolateNodeRedTemplate(
      String(node.config.recipient || profile?.settings?.defaultChannel || '#ops-approvals'),
      outputMsg
    );
    const subject = interpolateNodeRedTemplate(
      String(node.config.subject ?? 'Alert: {{msg.payload.po_number}}'),
      outputMsg
    );
    const message = interpolateNodeRedTemplate(
      String(node.config.message ?? 'Record {{msg.payload.po_number}} requires attention.'),
      outputMsg
    );
    const inputJson = overrideInput ?? {
      integrationConfigId: profile?.id || undefined,
      integrationConfigName: profile?.name || 'Inline Channel',
      vaultEncrypted: Boolean(webhookEnv),
      webhookMasked: webhookEnv?.maskedPreview,
      channel,
      recipient,
      subject,
      message,
    };
    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 32,
        inputJson,
        outputJson: {
          delivered: true,
          integrationConfigName: profile?.name || 'Inline Channel',
          vaultAlgorithm: webhookEnv?.alg,
          channel,
          recipient,
          subject,
          message,
          messageId: `msg_${Date.now()}`,
        },
      },
      outputMsg,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'record_mutate') {
    const targetCollectionId = String(node.config.targetCollectionId ?? flow.collectionId);
    const operation = String(node.config.operation ?? 'update') as 'create' | 'update' | 'delete';
    const targetField = String(node.config.field ?? 'status');
    const targetValue = interpolateNodeRedTemplate(String(node.config.value ?? 'Approved'), outputMsg);
    const targetRecordId = String(
      node.config.recordIdExpr
        ? interpolateNodeRedTemplate(String(node.config.recordIdExpr), outputMsg)
        : payloadObj.id ?? ''
    );
    const inputJson = overrideInput ?? {
      targetCollectionId,
      operation,
      field: targetField,
      value: targetValue,
      recordId: targetRecordId,
    };

    const existingList = workspace.records[targetCollectionId] ?? [];
    if (operation === 'delete' && targetRecordId) {
      const existing = existingList.find((r) => r.id === targetRecordId);
      if (existing) {
        mutatedRecords.push({ collectionId: targetCollectionId, mode: 'delete', record: existing });
      }
    } else if (operation === 'update' && targetRecordId) {
      const existing = existingList.find((r) => r.id === targetRecordId);
      if (existing) {
        const patched: CoreGridRecord = { ...existing, [targetField]: targetValue };
        mutatedRecords.push({ collectionId: targetCollectionId, mode: 'update', record: patched });
        outputMsg = {
          ...outputMsg,
          payload: { ...payloadObj, [targetField]: targetValue },
        };
      }
    } else {
      const newRec: CoreGridRecord = {
        id: `${targetCollectionId.slice(0, 3)}_${Date.now()}_${Math.floor(Math.random() * 100)}`,
        [targetField]: targetValue,
      };
      mutatedRecords.push({ collectionId: targetCollectionId, mode: 'create', record: newRec });
    }

    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 9,
        inputJson,
        outputJson: {
          collection: targetCollectionId,
          operation,
          recordId: targetRecordId,
          applied: operation === 'delete' ? { deleted: true } : { [targetField]: targetValue },
        },
      },
      outputMsg,
      failed: false,
      mutatedRecords,
      debugEntries,
    };
  }

  if (node.type === 'webhook') {
    const configId = String(node.config.integrationConfigId ?? '').trim();
    const { profile, error: cfgErr } = resolveIntegrationProfile(workspace, 'webhook', configId);
    if (cfgErr) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: 4,
          inputJson: overrideInput ?? { integrationConfigId: configId },
          outputJson: { status: 500, error: cfgErr },
        },
        outputMsg,
        failed: true,
        debugEntries,
      };
    }

    const baseUrl = String(profile?.settings?.baseUrl ?? '').replace(/\/+$/, '');
    const rawNodeUrl = String(node.config.url ?? '').trim();
    const resolvedRawUrl = rawNodeUrl
      ? rawNodeUrl.startsWith('http') || !baseUrl
        ? rawNodeUrl
        : `${baseUrl}/${rawNodeUrl.replace(/^\/+/, '')}`
      : baseUrl || 'https://erp.internal.acme/v2/sync';
    const url = interpolateNodeRedTemplate(resolvedRawUrl, outputMsg);
    const authType = String(profile?.settings?.authType ?? 'None');
    const authHeader = String(profile?.settings?.authHeaderName ?? 'Authorization');
    const authSecretEnv = profile?.encryptedSecrets?.authSecret;

    const inputJson = overrideInput ?? {
      integrationConfigId: profile?.id || undefined,
      integrationConfigName: profile?.name || 'Inline HTTP Request',
      url,
      method: node.config.method || profile?.settings?.defaultMethod || 'POST',
      authType,
      authHeader: authSecretEnv ? `${authHeader}: ${authSecretEnv.maskedPreview}` : undefined,
      vaultEncrypted: Boolean(authSecretEnv),
      timeoutMs: node.config.timeoutMs ?? profile?.settings?.timeoutMs ?? 3000,
      simulateFailure: Boolean(node.config.simulateFailure),
      topic: outputMsg.topic,
      payload: outputMsg.payload,
    };
    const shouldFail = Boolean(inputJson.simulateFailure);
    if (shouldFail) {
      return {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: nodeTxId,
          status: 'FAILED',
          startedAt: now,
          durationMs: Number(inputJson.timeoutMs ?? 3000),
          inputJson,
          outputJson: {
            ...payloadObj,
            status: 504,
            error: 'Gateway Timeout',
          },
        },
        outputMsg,
        failed: true,
        debugEntries,
      };
    }

    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        flow_node_transaction_id: nodeTxId,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 142,
        inputJson,
        outputJson: {
          status: 200,
          synced: true,
          integrationConfigName: profile?.name || 'Inline HTTP Request',
          vaultAlgorithm: authSecretEnv?.alg,
          authApplied: authType !== 'None' && Boolean(authSecretEnv),
          method: inputJson.method ?? 'POST',
          remoteRef: `ERP-${Math.floor(10000 + Math.random() * 90000)}`,
          url: inputJson.url,
        },
      },
      outputMsg,
      failed: false,
      debugEntries,
    };
  }

  if (node.type === 'debug') {
    const level = (String(node.config.level ?? 'info') as DebugMessageEntry['level']);
    const propertyPath = String(node.config.propertyPath ?? 'msg.payload');
    const entry = makeDebugEntry(flow, node, outputMsg, level, propertyPath);
    debugEntries.push(entry);
    return {
      stepLog: {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        status: 'SUCCESS',
        startedAt: now,
        durationMs: 1,
        inputJson: overrideInput ?? { propertyPath, level, topic: outputMsg.topic },
        outputJson: {
          loggedToDebugSidebar: true,
          level,
          topic: outputMsg.topic,
          propertyPath,
          captured: entry.data,
        },
      },
      outputMsg,
      failed: false,
      debugEntries,
    };
  }

  // audit_log
  const targetCollectionId = String(node.config.targetCollectionId ?? 'audit_logs');
  const eventName = String(node.config.eventName ?? 'FLOW_COMPLETED');
  const summaryTemplate = interpolateNodeRedTemplate(
    String(node.config.summaryTemplate ?? 'Flow execution completed and logged.'),
    outputMsg
  );
  const srcCollection = workspace.collections.find((c) => c.id === flow.collectionId);
  const displayVal = srcCollection ? payloadObj[srcCollection.displayField] : undefined;
  const entityId = String(
    displayVal ?? payloadObj.po_number ?? payloadObj.name ?? payloadObj.id ?? 'RECORD'
  );
  const inputJson = overrideInput ?? {
    targetCollectionId,
    eventName,
    entityId,
    actorRole,
    topic: outputMsg.topic,
  };

  const newAuditRecord: CoreGridRecord = {
    id: `aud_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    event: eventName,
    entity_id: entityId,
    actor_role: actorRole,
    summary: `${summaryTemplate} (${entityId})`,
    timestamp: now,
  };
  mutatedRecords.push({ collectionId: targetCollectionId, mode: 'create', record: newAuditRecord });

  return {
    stepLog: {
      nodeId: node.id,
      nodeLabel: node.label,
      nodeType: node.type,
      status: 'SUCCESS',
      startedAt: now,
      durationMs: 7,
      inputJson,
      outputJson: {
        loggedTo: targetCollectionId,
        auditRecordId: newAuditRecord.id,
        entity_id: entityId,
      },
    },
    outputMsg,
    failed: false,
    mutatedRecords,
    debugEntries,
  };
}

function findNextNodeId(
  flow: FlowSchema,
  currentNodeId: string,
  branch?: FlowBranchLabel
): string | null {
  const outgoing = flow.edges.filter((e) => e.source === currentNodeId);
  if (outgoing.length === 0) return null;
  if (branch) {
    const matched = outgoing.find((e) => e.branchLabel === branch);
    if (matched) return matched.target;
  }
  return outgoing[0].target;
}

export interface FlowExecutionMeta {
  transactionId?: string;
  flowProcessId?: string;
  idempotencyKey?: string;
  triggeredBy?: string;
  deduplicatedTriggers?: string[];
  extraPayload?: Record<string, unknown>;
  callStack?: string[];
  initialMsg?: NodeRedMessage;
}

function walkFlowFromNode(
  workspace: CoreGridWorkspace,
  flow: FlowSchema,
  startNodeId: string | null,
  initialMsg: NodeRedMessage,
  actorRole: RoleId,
  callStack: string[],
  firstNodeOverrideInput?: Record<string, unknown>
): {
  steps: StepExecutionLog[];
  createdAuditRecords: MutatedRecordInstruction[];
  pendingApprovals: PendingApprovalTask[];
  waitingTasks: WaitingNodeTask[];
  flowControlCommands: FlowControlCommand[];
  debugEntries: DebugMessageEntry[];
  httpResponse?: FlowRunLog['httpResponse'];
  caughtException?: FlowRunLog['caughtException'];
  status: 'SUCCESS' | 'FAILED' | 'WAITING_APPROVAL' | 'WAITING';
} {
  const steps: StepExecutionLog[] = [];
  const createdAuditRecords: MutatedRecordInstruction[] = [];
  const pendingApprovals: PendingApprovalTask[] = [];
  const waitingTasks: WaitingNodeTask[] = [];
  const flowControlCommands: FlowControlCommand[] = [];
  const debugEntries: DebugMessageEntry[] = [];
  let httpResponse: FlowRunLog['httpResponse'] | undefined;
  let caughtException: FlowRunLog['caughtException'] | undefined;

  if (!startNodeId) {
    return {
      steps,
      createdAuditRecords,
      pendingApprovals,
      waitingTasks,
      flowControlCommands,
      debugEntries,
      status: 'SUCCESS',
    };
  }

  interface ExecFrame {
    nodeId: string;
    msg: NodeRedMessage;
    override?: Record<string, unknown>;
    inCatchBranch?: boolean;
  }

  const queue: ExecFrame[] = [{ nodeId: startNodeId, msg: initialMsg, override: firstNodeOverrideInput }];
  const batchBuffers = new Map<string, NodeRedMessage[]>();
  let failed = false;
  let handledByCatch = false;
  let catchBranchFailed = false;
  let waitingApproval = false;
  let waitingNode = false;
  let iterations = 0;
  const MAX_ITERATIONS = 250;

  while (queue.length > 0 && iterations < MAX_ITERATIONS) {
    iterations++;
    const frame = queue.shift()!;
    const node = flow.nodes.find((n) => n.id === frame.nodeId);
    if (!node) continue;

    if (!frame.inCatchBranch && (failed || waitingApproval || waitingNode)) {
      if (!steps.some((s) => s.nodeId === node.id)) {
        steps.push({
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          status: 'SKIPPED',
          startedAt: new Date().toISOString(),
          durationMs: 0,
          inputJson: {},
          outputJson: {
            reason: waitingApproval
              ? 'Held at upstream Human Approval Gate.'
              : waitingNode
              ? 'Held at upstream Wait (DateTime) gate.'
              : 'Halted at upstream failed node.',
          },
        });
      }
      const nextId = findNextNodeId(flow, node.id);
      if (nextId && !steps.some((s) => s.nodeId === nextId)) {
        queue.push({ nodeId: nextId, msg: frame.msg });
      }
      continue;
    }

    if (frame.inCatchBranch && catchBranchFailed) {
      continue;
    }

    // Batch barrier: collect split _parts before advancing
    if (node.type === 'batch' && frame.msg._parts && frame.msg._parts.count > 1) {
      const partKey = `${node.id}:${frame.msg._parts.id}`;
      const buf = batchBuffers.get(partKey) ?? [];
      buf.push(frame.msg);
      batchBuffers.set(partKey, buf);
      if (buf.length < frame.msg._parts.count) {
        continue;
      }
      const combinedMsg: NodeRedMessage = {
        ...frame.msg,
        payload: buf.map((m) => m.payload),
        _parts: undefined,
      };
      const res = executeSingleNode(
        workspace,
        flow,
        node,
        combinedMsg,
        actorRole,
        callStack,
        frame.override
      );
      steps.push(res.stepLog);
      debugEntries.push(...res.debugEntries);
      if (res.httpResponse) httpResponse = res.httpResponse;
      if (res.mutatedRecords) createdAuditRecords.push(...res.mutatedRecords);
      if (res.flowControlCommands) flowControlCommands.push(...res.flowControlCommands);
      if (res.failed) {
        if (frame.inCatchBranch) catchBranchFailed = true;
        else failed = true;
      }
      const nextId = findNextNodeId(flow, node.id, res.nextBranch);
      if (nextId) queue.push({ nodeId: nextId, msg: res.outputMsg, inCatchBranch: frame.inCatchBranch });
      continue;
    }

    let res: SingleNodeExecResult;
    try {
      res = executeSingleNode(
        workspace,
        flow,
        node,
        frame.msg,
        actorRole,
        callStack,
        frame.override
      );
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unexpected flow node exception';
      res = {
        stepLog: {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          flow_node_transaction_id: makeFlowNodeTransactionId(),
          status: 'FAILED',
          startedAt: new Date().toISOString(),
          durationMs: 1,
          inputJson: frame.override ?? { payload: frame.msg.payload },
          outputJson: { error: errMsg, statusCode: 500 },
        },
        outputMsg: frame.msg,
        failed: true,
        errorMessage: errMsg,
        errorStatusCode: 500,
        debugEntries: [],
      };
    }

    steps.push(res.stepLog);
    debugEntries.push(...res.debugEntries);
    if (res.httpResponse) httpResponse = res.httpResponse;
    if (res.mutatedRecords) createdAuditRecords.push(...res.mutatedRecords);
    if (res.extraApprovals) pendingApprovals.push(...res.extraApprovals);
    if (res.extraWaits) waitingTasks.push(...res.extraWaits);
    if (res.flowControlCommands) flowControlCommands.push(...res.flowControlCommands);

    if (res.pausedForApproval) {
      waitingApproval = true;
      pendingApprovals.push(res.pausedForApproval);
      const nextAfterWait = findNextNodeId(flow, node.id, 'Approved') ?? findNextNodeId(flow, node.id);
      if (nextAfterWait) {
        queue.push({ nodeId: nextAfterWait, msg: res.outputMsg });
      }
      continue;
    }

    if (res.pausedForWait) {
      waitingNode = true;
      waitingTasks.push(res.pausedForWait);
      const nextAfterWait = findNextNodeId(flow, node.id);
      if (nextAfterWait) {
        queue.push({ nodeId: nextAfterWait, msg: res.outputMsg });
      }
      continue;
    }

    if (res.failed) {
      if (frame.inCatchBranch) {
        catchBranchFailed = true;
        continue;
      }
      failed = true;
      const errMessage =
        res.errorMessage ??
        String(res.stepLog.outputJson.error ?? res.stepLog.outputJson.warning ?? 'Node execution failed');
      const errStatus =
        res.errorStatusCode ??
        (Number(res.stepLog.outputJson.statusCode ?? res.stepLog.outputJson.status) || 500);

      const matchingCatches = flow.nodes.filter((cn) => {
        if (cn.type !== 'catch_error' || cn.id === node.id) return false;
        if (cn.config.scope === 'selected') {
          const targets = Array.isArray(cn.config.targetNodeIds)
            ? (cn.config.targetNodeIds as string[])
            : [];
          return targets.includes(node.id);
        }
        return true;
      });

      if (matchingCatches.length > 0) {
        handledByCatch = true;
        caughtException = {
          nodeId: node.id,
          nodeLabel: node.label,
          message: errMessage,
          statusCode: errStatus,
        };
        res.stepLog.outputJson = {
          ...res.stepLog.outputJson,
          caughtByCatchNodes: matchingCatches.map((c) => c.label),
        };
        const catchMsg: NodeRedMessage = {
          ...res.outputMsg,
          statusCode: errStatus,
          error: {
            message: errMessage,
            statusCode: errStatus,
            source: { id: node.id, type: node.type, name: node.label },
            timestamp: new Date().toISOString(),
            nodeTransactionId: res.stepLog.flow_node_transaction_id,
          },
        };
        matchingCatches.forEach((cn) => {
          queue.push({ nodeId: cn.id, msg: catchMsg, inCatchBranch: true });
        });
      } else {
        const nextId = findNextNodeId(flow, node.id);
        if (nextId) queue.push({ nodeId: nextId, msg: res.outputMsg });
      }
      continue;
    }

    if (res.halted) {
      continue;
    }

    if (node.type === 'split' && res.splitMessages && res.splitMessages.length > 0) {
      const nextId = findNextNodeId(flow, node.id);
      if (nextId) {
        res.splitMessages.forEach((partMsg) => {
          queue.push({ nodeId: nextId, msg: partMsg, inCatchBranch: frame.inCatchBranch });
        });
      }
      continue;
    }

    if (res.nextBranches && res.nextBranches.length > 0) {
      const seenTargets = new Set<string>();
      res.nextBranches.forEach((br) => {
        const edge = flow.edges.find((e) => e.source === node.id && e.branchLabel === br);
        if (edge && !seenTargets.has(edge.target)) {
          seenTargets.add(edge.target);
          queue.push({ nodeId: edge.target, msg: res.outputMsg, inCatchBranch: frame.inCatchBranch });
        }
      });
      continue;
    }

    const nextId =
      node.type === 'condition'
        ? res.nextBranch
          ? flow.edges.find((e) => e.source === node.id && e.branchLabel === res.nextBranch)?.target ?? null
          : null
        : findNextNodeId(flow, node.id, res.nextBranch);
    if (nextId) {
      queue.push({ nodeId: nextId, msg: res.outputMsg, inCatchBranch: frame.inCatchBranch });
    }
  }

  return {
    steps,
    createdAuditRecords,
    pendingApprovals,
    waitingTasks,
    flowControlCommands,
    debugEntries,
    httpResponse,
    caughtException,
    status:
      (failed && !handledByCatch) || catchBranchFailed
        ? 'FAILED'
        : waitingApproval
        ? 'WAITING_APPROVAL'
        : waitingNode
        ? 'WAITING'
        : 'SUCCESS',
  };
}

function applyMutatedRecordsToRecordsMap(
  workspace: CoreGridWorkspace,
  baseRecords: CoreGridWorkspace['records'],
  mutations: MutatedRecordInstruction[]
): CoreGridWorkspace['records'] {
  if (mutations.length === 0) return baseRecords;
  const nextRecords = { ...baseRecords };
  for (const item of mutations) {
    if (!workspace.collections.some((c) => c.id === item.collectionId)) continue;
    const list = nextRecords[item.collectionId] ?? [];
    if (item.mode === 'delete') {
      nextRecords[item.collectionId] = list.filter((r) => r.id !== item.record.id);
    } else if (item.mode === 'update') {
      nextRecords[item.collectionId] = list.map((r) =>
        r.id === item.record.id ? item.record : r
      );
    } else {
      nextRecords[item.collectionId] = [item.record, ...list];
    }
  }
  return nextRecords;
}

export function executeFlowPipeline(
  workspace: CoreGridWorkspace,
  flow: FlowSchema,
  record: CoreGridRecord,
  eventType: FlowTriggerEvent,
  actorRole: RoleId,
  meta?: FlowExecutionMeta
): {
  runLog: FlowRunLog;
  createdAuditRecords: MutatedRecordInstruction[];
  pendingApprovals: PendingApprovalTask[];
  waitingTasks: WaitingNodeTask[];
  flowControlCommands: FlowControlCommand[];
  debugEntries: DebugMessageEntry[];
} {
  const startedAt = new Date().toISOString();
  const runId = `run_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const initialMsg =
    meta?.initialMsg ?? buildInitialMsg(flow, record, eventType, actorRole, meta);
  const flowProcessId = initialMsg.meta?.flow_process_id ?? meta?.flowProcessId ?? makeFlowProcessId();
  const scopedInitialMsg: NodeRedMessage = {
    ...initialMsg,
    meta: {
      ...(initialMsg.meta ?? {}),
      flow_process_id: flowProcessId,
    },
  };

  const entryNode =
    flow.nodes.find(
      (n) => n.type === 'trigger' || n.type === 'http_request' || n.type === 'mqtt_in'
    ) ?? flow.nodes[0];
  const walk = walkFlowFromNode(
    workspace,
    flow,
    entryNode ? entryNode.id : null,
    scopedInitialMsg,
    actorRole,
    meta?.callStack ?? [flow.id]
  );

  const boundApprovals = walk.pendingApprovals.map((task) =>
    task.runLogId ? task : { ...task, runLogId: runId, flow_process_id: task.flow_process_id ?? flowProcessId }
  );
  const boundWaits = walk.waitingTasks.map((task) =>
    task.runLogId ? task : { ...task, runLogId: runId, flow_process_id: task.flow_process_id || flowProcessId }
  );

  return {
    runLog: {
      id: runId,
      flow_process_id: flowProcessId,
      flowId: flow.id,
      flowName: flow.name,
      recordId: record.id,
      triggerEvent: eventType,
      triggeredBy: meta?.triggeredBy,
      transactionId: meta?.transactionId,
      idempotencyKey: meta?.idempotencyKey,
      deduplicatedTriggers:
        meta?.deduplicatedTriggers && meta.deduplicatedTriggers.length > 0
          ? meta.deduplicatedTriggers
          : undefined,
      status: walk.status,
      startedAt,
      completedAt: new Date().toISOString(),
      steps: walk.steps,
      httpResponse: walk.httpResponse,
      caughtException: walk.caughtException,
    },
    createdAuditRecords: walk.createdAuditRecords,
    pendingApprovals: boundApprovals,
    waitingTasks: boundWaits,
    flowControlCommands: walk.flowControlCommands,
    debugEntries: walk.debugEntries,
  };
}

export interface FlowControlRequest {
  action: FlowControlAction;
  targetMode: 'auto' | 'bound_record' | 'process_id' | 'node_transaction_id';
  targetId: string;
  flowId?: string;
  collectionId?: string;
  actorRole: RoleId;
  reason?: string;
}

export function controlFlowTransaction(
  workspace: CoreGridWorkspace,
  req: FlowControlRequest,
  depth = 0
): CoreGridWorkspace {
  if (depth > 4 || !req.targetId) return workspace;
  const now = new Date().toISOString();
  const reason =
    req.reason ||
    (req.action === 'terminate'
      ? `Terminated by ${req.actorRole}`
      : req.action === 'skip'
      ? `Skipped by ${req.actorRole}`
      : `Closed early by ${req.actorRole}`);

  const matchesTarget = (item: {
    id: string;
    flow_process_id?: string;
    flow_node_transaction_id?: string;
    recordId: string;
    collectionId: string;
    flowId: string;
  }) => {
    if (req.flowId && item.flowId !== req.flowId) return false;
    switch (req.targetMode) {
      case 'node_transaction_id':
        return item.flow_node_transaction_id === req.targetId;
      case 'process_id':
        return item.flow_process_id === req.targetId;
      case 'bound_record':
        return (
          item.recordId === req.targetId &&
          (!req.collectionId || item.collectionId === req.collectionId)
        );
      case 'auto':
      default:
        return (
          item.flow_node_transaction_id === req.targetId ||
          item.flow_process_id === req.targetId ||
          item.id === req.targetId ||
          item.recordId === req.targetId
        );
    }
  };

  const matchedWaits = (workspace.waitingTasks ?? []).filter(
    (w) => w.status === 'WAITING' && matchesTarget(w)
  );
  const matchedApprovals = (workspace.pendingApprovals ?? []).filter(
    (a) => a.status === 'PENDING' && matchesTarget(a)
  );

  let nextWs: CoreGridWorkspace = {
    ...workspace,
    waitingTasks: [...(workspace.waitingTasks ?? [])],
    pendingApprovals: [...(workspace.pendingApprovals ?? [])],
    executionLogs: [...workspace.executionLogs],
    debugLogs: [...(workspace.debugLogs ?? [])],
    records: { ...workspace.records },
  };

  if (req.action === 'terminate') {
    const terminatedRunIds = new Set<string>();
    const waitIds = new Set(matchedWaits.map((w) => w.id));
    const apprIds = new Set(matchedApprovals.map((a) => a.id));

    matchedWaits.forEach((w) => terminatedRunIds.add(w.runLogId));
    matchedApprovals.forEach((a) => terminatedRunIds.add(a.runLogId));

    nextWs.waitingTasks = (nextWs.waitingTasks ?? []).map((w) =>
      waitIds.has(w.id)
        ? {
            ...w,
            status: 'TERMINATED',
            resolvedAt: now,
            resolvedBy: req.actorRole,
            resolutionAction: 'terminate',
            resolutionNote: reason,
          }
        : w
    );
    nextWs.pendingApprovals = (nextWs.pendingApprovals ?? []).map((a) =>
      apprIds.has(a.id)
        ? {
            ...a,
            status: 'TERMINATED',
            resolvedAt: now,
            resolvedBy: req.actorRole,
            resolutionNote: reason,
          }
        : a
    );
    nextWs.executionLogs = nextWs.executionLogs.map((run) => {
      const matchRun =
        terminatedRunIds.has(run.id) ||
        (req.targetMode === 'process_id' && run.flow_process_id === req.targetId) ||
        (req.targetMode === 'auto' && run.flow_process_id === req.targetId);
      if (!matchRun) return run;
      return {
        ...run,
        status: 'TERMINATED',
        completedAt: now,
        steps: run.steps.map((s) =>
          s.status === 'WAITING'
            ? {
                ...s,
                status: 'SKIPPED',
                outputJson: {
                  ...s.outputJson,
                  controlAction: 'terminate',
                  terminatedBy: req.actorRole,
                  terminatedAt: now,
                  reason,
                },
              }
            : s
        ),
      };
    });
    return nextWs;
  }

  // 'skip' or 'close' -> complete paused gate and resume downstream nodes
  const downstreamCommands: FlowControlCommand[] = [];

  for (const waitTask of matchedWaits) {
    const newStatus: WaitingNodeTask['status'] = req.action === 'skip' ? 'SKIPPED' : 'CLOSED';
    nextWs.waitingTasks = (nextWs.waitingTasks ?? []).map((w) =>
      w.id === waitTask.id
        ? {
            ...w,
            status: newStatus,
            resolvedAt: now,
            resolvedBy: req.actorRole,
            resolutionAction: req.action,
            resolutionNote: reason,
          }
        : w
    );

    const flow = nextWs.flows.find((f) => f.id === waitTask.flowId);
    const existingRun = nextWs.executionLogs.find((r) => r.id === waitTask.runLogId);
    if (flow && existingRun) {
      const waitIdx = existingRun.steps.findIndex(
        (s) =>
          s.nodeId === waitTask.nodeId &&
          (!waitTask.flow_node_transaction_id ||
            s.flow_node_transaction_id === waitTask.flow_node_transaction_id)
      );
      const resolvedIdx =
        waitIdx >= 0 ? waitIdx : existingRun.steps.findIndex((s) => s.nodeId === waitTask.nodeId);
      const preservedSteps = resolvedIdx >= 0 ? existingRun.steps.slice(0, resolvedIdx) : [];
      const waitStep = resolvedIdx >= 0 ? existingRun.steps[resolvedIdx] : null;

      const resumedMsg: NodeRedMessage = {
        ...waitTask.pausedMsg,
        meta: {
          ...(waitTask.pausedMsg.meta ?? {}),
          flow_process_id: waitTask.flow_process_id,
          flow_node_transaction_id: waitTask.flow_node_transaction_id,
        },
        flowControl: {
          action: req.action,
          resolvedBy: req.actorRole,
          resolvedAt: now,
          reason,
        },
      };

      const resolvedStep: StepExecutionLog = {
        nodeId: waitTask.nodeId,
        nodeLabel: waitTask.nodeLabel,
        nodeType: 'wait',
        flow_node_transaction_id: waitTask.flow_node_transaction_id,
        status: req.action === 'skip' ? 'SKIPPED' : 'SUCCESS',
        startedAt: waitStep?.startedAt ?? waitTask.createdAt,
        durationMs: Math.max(1, Date.now() - new Date(waitTask.createdAt).getTime()),
        inputJson: waitStep?.inputJson ?? {},
        outputJson: {
          controlAction: req.action,
          waitUntilExpr: waitTask.waitUntilExpr,
          waitUntilIso: waitTask.waitUntilIso,
          resolvedBy: req.actorRole,
          resolvedAt: now,
          reason,
          flow_process_id: waitTask.flow_process_id,
          flow_node_transaction_id: waitTask.flow_node_transaction_id,
        },
      };

      const nextNodeId = findNextNodeId(flow, waitTask.nodeId);
      const walk = walkFlowFromNode(
        nextWs,
        flow,
        nextNodeId,
        resumedMsg,
        req.actorRole,
        [flow.id]
      );

      nextWs.records = applyMutatedRecordsToRecordsMap(
        nextWs,
        nextWs.records,
        walk.createdAuditRecords
      );
      const newBoundApprovals = walk.pendingApprovals.map((a) =>
        a.runLogId
          ? a
          : { ...a, runLogId: existingRun.id, flow_process_id: waitTask.flow_process_id }
      );
      const newBoundWaits = walk.waitingTasks.map((w) =>
        w.runLogId
          ? w
          : { ...w, runLogId: existingRun.id, flow_process_id: waitTask.flow_process_id }
      );
      nextWs.pendingApprovals = [...newBoundApprovals, ...(nextWs.pendingApprovals ?? [])];
      nextWs.waitingTasks = [...newBoundWaits, ...(nextWs.waitingTasks ?? [])];
      nextWs.debugLogs = [...walk.debugEntries, ...(nextWs.debugLogs ?? [])].slice(0, 150);
      downstreamCommands.push(...walk.flowControlCommands);

      const updatedRun: FlowRunLog = {
        ...existingRun,
        flow_process_id: existingRun.flow_process_id ?? waitTask.flow_process_id,
        status: walk.status,
        completedAt: now,
        steps: [...preservedSteps, resolvedStep, ...walk.steps],
      };
      nextWs.executionLogs = nextWs.executionLogs.map((r) =>
        r.id === existingRun.id ? updatedRun : r
      );
    }
  }

  for (const apprTask of matchedApprovals) {
    const newStatus: PendingApprovalTask['status'] = req.action === 'skip' ? 'SKIPPED' : 'CLOSED';
    nextWs.pendingApprovals = (nextWs.pendingApprovals ?? []).map((a) =>
      a.id === apprTask.id
        ? {
            ...a,
            status: newStatus,
            resolvedAt: now,
            resolvedBy: req.actorRole,
            resolutionNote: reason,
          }
        : a
    );

    const flow = nextWs.flows.find((f) => f.id === apprTask.flowId);
    const existingRun = nextWs.executionLogs.find((r) => r.id === apprTask.runLogId);
    if (flow && existingRun) {
      const resolvedProcessId =
        apprTask.flow_process_id || existingRun.flow_process_id || makeFlowProcessId();
      const waitIdx = existingRun.steps.findIndex((s) => s.nodeId === apprTask.nodeId);
      const preservedSteps = waitIdx >= 0 ? existingRun.steps.slice(0, waitIdx) : [];
      const waitStep = waitIdx >= 0 ? existingRun.steps[waitIdx] : null;
      const resumedMsg: NodeRedMessage = {
        ...apprTask.pausedMsg,
        meta: {
          ...apprTask.pausedMsg.meta,
          flow_process_id: resolvedProcessId,
        },
        flowControl: {
          action: req.action,
          resolvedBy: req.actorRole,
          resolvedAt: now,
          reason,
        },
      };

      const resolvedStep: StepExecutionLog = {
        nodeId: apprTask.nodeId,
        nodeLabel: apprTask.nodeLabel,
        nodeType: 'approval_wait',
        flow_node_transaction_id: apprTask.flow_node_transaction_id,
        status: req.action === 'skip' ? 'SKIPPED' : 'SUCCESS',
        startedAt: waitStep?.startedAt ?? apprTask.createdAt,
        durationMs: Math.max(1, Date.now() - new Date(apprTask.createdAt).getTime()),
        inputJson: waitStep?.inputJson ?? {},
        outputJson: {
          controlAction: req.action,
          resolvedBy: req.actorRole,
          resolvedAt: now,
          reason,
          flow_process_id: resolvedProcessId,
          flow_node_transaction_id: apprTask.flow_node_transaction_id,
        },
      };

      const nextNodeId =
        findNextNodeId(flow, apprTask.nodeId, 'Approved') ?? findNextNodeId(flow, apprTask.nodeId);
      const walk = walkFlowFromNode(
        nextWs,
        flow,
        nextNodeId,
        resumedMsg,
        req.actorRole,
        [flow.id]
      );

      nextWs.records = applyMutatedRecordsToRecordsMap(
        nextWs,
        nextWs.records,
        walk.createdAuditRecords
      );
      const newBoundApprovals = walk.pendingApprovals.map((a) =>
        a.runLogId
          ? a
          : { ...a, runLogId: existingRun.id, flow_process_id: resolvedProcessId }
      );
      const newBoundWaits = walk.waitingTasks.map((w) =>
        w.runLogId
          ? w
          : { ...w, runLogId: existingRun.id, flow_process_id: resolvedProcessId }
      );
      nextWs.pendingApprovals = [...newBoundApprovals, ...(nextWs.pendingApprovals ?? [])];
      nextWs.waitingTasks = [...newBoundWaits, ...(nextWs.waitingTasks ?? [])];
      nextWs.debugLogs = [...walk.debugEntries, ...(nextWs.debugLogs ?? [])].slice(0, 150);
      downstreamCommands.push(...walk.flowControlCommands);

      const updatedRun: FlowRunLog = {
        ...existingRun,
        status: walk.status,
        completedAt: now,
        steps: [...preservedSteps, resolvedStep, ...walk.steps],
      };
      nextWs.executionLogs = nextWs.executionLogs.map((r) =>
        r.id === existingRun.id ? updatedRun : r
      );
    }
  }

  for (const cmd of downstreamCommands) {
    nextWs = controlFlowTransaction(
      nextWs,
      {
        action: cmd.action,
        targetMode: cmd.targetMode === 'record_id' ? 'bound_record' : cmd.targetMode,
        targetId: cmd.targetId,
        actorRole: req.actorRole,
        reason: cmd.reason,
      },
      depth + 1
    );
  }

  return nextWs;
}

export function applyFlowControlCommands(
  workspace: CoreGridWorkspace,
  commands: FlowControlCommand[],
  actorRole: RoleId
): CoreGridWorkspace {
  let nextWs = workspace;
  for (const cmd of commands) {
    if (!cmd.targetId) continue;
    nextWs = controlFlowTransaction(nextWs, {
      action: cmd.action,
      targetMode: cmd.targetMode === 'record_id' ? 'bound_record' : cmd.targetMode,
      targetId: cmd.targetId,
      actorRole,
      reason: cmd.reason,
    });
  }
  return nextWs;
}

export function resolveApprovalTask(
  workspace: CoreGridWorkspace,
  taskId: string,
  decision: 'APPROVED' | 'REJECTED',
  actorRole: RoleId,
  note?: string
): CoreGridWorkspace {
  const task = (workspace.pendingApprovals ?? []).find(
    (t) => t.id === taskId && t.status === 'PENDING'
  );
  if (!task) return workspace;

  const now = new Date().toISOString();
  const branch: FlowBranchLabel = decision === 'APPROVED' ? 'Approved' : 'Rejected';
  const targetStatusValue =
    decision === 'APPROVED' ? task.approveStatusValue : task.rejectStatusValue;

  // Update bound record watchField if record still exists
  let nextRecords = { ...workspace.records };
  if (task.watchField && targetStatusValue) {
    const colRows = nextRecords[task.collectionId] ?? [];
    nextRecords = {
      ...nextRecords,
      [task.collectionId]: colRows.map((r) =>
        r.id === task.recordId ? { ...r, [task.watchField]: targetStatusValue } : r
      ),
    };
  }

  const updatedTask: PendingApprovalTask = {
    ...task,
    status: decision,
    resolvedAt: now,
    resolvedBy: actorRole,
    resolutionNote: note,
  };

  let nextApprovals = (workspace.pendingApprovals ?? []).map((t) =>
    t.id === taskId ? updatedTask : t
  );
  let nextWaits = [...(workspace.waitingTasks ?? [])];
  let nextDebugLogs = [...(workspace.debugLogs ?? [])];
  let nextLogs = [...workspace.executionLogs];
  let pendingCommands: FlowControlCommand[] = [];

  const flow = workspace.flows.find((f) => f.id === task.flowId);
  const existingRun = workspace.executionLogs.find((r) => r.id === task.runLogId);

  if (flow && existingRun) {
    const waitIdx = existingRun.steps.findIndex((s) => s.nodeId === task.nodeId);
    const preservedSteps = waitIdx >= 0 ? existingRun.steps.slice(0, waitIdx) : [];
    const waitStep = waitIdx >= 0 ? existingRun.steps[waitIdx] : null;
    const flowProcessId = task.flow_process_id ?? existingRun.flow_process_id ?? makeFlowProcessId();

    const resumedMsg: NodeRedMessage = {
      ...task.pausedMsg,
      meta: {
        ...(task.pausedMsg.meta ?? {}),
        flow_process_id: flowProcessId,
        flow_node_transaction_id: task.flow_node_transaction_id,
      },
      payload:
        task.watchField && targetStatusValue && typeof task.pausedMsg.payload === 'object' && task.pausedMsg.payload !== null
          ? { ...(task.pausedMsg.payload as Record<string, unknown>), [task.watchField]: targetStatusValue }
          : task.pausedMsg.payload,
      approval: {
        decision,
        resolvedBy: actorRole,
        resolvedAt: now,
        note: note ?? '',
      },
    };

    const resolvedStep: StepExecutionLog = {
      nodeId: task.nodeId,
      nodeLabel: task.nodeLabel,
      nodeType: 'approval_wait',
      flow_node_transaction_id: task.flow_node_transaction_id,
      status: 'SUCCESS',
      startedAt: waitStep?.startedAt ?? task.createdAt,
      durationMs: Math.max(1, Date.now() - new Date(task.createdAt).getTime()),
      inputJson: waitStep?.inputJson ?? {},
      outputJson: {
        decision,
        branch,
        resolvedBy: actorRole,
        resolvedAt: now,
        note: note || undefined,
        flow_process_id: flowProcessId,
        flow_node_transaction_id: task.flow_node_transaction_id,
      },
    };

    const nextNodeId = findNextNodeId(flow, task.nodeId, branch);
    const walk = walkFlowFromNode(
      { ...workspace, records: nextRecords },
      flow,
      nextNodeId,
      resumedMsg,
      actorRole,
      [flow.id]
    );

    nextRecords = applyMutatedRecordsToRecordsMap(workspace, nextRecords, walk.createdAuditRecords);
    const newBoundApprovals = walk.pendingApprovals.map((a) =>
      a.runLogId ? a : { ...a, runLogId: existingRun.id, flow_process_id: flowProcessId }
    );
    const newBoundWaits = walk.waitingTasks.map((w) =>
      w.runLogId ? w : { ...w, runLogId: existingRun.id, flow_process_id: flowProcessId }
    );
    nextApprovals = [...newBoundApprovals, ...nextApprovals];
    nextWaits = [...newBoundWaits, ...nextWaits];
    nextDebugLogs = [...walk.debugEntries, ...nextDebugLogs].slice(0, 150);
    pendingCommands = walk.flowControlCommands;

    const updatedRun: FlowRunLog = {
      ...existingRun,
      flow_process_id: flowProcessId,
      status: walk.status,
      completedAt: now,
      steps: [...preservedSteps, resolvedStep, ...walk.steps],
    };
    nextLogs = nextLogs.map((r) => (r.id === existingRun.id ? updatedRun : r));
  }

  const resolvedWs: CoreGridWorkspace = {
    ...workspace,
    records: nextRecords,
    executionLogs: nextLogs,
    pendingApprovals: nextApprovals,
    waitingTasks: nextWaits,
    debugLogs: nextDebugLogs,
  };
  return pendingCommands.length > 0
    ? applyFlowControlCommands(resolvedWs, pendingCommands, actorRole)
    : resolvedWs;
}

export function replayFlowFromFailedStep(
  workspace: CoreGridWorkspace,
  runLogId: string,
  editedStepInput: Record<string, unknown>,
  actorRole: RoleId
): CoreGridWorkspace {
  const existingRun = workspace.executionLogs.find((r) => r.id === runLogId);
  if (!existingRun) return workspace;

  const flow = workspace.flows.find((f) => f.id === existingRun.flowId);
  if (!flow) return workspace;

  const failedIndex = existingRun.steps.findIndex((s) => s.status === 'FAILED');
  if (failedIndex === -1) return workspace;

  const preservedSteps = existingRun.steps.slice(0, failedIndex);
  const failedStep = existingRun.steps[failedIndex];
  const failedNode = flow.nodes.find((n) => n.id === failedStep.nodeId);
  if (!failedNode) return workspace;

  let workingPayload: Record<string, unknown> = {};
  for (const s of preservedSteps) {
    if (s.nodeType === 'trigger') {
      const { _msgid: _id, topic: _tp, payload: innerPayload, ...rest } = s.outputJson;
      workingPayload = {
        ...workingPayload,
        ...rest,
        ...(innerPayload && typeof innerPayload === 'object' ? (innerPayload as Record<string, unknown>) : {}),
      };
    } else if (s.nodeType === 'rule_eval') {
      const { matchedRule: _mr, matchedRules: _mrs, aggregates: _ag, appliedOutputs: _ao, ...rest } = s.outputJson;
      workingPayload = { ...workingPayload, ...rest };
    } else if (s.nodeType === 'transform' && s.outputJson.targetPath === undefined) {
      workingPayload = { ...workingPayload, ...s.outputJson };
    }
  }
  if (editedStepInput.payload && typeof editedStepInput.payload === 'object') {
    workingPayload = {
      ...workingPayload,
      ...(editedStepInput.payload as Record<string, unknown>),
    };
  }

  const flowProcessId = existingRun.flow_process_id ?? makeFlowProcessId();
  const resumedMsg = buildInitialMsg(
    flow,
    { id: existingRun.recordId, ...workingPayload },
    existingRun.triggerEvent,
    actorRole,
    { flowProcessId }
  );
  if (typeof editedStepInput.topic === 'string' && editedStepInput.topic) {
    resumedMsg.topic = editedStepInput.topic;
  }

  const walk = walkFlowFromNode(
    workspace,
    flow,
    failedNode.id,
    resumedMsg,
    actorRole,
    [flow.id],
    editedStepInput
  );

  const nextRecords = applyMutatedRecordsToRecordsMap(
    workspace,
    workspace.records,
    walk.createdAuditRecords
  );
  const boundApprovals = walk.pendingApprovals.map((a) =>
    a.runLogId ? a : { ...a, runLogId: existingRun.id, flow_process_id: flowProcessId }
  );
  const boundWaits = walk.waitingTasks.map((w) =>
    w.runLogId ? w : { ...w, runLogId: existingRun.id, flow_process_id: flowProcessId }
  );

  const updatedRun: FlowRunLog = {
    ...existingRun,
    flow_process_id: flowProcessId,
    status: walk.status,
    completedAt: new Date().toISOString(),
    steps: [...preservedSteps, ...walk.steps],
  };

  const replayedWs: CoreGridWorkspace = {
    ...workspace,
    records: nextRecords,
    executionLogs: workspace.executionLogs.map((r) => (r.id === runLogId ? updatedRun : r)),
    pendingApprovals: [...boundApprovals, ...(workspace.pendingApprovals ?? [])],
    waitingTasks: [...boundWaits, ...(workspace.waitingTasks ?? [])],
    debugLogs: [...walk.debugEntries, ...(workspace.debugLogs ?? [])].slice(0, 150),
  };
  return walk.flowControlCommands.length > 0
    ? applyFlowControlCommands(replayedWs, walk.flowControlCommands, actorRole)
    : replayedWs;
}

function applyStagedRuleMutations(
  workspace: CoreGridWorkspace,
  mutations: RuleMutateRequest[]
): CoreGridWorkspace {
  if (mutations.length === 0) return workspace;
  const nextRecords = { ...workspace.records };

  for (const mut of mutations) {
    if (!workspace.collections.some((c) => c.id === mut.targetCollectionId)) continue;
    const list = nextRecords[mut.targetCollectionId] ?? [];
    if (mut.operation === 'update' && mut.matchField && mut.matchValue !== undefined) {
      nextRecords[mut.targetCollectionId] = list.map((rec) => {
        if (String(rec[mut.matchField!] ?? '').toLowerCase() === String(mut.matchValue).toLowerCase()) {
          return { ...rec, [mut.targetField]: mut.value };
        }
        return rec;
      });
    } else if (mut.operation === 'create') {
      const created: CoreGridRecord = {
        id: `${mut.targetCollectionId.slice(0, 3)}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        [mut.targetField]: mut.value,
      };
      nextRecords[mut.targetCollectionId] = [created, ...list];
    }
  }

  return {
    ...workspace,
    records: nextRecords,
  };
}

function executeAtomicSaveTransaction(
  workspace: CoreGridWorkspace,
  collectionId: string,
  event: 'onCreate' | 'onUpdate',
  rawOrMergedPayload: Record<string, unknown>,
  recordId: string,
  actorRole: RoleId
): {
  workspace: CoreGridWorkspace;
  record: CoreGridRecord;
  triggeredRuns: FlowRunLog[];
  aborted: boolean;
  error?: string;
} {
  const txId = `tx_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  let workingPayload = { ...rawOrMergedPayload, id: recordId };

  const matchedTablesMeta: Array<{
    tableId: string;
    tableName: string;
    matchedRuleIds: string[];
  }> = [];
  const allMutateRequests: RuleMutateRequest[] = [];
  const allFlowRequests: RuleFlowRequest[] = [];
  const allControlFlowRequests: RuleControlFlowRequest[] = [];

  const evalPhases: Array<'beforeSave' | 'onCreate' | 'onUpdate'> = ['beforeSave', event];

  for (const phase of evalPhases) {
    const tables = workspace.decisionTables.filter(
      (dt) => dt.collectionId === collectionId && dt.hookEvent === phase
    );
    for (const table of tables) {
      const res = evaluateDecisionTable(table, workingPayload, workspace, actorRole);
      if (res.rejectedMessage) {
        return {
          workspace,
          record: workingPayload as CoreGridRecord,
          triggeredRuns: [],
          aborted: true,
          error: res.rejectedMessage,
        };
      }
      if (res.matchedRuleIds.length > 0) {
        const typed = coerceTypedOutputs(workspace, collectionId, res.outputs);
        workingPayload = { ...workingPayload, ...typed };
        matchedTablesMeta.push({
          tableId: table.id,
          tableName: table.name,
          matchedRuleIds: res.matchedRuleIds,
        });
      }
      if (res.mutateRequests.length > 0) {
        allMutateRequests.push(...res.mutateRequests);
      }
      if (res.flowRequests.length > 0) {
        allFlowRequests.push(...res.flowRequests);
      }
      if (res.controlFlowRequests.length > 0) {
        allControlFlowRequests.push(...res.controlFlowRequests);
      }
    }
  }

  const finalRecord: CoreGridRecord = { ...workingPayload, id: recordId };

  const existingCollectionRows = workspace.records[collectionId] ?? [];
  const nextPrimaryRows =
    event === 'onCreate'
      ? [finalRecord, ...existingCollectionRows]
      : existingCollectionRows.map((r) => (r.id === recordId ? finalRecord : r));

  let nextWorkspace: CoreGridWorkspace = {
    ...workspace,
    records: {
      ...workspace.records,
      [collectionId]: nextPrimaryRows,
    },
  };
  nextWorkspace = applyStagedRuleMutations(nextWorkspace, allMutateRequests);

  for (const ctrlReq of allControlFlowRequests) {
    nextWorkspace = controlFlowTransaction(nextWorkspace, {
      action: ctrlReq.action,
      targetMode: ctrlReq.targetMode,
      targetId: ctrlReq.targetId,
      flowId: ctrlReq.flowId,
      collectionId: ctrlReq.targetMode === 'bound_record' ? collectionId : undefined,
      actorRole,
      reason: ctrlReq.note,
    });
  }

  const flowQueue = buildIdempotentFlowDispatchQueue(
    nextWorkspace,
    collectionId,
    event,
    matchedTablesMeta,
    allFlowRequests
  );

  const triggeredRuns: FlowRunLog[] = [];
  const newApprovals: PendingApprovalTask[] = [];
  const newWaits: WaitingNodeTask[] = [];
  const newFlowCommands: FlowControlCommand[] = [];
  const newDebugLogs: DebugMessageEntry[] = [];
  const executedIdempotencyKeys = new Set<string>(
    nextWorkspace.executionLogs.map((l) => l.idempotencyKey).filter((k): k is string => Boolean(k))
  );

  for (const queued of flowQueue) {
    const idempotencyKey = `${queued.flow.id}:${recordId}:${txId}`;
    if (executedIdempotencyKeys.has(idempotencyKey)) {
      continue;
    }
    executedIdempotencyKeys.add(idempotencyKey);

    const matchingExtra = allFlowRequests.find((r) => r.flowId === queued.flow.id)?.extraPayload;
    const {
      runLog,
      createdAuditRecords,
      pendingApprovals,
      waitingTasks,
      flowControlCommands,
      debugEntries,
    } = executeFlowPipeline(
      nextWorkspace,
      queued.flow,
      finalRecord,
      queued.primaryTriggerEvent,
      actorRole,
      {
        transactionId: txId,
        idempotencyKey,
        triggeredBy: queued.primaryTriggeredBy,
        deduplicatedTriggers: queued.suppressedTriggers,
        extraPayload: matchingExtra,
      }
    );
    triggeredRuns.push(runLog);
    newApprovals.push(...pendingApprovals);
    newWaits.push(...waitingTasks);
    newFlowCommands.push(...flowControlCommands);
    newDebugLogs.push(...debugEntries);

    nextWorkspace = {
      ...nextWorkspace,
      records: applyMutatedRecordsToRecordsMap(nextWorkspace, nextWorkspace.records, createdAuditRecords),
    };
  }

  if (triggeredRuns.length > 0 || newApprovals.length > 0 || newWaits.length > 0 || newDebugLogs.length > 0) {
    nextWorkspace = {
      ...nextWorkspace,
      executionLogs: [...triggeredRuns, ...nextWorkspace.executionLogs],
      pendingApprovals: [...newApprovals, ...(nextWorkspace.pendingApprovals ?? [])],
      waitingTasks: [...newWaits, ...(nextWorkspace.waitingTasks ?? [])],
      debugLogs: [...newDebugLogs, ...(nextWorkspace.debugLogs ?? [])].slice(0, 150),
    };
  }

  if (newFlowCommands.length > 0) {
    nextWorkspace = applyFlowControlCommands(nextWorkspace, newFlowCommands, actorRole);
  }

  return {
    workspace: nextWorkspace,
    record: finalRecord,
    triggeredRuns,
    aborted: false,
  };
}

export function createCollectionRecord(
  workspace: CoreGridWorkspace,
  collectionId: string,
  rawPayload: Record<string, unknown>,
  actorRole: RoleId
): {
  workspace: CoreGridWorkspace;
  createdRecord: CoreGridRecord;
  triggeredRuns: FlowRunLog[];
  aborted?: boolean;
  error?: string;
} {
  const preparedPayload = applyDefaultsAndCoerce(
    workspace,
    collectionId,
    rawPayload,
    true,
    actorRole
  );
  const newId = `${collectionId.slice(0, 3)}_${Date.now()}_${Math.floor(Math.random() * 100)}`;
  const txRes = executeAtomicSaveTransaction(
    workspace,
    collectionId,
    'onCreate',
    preparedPayload,
    newId,
    actorRole
  );
  return {
    workspace: txRes.workspace,
    createdRecord: txRes.record,
    triggeredRuns: txRes.triggeredRuns,
    aborted: txRes.aborted,
    error: txRes.error,
  };
}

export function updateCollectionRecordSafe(
  workspace: CoreGridWorkspace,
  collectionId: string,
  recordId: string,
  patch: Record<string, unknown>,
  actorRole: RoleId
): {
  workspace: CoreGridWorkspace;
  updatedRecord?: CoreGridRecord;
  triggeredRuns: FlowRunLog[];
  aborted: boolean;
  error?: string;
} {
  const existing = (workspace.records[collectionId] ?? []).find((r) => r.id === recordId);
  if (!existing) {
    return { workspace, triggeredRuns: [], aborted: false };
  }
  const merged = applyDefaultsAndCoerce(
    workspace,
    collectionId,
    { ...existing, ...patch },
    false,
    actorRole
  );
  const txRes = executeAtomicSaveTransaction(
    workspace,
    collectionId,
    'onUpdate',
    merged,
    recordId,
    actorRole
  );
  if (txRes.aborted) {
    return {
      workspace: txRes.workspace,
      updatedRecord: undefined,
      triggeredRuns: txRes.triggeredRuns,
      aborted: true,
      error: txRes.error,
    };
  }

  // Auto-resume any PENDING approval_wait gates watching this record's status/field
  let finalWs = txRes.workspace;
  const pendingForRecord = (finalWs.pendingApprovals ?? []).filter(
    (t) =>
      t.status === 'PENDING' &&
      t.collectionId === collectionId &&
      t.recordId === recordId &&
      t.waitMode !== 'manual_only'
  );
  for (const task of pendingForRecord) {
    const fieldVal = String(txRes.record[task.watchField] ?? '').trim().toLowerCase();
    if (task.approveStatusValue && fieldVal === task.approveStatusValue.trim().toLowerCase()) {
      finalWs = resolveApprovalTask(
        finalWs,
        task.id,
        'APPROVED',
        actorRole,
        `Auto-resumed: ${task.watchField} changed to "${String(txRes.record[task.watchField])}".`
      );
    } else if (task.rejectStatusValue && fieldVal === task.rejectStatusValue.trim().toLowerCase()) {
      finalWs = resolveApprovalTask(
        finalWs,
        task.id,
        'REJECTED',
        actorRole,
        `Auto-resumed: ${task.watchField} changed to "${String(txRes.record[task.watchField])}".`
      );
    }
  }

  return {
    workspace: finalWs,
    updatedRecord: txRes.record,
    triggeredRuns: txRes.triggeredRuns,
    aborted: false,
  };
}

export function updateCollectionRecord(
  workspace: CoreGridWorkspace,
  collectionId: string,
  recordId: string,
  patch: Record<string, unknown>,
  actorRole: RoleId
): CoreGridWorkspace {
  return updateCollectionRecordSafe(workspace, collectionId, recordId, patch, actorRole).workspace;
}

export function deleteCollectionRecord(
  workspace: CoreGridWorkspace,
  collectionId: string,
  recordId: string,
  actorRole: RoleId = 'Admin'
): CoreGridWorkspace {
  const existing = (workspace.records[collectionId] ?? []).find((r) => r.id === recordId);
  if (!existing) return workspace;

  const txId = `tx_del_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const matchedTablesMeta: Array<{
    tableId: string;
    tableName: string;
    matchedRuleIds: string[];
  }> = [];
  const allMutateRequests: RuleMutateRequest[] = [];
  const allFlowRequests: RuleFlowRequest[] = [];
  const allControlFlowRequests: RuleControlFlowRequest[] = [];

  const deleteTables = workspace.decisionTables.filter(
    (dt) => dt.collectionId === collectionId && dt.hookEvent === 'onDelete'
  );
  for (const table of deleteTables) {
    const res = evaluateDecisionTable(table, existing, workspace, actorRole);
    if (res.rejectedMessage) {
      return workspace;
    }
    if (res.matchedRuleIds.length > 0) {
      matchedTablesMeta.push({
        tableId: table.id,
        tableName: table.name,
        matchedRuleIds: res.matchedRuleIds,
      });
    }
    allMutateRequests.push(...res.mutateRequests);
    allFlowRequests.push(...res.flowRequests);
    allControlFlowRequests.push(...res.controlFlowRequests);
  }

  let nextWorkspace: CoreGridWorkspace = {
    ...workspace,
    records: {
      ...workspace.records,
      [collectionId]: (workspace.records[collectionId] ?? []).filter((r) => r.id !== recordId),
    },
  };
  nextWorkspace = applyStagedRuleMutations(nextWorkspace, allMutateRequests);

  for (const ctrlReq of allControlFlowRequests) {
    nextWorkspace = controlFlowTransaction(nextWorkspace, {
      action: ctrlReq.action,
      targetMode: ctrlReq.targetMode,
      targetId: ctrlReq.targetId,
      flowId: ctrlReq.flowId,
      collectionId: ctrlReq.targetMode === 'bound_record' ? collectionId : undefined,
      actorRole,
      reason: ctrlReq.note,
    });
  }

  const flowQueue = buildIdempotentFlowDispatchQueue(
    nextWorkspace,
    collectionId,
    'onDelete',
    matchedTablesMeta,
    allFlowRequests
  );
  const triggeredRuns: FlowRunLog[] = [];
  const newApprovals: PendingApprovalTask[] = [];
  const newWaits: WaitingNodeTask[] = [];
  const newFlowCommands: FlowControlCommand[] = [];
  const newDebugLogs: DebugMessageEntry[] = [];

  for (const queued of flowQueue) {
    const idempotencyKey = `${queued.flow.id}:${recordId}:${txId}`;
    const matchingExtra = allFlowRequests.find((r) => r.flowId === queued.flow.id)?.extraPayload;
    const {
      runLog,
      createdAuditRecords,
      pendingApprovals,
      waitingTasks,
      flowControlCommands,
      debugEntries,
    } = executeFlowPipeline(
      nextWorkspace,
      queued.flow,
      existing,
      queued.primaryTriggerEvent,
      actorRole,
      {
        transactionId: txId,
        idempotencyKey,
        triggeredBy: queued.primaryTriggeredBy,
        deduplicatedTriggers: queued.suppressedTriggers,
        extraPayload: matchingExtra,
      }
    );
    triggeredRuns.push(runLog);
    newApprovals.push(...pendingApprovals);
    newWaits.push(...waitingTasks);
    newFlowCommands.push(...flowControlCommands);
    newDebugLogs.push(...debugEntries);
    nextWorkspace = {
      ...nextWorkspace,
      records: applyMutatedRecordsToRecordsMap(nextWorkspace, nextWorkspace.records, createdAuditRecords),
    };
  }

  if (triggeredRuns.length > 0 || newApprovals.length > 0 || newWaits.length > 0 || newDebugLogs.length > 0) {
    nextWorkspace = {
      ...nextWorkspace,
      executionLogs: [...triggeredRuns, ...nextWorkspace.executionLogs],
      pendingApprovals: [...newApprovals, ...(nextWorkspace.pendingApprovals ?? [])],
      waitingTasks: [...newWaits, ...(nextWorkspace.waitingTasks ?? [])],
      debugLogs: [...newDebugLogs, ...(nextWorkspace.debugLogs ?? [])].slice(0, 150),
    };
  }

  if (newFlowCommands.length > 0) {
    nextWorkspace = applyFlowControlCommands(nextWorkspace, newFlowCommands, actorRole);
  }

  return nextWorkspace;
}

export function resolveRelationLabel(
  workspace: CoreGridWorkspace,
  collectionId: string,
  fieldName: string,
  value: unknown
): string {
  if (value === null || value === undefined || value === '') return '—';
  const collection = workspace.collections.find((c) => c.id === collectionId);
  const field = collection?.fields.find((f) => f.name === fieldName);
  if (field?.type === 'relation' && field.relationCollectionId) {
    const targetRecords = workspace.records[field.relationCollectionId] ?? [];
    const target = targetRecords.find((r) => r.id === String(value));
    if (target) {
      const displayKey = field.relationDisplayField ?? 'name';
      return String(target[displayKey] ?? target.id);
    }
  }
  return String(value);
}

export function validateAndNormalizeWorkspace(
  input: unknown,
  preserveId?: string
): { valid: true; workspace: CoreGridWorkspace } | { valid: false; error: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, error: 'Root schema must be a YAML/JSON object.' };
  }
  const obj = input as Record<string, unknown>;
  if (!Array.isArray(obj.collections)) {
    return { valid: false, error: 'Missing required "collections" array.' };
  }
  if (!Array.isArray(obj.pages)) {
    return { valid: false, error: 'Missing required "pages" array.' };
  }

  for (let i = 0; i < obj.collections.length; i++) {
    const col = obj.collections[i] as Record<string, unknown>;
    if (!col || typeof col.id !== 'string' || !Array.isArray(col.fields)) {
      return {
        valid: false,
        error: `Collection at index ${i} must have a string "id" and a "fields" array.`,
      };
    }
  }

  const normalized: CoreGridWorkspace = {
    id: preserveId ?? (typeof obj.id === 'string' && obj.id ? obj.id : `ws_${Date.now()}`),
    name: typeof obj.name === 'string' && obj.name ? obj.name : 'Imported Workspace',
    description: typeof obj.description === 'string' ? obj.description : '',
    collections: obj.collections as CoreGridWorkspace['collections'],
    records:
      obj.records && typeof obj.records === 'object' && !Array.isArray(obj.records)
        ? (obj.records as CoreGridWorkspace['records'])
        : {},
    pages: obj.pages as CoreGridWorkspace['pages'],
    decisionTables: Array.isArray(obj.decisionTables)
      ? (obj.decisionTables as CoreGridWorkspace['decisionTables'])
      : [],
    flows: Array.isArray(obj.flows) ? (obj.flows as CoreGridWorkspace['flows']) : [],
    executionLogs: Array.isArray(obj.executionLogs)
      ? (obj.executionLogs as CoreGridWorkspace['executionLogs'])
      : [],
    pendingApprovals: Array.isArray(obj.pendingApprovals)
      ? (obj.pendingApprovals as CoreGridWorkspace['pendingApprovals'])
      : [],
    waitingTasks: Array.isArray(obj.waitingTasks)
      ? (obj.waitingTasks as CoreGridWorkspace['waitingTasks'])
      : [],
    debugLogs: Array.isArray(obj.debugLogs)
      ? (obj.debugLogs as CoreGridWorkspace['debugLogs'])
      : [],
    roles: Array.isArray(obj.roles) && obj.roles.length > 0
      ? (obj.roles as CoreGridWorkspace['roles'])
      : DEFAULT_ROLES,
    orgGroups: Array.isArray(obj.orgGroups)
      ? (obj.orgGroups as CoreGridWorkspace['orgGroups'])
      : [],
    positions: Array.isArray(obj.positions)
      ? (obj.positions as CoreGridWorkspace['positions'])
      : [],
    orgMembers: Array.isArray(obj.orgMembers)
      ? (obj.orgMembers as CoreGridWorkspace['orgMembers'])
      : [],
    roleMappings: Array.isArray(obj.roleMappings)
      ? (obj.roleMappings as CoreGridWorkspace['roleMappings'])
      : [],
    aclPolicies: Array.isArray(obj.aclPolicies)
      ? (obj.aclPolicies as CoreGridWorkspace['aclPolicies'])
      : [],
    integrationConfigs: Array.isArray(obj.integrationConfigs)
      ? (obj.integrationConfigs as CoreGridWorkspace['integrationConfigs'])
      : [],
    appTheme:
      obj.appTheme && typeof obj.appTheme === 'object' && !Array.isArray(obj.appTheme)
        ? (obj.appTheme as CoreGridWorkspace['appTheme'])
        : undefined,
    reusableBlocks: Array.isArray(obj.reusableBlocks)
      ? (obj.reusableBlocks as CoreGridWorkspace['reusableBlocks'])
      : undefined,
    acl:
      obj.acl && typeof obj.acl === 'object' && !Array.isArray(obj.acl)
        ? {
            Admin: (obj.acl as CoreGridWorkspace['acl']).Admin ?? {},
            Manager: (obj.acl as CoreGridWorkspace['acl']).Manager ?? {},
            Staff: (obj.acl as CoreGridWorkspace['acl']).Staff ?? {},
            ...(obj.acl as CoreGridWorkspace['acl']),
          }
        : { Admin: {}, Manager: {}, Staff: {} },
  };

  return { valid: true, workspace: normalized };
}
