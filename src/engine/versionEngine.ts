import {
  CommitDiffItem,
  CommitType,
  CoreGridWorkspace,
  VersioningSettings,
  WorkspaceCommit,
} from '../types/coregrid';

export const DEFAULT_VERSIONING_SETTINGS: VersioningSettings = {
  autoCommitEnabled: true,
  promptAfterChanges: 1,
  promptAfterSeconds: 30,
  autoCommitAfterChanges: 12,
  autoCommitIdleSeconds: 90,
};

export function generateShortHash(): string {
  const bytes = new Uint8Array(4);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 4; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 7);
}

export function cloneCleanSnapshot(ws: CoreGridWorkspace): CoreGridWorkspace {
  const cloned = JSON.parse(JSON.stringify(ws)) as CoreGridWorkspace;
  return {
    ...cloned,
    executionLogs: [],
    debugLogs: [],
    pendingApprovals: [],
    waitingTasks: [],
  };
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(',')}}`;
}

function diffById<T extends { id: string }>(
  baseList: T[] | undefined,
  currList: T[] | undefined,
  section: CommitDiffItem['section'],
  getName: (item: T) => string,
  countSubChanges?: (a: T, b: T) => number
): { count: number; items: CommitDiffItem[] } {
  const base = baseList ?? [];
  const curr = currList ?? [];
  const baseMap = new Map(base.map((item) => [item.id, item]));
  const currMap = new Map(curr.map((item) => [item.id, item]));
  const items: CommitDiffItem[] = [];
  let count = 0;

  for (const item of curr) {
    const prev = baseMap.get(item.id);
    if (!prev) {
      count += 1;
      items.push({
        section,
        action: 'added',
        target: getName(item),
        detail: `Added ${getName(item)}`,
      });
    } else if (stableStringify(prev) !== stableStringify(item)) {
      const subCount = countSubChanges ? Math.max(1, countSubChanges(prev, item)) : 1;
      count += subCount;
      items.push({
        section,
        action: 'modified',
        target: getName(item),
        detail:
          subCount > 1
            ? `Modified ${getName(item)} (${subCount} sub-changes)`
            : `Modified ${getName(item)}`,
      });
    }
  }

  for (const prev of base) {
    if (!currMap.has(prev.id)) {
      count += 1;
      items.push({
        section,
        action: 'removed',
        target: getName(prev),
        detail: `Removed ${getName(prev)}`,
      });
    }
  }

  return { count, items };
}

function countArrayItemDelta<T>(
  prevArr: T[] | undefined,
  nextArr: T[] | undefined,
  keyFn: (item: T) => string
): number {
  const a = prevArr ?? [];
  const b = nextArr ?? [];
  const aMap = new Map(a.map((x) => [keyFn(x), x]));
  const bMap = new Map(b.map((x) => [keyFn(x), x]));
  let changes = 0;
  for (const [k, item] of bMap.entries()) {
    const old = aMap.get(k);
    if (!old || stableStringify(old) !== stableStringify(item)) {
      changes += 1;
    }
  }
  for (const k of aMap.keys()) {
    if (!bMap.has(k)) changes += 1;
  }
  return changes;
}

export function computeWorkspaceDiff(
  base: CoreGridWorkspace,
  current: CoreGridWorkspace
): { changeCount: number; items: CommitDiffItem[] } {
  const items: CommitDiffItem[] = [];
  let changeCount = 0;

  if (base.name !== current.name || base.description !== current.description) {
    changeCount += 1;
    items.push({
      section: 'Workspace',
      action: 'modified',
      target: current.name,
      detail: 'Updated workspace name or description',
    });
  }

  // Collections & fields
  const colDiff = diffById(
    base.collections,
    current.collections,
    'Collections',
    (c) => c.name || c.id,
    (a, b) => {
      const fieldDelta = countArrayItemDelta(a.fields, b.fields, (f) => f.name);
      const metaChanged =
        a.name !== b.name || a.displayField !== b.displayField || a.description !== b.description
          ? 1
          : 0;
      return fieldDelta + metaChanged;
    }
  );
  changeCount += colDiff.count;
  items.push(...colDiff.items);

  // Pages & blocks
  const pageDiff = diffById(
    base.pages,
    current.pages,
    'Pages',
    (p) => p.title || p.id,
    (a, b) => {
      const blockDelta = countArrayItemDelta(a.blocks, b.blocks, (blk) => blk.id);
      const metaChanged = a.title !== b.title || a.icon !== b.icon ? 1 : 0;
      return blockDelta + metaChanged;
    }
  );
  changeCount += pageDiff.count;
  items.push(...pageDiff.items);

  // Reusable Blocks
  const blockDiff = diffById(
    base.reusableBlocks,
    current.reusableBlocks,
    'Blocks',
    (b) => b.name || b.id
  );
  changeCount += blockDiff.count;
  items.push(...blockDiff.items);

  // App Theme & CSS
  if (stableStringify(base.appTheme ?? null) !== stableStringify(current.appTheme ?? null)) {
    changeCount += 1;
    items.push({
      section: 'Theme',
      action: 'modified',
      target: 'App Theme & CSS',
      detail: 'Updated App Runtime theme tokens or custom CSS',
    });
  }

  // Decision Tables / Rules
  const ruleDiff = diffById(
    base.decisionTables,
    current.decisionTables,
    'Rules',
    (t) => t.name || t.id,
    (a, b) => {
      const rowDelta = countArrayItemDelta(a.rules, b.rules, (r) => r.id);
      const aggDelta = countArrayItemDelta(a.aggregates, b.aggregates, (ag) => ag.id);
      const metaChanged =
        a.name !== b.name ||
        a.collectionId !== b.collectionId ||
        a.hookEvent !== b.hookEvent ||
        a.hitPolicy !== b.hitPolicy
          ? 1
          : 0;
      return rowDelta + aggDelta + metaChanged;
    }
  );
  changeCount += ruleDiff.count;
  items.push(...ruleDiff.items);

  // Flows & Nodes/Edges
  const flowDiff = diffById(
    base.flows,
    current.flows,
    'Flows',
    (f) => f.name || f.id,
    (a, b) => {
      const nodeDelta = countArrayItemDelta(a.nodes, b.nodes, (n) => n.id);
      const edgeDelta = countArrayItemDelta(a.edges, b.edges, (e) => e.id);
      const metaChanged =
        a.name !== b.name ||
        a.enabled !== b.enabled ||
        a.triggerEvent !== b.triggerEvent ||
        a.collectionId !== b.collectionId
          ? 1
          : 0;
      return nodeDelta + edgeDelta + metaChanged;
    }
  );
  changeCount += flowDiff.count;
  items.push(...flowDiff.items);

  // Roles
  const roleDiff = diffById(base.roles, current.roles, 'Roles', (r) => r.name || r.id);
  changeCount += roleDiff.count;
  items.push(...roleDiff.items);

  // Org Groups
  const groupDiff = diffById(
    base.orgGroups,
    current.orgGroups,
    'Org Groups',
    (g) => g.name || g.code || g.id
  );
  changeCount += groupDiff.count;
  items.push(...groupDiff.items);

  // Positions / Jabatan
  const posDiff = diffById(
    base.positions,
    current.positions,
    'Jabatan',
    (p) => p.title || p.code || p.id
  );
  changeCount += posDiff.count;
  items.push(...posDiff.items);

  // Org Members
  const memberDiff = diffById(
    base.orgMembers,
    current.orgMembers,
    'Members',
    (m) => m.employeeName || m.id
  );
  changeCount += memberDiff.count;
  items.push(...memberDiff.items);

  // Scoped ACL Policies
  const policyDiff = diffById(
    base.aclPolicies,
    current.aclPolicies,
    'ACL',
    (p) => p.name || p.id
  );
  changeCount += policyDiff.count;
  items.push(...policyDiff.items);

  // Base Role ACL Matrix
  const roleKeys = new Set([
    ...Object.keys(base.acl ?? {}),
    ...Object.keys(current.acl ?? {}),
  ]);
  for (const rId of roleKeys) {
    const baseRoleCols = base.acl?.[rId] ?? {};
    const currRoleCols = current.acl?.[rId] ?? {};
    const colKeys = new Set([...Object.keys(baseRoleCols), ...Object.keys(currRoleCols)]);
    for (const cId of colKeys) {
      const bEntry = baseRoleCols[cId];
      const cEntry = currRoleCols[cId];
      if (!bEntry && cEntry) {
        changeCount += 1;
        items.push({
          section: 'ACL',
          action: 'added',
          target: `${rId} -> ${cId}`,
          detail: `Added collection ACL for ${rId} on ${cId}`,
        });
      } else if (bEntry && !cEntry) {
        changeCount += 1;
        items.push({
          section: 'ACL',
          action: 'removed',
          target: `${rId} -> ${cId}`,
          detail: `Removed collection ACL for ${rId} on ${cId}`,
        });
      } else if (bEntry && cEntry && stableStringify(bEntry) !== stableStringify(cEntry)) {
        changeCount += 1;
        items.push({
          section: 'ACL',
          action: 'modified',
          target: `${rId} -> ${cId}`,
          detail: `Updated ACL permissions/fields for ${rId} on ${cId}`,
        });
      }
    }
  }

  // Integrations Vault
  const intDiff = diffById(
    base.integrationConfigs,
    current.integrationConfigs,
    'Integrations',
    (i) => i.name || i.id
  );
  changeCount += intDiff.count;
  items.push(...intDiff.items);

  // Collection Records
  const allRecordCols = new Set([
    ...Object.keys(base.records ?? {}),
    ...Object.keys(current.records ?? {}),
  ]);
  for (const colId of allRecordCols) {
    const bRows = base.records?.[colId] ?? [];
    const cRows = current.records?.[colId] ?? [];
    const delta = countArrayItemDelta(bRows, cRows, (r) => r.id);
    if (delta > 0) {
      changeCount += delta;
      items.push({
        section: 'Records',
        action: cRows.length > bRows.length ? 'added' : cRows.length < bRows.length ? 'removed' : 'modified',
        target: colId,
        detail: `${delta} record change(s) in ${colId}`,
      });
    }
  }

  return { changeCount, items };
}

export function suggestCommitMessage(items: CommitDiffItem[], changeCount: number): string {
  if (items.length === 0 || changeCount === 0) {
    return 'Checkpoint snapshot';
  }
  const sections = Array.from(new Set(items.map((i) => i.section)));
  if (items.length === 1) {
    return items[0].detail;
  }
  const topSections = sections.slice(0, 3).join(', ');
  const suffix = sections.length > 3 ? ` +${sections.length - 3} more` : '';
  return `Update ${topSections}${suffix} (${changeCount} changes)`;
}

export function createCommitRecord(params: {
  parentCommit: WorkspaceCommit | null;
  workspace: CoreGridWorkspace;
  message: string;
  author: string;
  type: CommitType;
}): WorkspaceCommit {
  const cleanSnap = cloneCleanSnapshot(params.workspace);
  const diff = params.parentCommit
    ? computeWorkspaceDiff(params.parentCommit.snapshot, cleanSnap)
    : { changeCount: 0, items: [] };

  return {
    id: generateShortHash(),
    parentId: params.parentCommit?.id ?? null,
    message: params.message.trim() || suggestCommitMessage(diff.items, diff.changeCount),
    author: params.author,
    timestamp: new Date().toISOString(),
    type: params.type,
    changeCount: diff.changeCount,
    diffSummary: diff.items,
    snapshot: cleanSnap,
  };
}
