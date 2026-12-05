import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Database,
  Layers,
  Pencil,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  buildIdempotentFlowDispatchQueue,
  evaluateDecisionTable,
  getEffectiveRuleActions,
  resolveFieldDefaultValue,
} from '../../engine/coreEngine';
import {
  AggregateFilterOperator,
  AggregateKind,
  CoreGridWorkspace,
  DecisionRuleRow,
  DecisionTableSchema,
  FlowControlAction,
  RoleId,
  RuleAction,
  RuleActionType,
  RuleAggregateFilter,
  RuleAggregateSource,
  RuleOperator,
} from '../../types/coregrid';
import { LightCodeEditor } from '../common/LightCodeEditor';

interface RuleEngineTabProps {
  workspace: CoreGridWorkspace;
  role?: RoleId;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
}

const OPERATORS: Array<{ value: RuleOperator; label: string }> = [
  { value: '==', label: '== (equals)' },
  { value: '!=', label: '!= (not equal)' },
  { value: '<=', label: '<= (less or equal)' },
  { value: '<', label: '< (less than)' },
  { value: '>', label: '> (greater than)' },
  { value: '>=', label: '>= (greater or equal)' },
  { value: 'in', label: 'in (comma list)' },
  { value: 'not_in', label: 'not in (comma list)' },
  { value: 'between', label: 'between (min, max)' },
  { value: 'contains', label: 'contains (substring)' },
  { value: 'is_empty', label: 'is empty' },
  { value: 'is_not_empty', label: 'is not empty' },
];

const AGG_FILTER_OPERATORS: AggregateFilterOperator[] = [
  '==',
  '!=',
  '>',
  '<',
  '>=',
  '<=',
  'in',
  'contains',
];

const AGG_KINDS: Array<{ value: AggregateKind; label: string }> = [
  { value: 'lookup', label: 'Lookup Row (Join)' },
  { value: 'count', label: 'Count Rows' },
  { value: 'sum', label: 'Sum Field' },
  { value: 'avg', label: 'Average Field' },
  { value: 'min', label: 'Min Field' },
  { value: 'max', label: 'Max Field' },
];

interface VariableOptionGroup {
  label: string;
  options: Array<{ value: string; label: string; hint?: string }>;
}

const TokenHelperButton: React.FC<{
  variableGroups: VariableOptionGroup[];
  onInsert: (token: string) => void;
}> = ({ variableGroups, onInsert }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const allExprTokens = [
    ...variableGroups.flatMap((g) =>
      g.options.map((o) => ({
        group: g.label,
        token: `{{${o.value}}}`,
        label: o.label,
      }))
    ),
    { group: 'Functions', token: '{{getDate()}}', label: 'Today (YYYY-MM-DD)' },
    { group: 'Functions', token: '{{getDate(+7)}}', label: 'Due +7 Days' },
    { group: 'Functions', token: '{{getDateTime()}}', label: 'Now (Timestamp)' },
    { group: 'Functions', token: '{{seq()}}', label: 'Sequence Counter' },
  ];

  return (
    <div ref={ref} className="relative inline-block shrink-0">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        title="Insert variable or expression token"
        className="px-1.5 py-1 text-[10px] font-mono font-semibold rounded border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
      >
        fx
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-64 bg-white border border-slate-200 rounded-lg shadow-xl py-1 z-50">
          <div className="px-2.5 py-1 text-[10px] font-semibold text-slate-400 border-b border-slate-100">
            Insert Variable / Expression
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-50">
            {allExprTokens.map((item) => (
              <button
                key={`${item.group}_${item.token}`}
                type="button"
                onClick={() => {
                  onInsert(item.token);
                  setOpen(false);
                }}
                className="w-full px-2.5 py-1.5 text-left hover:bg-slate-50 flex items-center justify-between gap-2"
              >
                <span className="text-[11px] font-mono text-slate-900 truncate">
                  {item.token}
                </span>
                <span className="text-[10px] text-slate-400 truncate shrink-0">
                  {item.group}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const RuleEngineTab: React.FC<RuleEngineTabProps> = ({
  workspace,
  role = 'Admin',
  onUpdateWorkspace,
}) => {
  const [selectedTableId, setSelectedTableId] = useState<string>(
    workspace.decisionTables[0]?.id ?? ''
  );
  const [showNewModal, setShowNewModal] = useState(false);
  const [newTableName, setNewTableName] = useState('');
  const [newTableColId, setNewTableColId] = useState(workspace.collections[0]?.id ?? '');
  const [editingMeta, setEditingMeta] = useState(false);
  const [metaName, setMetaName] = useState('');
  const [metaDesc, setMetaDesc] = useState('');
  const [aggregatesExpanded, setAggregatesExpanded] = useState(true);

  // Simulator payload state
  const [simPayload, setSimPayload] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (!workspace.decisionTables.some((dt) => dt.id === selectedTableId)) {
      setSelectedTableId(workspace.decisionTables[0]?.id ?? '');
    }
  }, [workspace.decisionTables, selectedTableId]);

  useEffect(() => {
    if (!workspace.collections.some((c) => c.id === newTableColId)) {
      setNewTableColId(workspace.collections[0]?.id ?? '');
    }
  }, [workspace.collections, newTableColId]);

  const activeTable = workspace.decisionTables.find((dt) => dt.id === selectedTableId);
  const boundCollection = workspace.collections.find((c) => c.id === activeTable?.collectionId);

  useEffect(() => {
    setEditingMeta(false);
    if (activeTable) {
      setMetaName(activeTable.name);
      setMetaDesc(activeTable.description ?? '');
    }
    if (!boundCollection) {
      setSimPayload({});
      return;
    }
    const sample = (workspace.records[boundCollection.id] ?? [])[0];
    if (sample) {
      setSimPayload({ ...sample });
    } else {
      const defaults: Record<string, unknown> = {};
      const recCount = (workspace.records[boundCollection.id] ?? []).length;
      boundCollection.fields.forEach((f) => {
        defaults[f.name] = resolveFieldDefaultValue(f, {
          role,
          collectionId: boundCollection.id,
          recordCount: recCount,
        });
      });
      setSimPayload(defaults);
    }
  }, [activeTable?.id, boundCollection?.id]);

  // Variable groups available for conditions & variable-to-variable comparisons
  const variableGroups = useMemo<VariableOptionGroup[]>(() => {
    const groups: VariableOptionGroup[] = [];
    if (boundCollection) {
      groups.push({
        label: `Record (${boundCollection.id})`,
        options: boundCollection.fields.map((f) => ({
          value: f.name,
          label: `${f.name} (${f.type})`,
        })),
      });
    }
    const aggOpts: Array<{ value: string; label: string }> = [];
    (activeTable?.aggregates ?? []).forEach((agg) => {
      const alias = agg.alias.trim() || agg.id;
      if (agg.kind === 'lookup') {
        const srcCol = workspace.collections.find((c) => c.id === agg.sourceCollectionId);
        aggOpts.push({
          value: `agg.${alias}._found`,
          label: `agg.${alias}._found (boolean)`,
        });
        (srcCol?.fields ?? []).forEach((f) => {
          aggOpts.push({
            value: `agg.${alias}.${f.name}`,
            label: `agg.${alias}.${f.name} (${f.type})`,
          });
        });
      } else {
        aggOpts.push({
          value: `agg.${alias}`,
          label: `agg.${alias} (${agg.kind} of ${agg.sourceCollectionId})`,
        });
      }
    });
    if (aggOpts.length > 0) {
      groups.push({ label: 'Aggregates & Joins ($agg)', options: aggOpts });
    }
    groups.push({
      label: 'Runtime Context ($context)',
      options: [
        { value: 'context.role', label: 'context.role (Active Role)' },
        { value: 'context.hookEvent', label: 'context.hookEvent' },
        { value: 'context.today', label: 'context.today (YYYY-MM-DD)' },
      ],
    });
    const msgOpts: Array<{ value: string; label: string }> = [
      { value: 'msg.topic', label: 'msg.topic (Node-RED topic)' },
      { value: 'msg.meta.event', label: 'msg.meta.event (trigger hook)' },
      { value: 'msg.meta.flow_process_id', label: 'msg.meta.flow_process_id (Flow Process ID)' },
      { value: 'msg.meta.flow_node_transaction_id', label: 'msg.meta.flow_node_transaction_id (Node Tx ID)' },
    ];
    if (boundCollection) {
      boundCollection.fields.forEach((f) => {
        msgOpts.push({
          value: `msg.payload.${f.name}`,
          label: `msg.payload.${f.name} (${f.type})`,
        });
      });
    }
    groups.push({ label: 'Node-RED Envelope ($msg)', options: msgOpts });
    return groups;
  }, [boundCollection, activeTable?.aggregates, workspace.collections]);

  const evalResult = useMemo(() => {
    if (!activeTable) return null;
    return evaluateDecisionTable(activeTable, simPayload, workspace, role);
  }, [activeTable, simPayload, workspace, role]);

  const simulatedDispatchQueue = useMemo(() => {
    if (!activeTable || !evalResult) return [];
    const simHook: 'onCreate' | 'onUpdate' | 'onDelete' =
      activeTable.hookEvent === 'onUpdate'
        ? 'onUpdate'
        : activeTable.hookEvent === 'onDelete'
        ? 'onDelete'
        : 'onCreate';
    const matchedMeta =
      evalResult.matchedRuleIds.length > 0
        ? [
            {
              tableId: activeTable.id,
              tableName: activeTable.name,
              matchedRuleIds: evalResult.matchedRuleIds,
            },
          ]
        : [];
    return buildIdempotentFlowDispatchQueue(
      workspace,
      activeTable.collectionId,
      simHook,
      matchedMeta,
      evalResult.flowRequests
    );
  }, [activeTable, evalResult, workspace]);

  const updateTable = (updated: DecisionTableSchema) => {
    onUpdateWorkspace({
      ...workspace,
      decisionTables: workspace.decisionTables.map((dt) =>
        dt.id === updated.id ? updated : dt
      ),
    });
  };

  const handleDeleteTable = (tableId: string) => {
    onUpdateWorkspace({
      ...workspace,
      decisionTables: workspace.decisionTables.filter((dt) => dt.id !== tableId),
    });
  };

  const handleCreateTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableName.trim() || !newTableColId) return;
    const col = workspace.collections.find((c) => c.id === newTableColId);
    const firstField = col?.fields[0]?.name ?? 'name';
    const outField = col?.fields[1]?.name ?? firstField;
    const newTable: DecisionTableSchema = {
      id: `dt_${Date.now()}`,
      name: newTableName.trim().replace(/\s+/g, '_'),
      collectionId: newTableColId,
      hookEvent: 'beforeSave',
      hitPolicy: 'first_match',
      description: `Dynamic multi-table rule engine bound to ${newTableColId}.`,
      aggregates: [],
      rules: [
        {
          id: `rule_${Date.now()}`,
          name: 'Default Rule',
          enabled: true,
          conditions: [
            {
              id: `c_${Date.now()}`,
              field: firstField,
              operator: '==',
              compareToType: 'static',
              value: '',
            },
          ],
          outputs: [{ field: outField, value: '' }],
          actions: [
            {
              id: `act_${Date.now()}`,
              type: 'set_field',
              field: outField,
              value: '',
            },
          ],
        },
      ],
    };
    onUpdateWorkspace({
      ...workspace,
      decisionTables: [...workspace.decisionTables, newTable],
    });
    setSelectedTableId(newTable.id);
    setNewTableName('');
    setShowNewModal(false);
  };

  // Aggregate CRUD
  const addAggregate = () => {
    if (!activeTable) return;
    const otherCol =
      workspace.collections.find((c) => c.id !== activeTable.collectionId) ??
      workspace.collections[0];
    if (!otherCol) return;
    const relField = boundCollection?.fields.find(
      (f) => f.type === 'relation' && f.relationCollectionId === otherCol.id
    );
    const existingAliases = new Set((activeTable.aggregates ?? []).map((a) => a.alias));
    let aliasBase = otherCol.id.replace(/s$/, '');
    let candidate = aliasBase;
    let idx = 1;
    while (existingAliases.has(candidate)) {
      idx += 1;
      candidate = `${aliasBase}_${idx}`;
    }

    const newAgg: RuleAggregateSource = {
      id: `agg_${Date.now()}`,
      alias: candidate,
      kind: relField ? 'lookup' : 'count',
      sourceCollectionId: otherCol.id,
      targetField: otherCol.fields.find(
        (f) => f.type === 'number' || f.type === 'currency'
      )?.name,
      filters: relField
        ? [
            {
              id: `flt_${Date.now()}`,
              field: 'id',
              operator: '==',
              valueSource: 'record_field',
              value: relField.name,
            },
          ]
        : [],
    };
    setAggregatesExpanded(true);
    updateTable({
      ...activeTable,
      aggregates: [...(activeTable.aggregates ?? []), newAgg],
    });
  };

  const updateAggregate = (
    aggId: string,
    updater: (a: RuleAggregateSource) => RuleAggregateSource
  ) => {
    if (!activeTable) return;
    updateTable({
      ...activeTable,
      aggregates: (activeTable.aggregates ?? []).map((a) => (a.id === aggId ? updater(a) : a)),
    });
  };

  const deleteAggregate = (aggId: string) => {
    if (!activeTable) return;
    updateTable({
      ...activeTable,
      aggregates: (activeTable.aggregates ?? []).filter((a) => a.id !== aggId),
    });
  };

  // Rule Row CRUD
  const addRuleRow = () => {
    if (!activeTable) return;
    const numField = boundCollection?.fields.find(
      (f) => f.type === 'number' || f.type === 'currency'
    );
    const firstField = numField?.name ?? boundCollection?.fields[0]?.name ?? 'amount';
    const outField =
      boundCollection?.fields.find((f) => f.name === 'status')?.name ??
      boundCollection?.fields.find((f) => f.name !== firstField)?.name ??
      firstField;

    const newRow: DecisionRuleRow = {
      id: `rule_${Date.now()}`,
      name: `Rule ${activeTable.rules.length + 1}`,
      enabled: true,
      conditions: [
        {
          id: `cond_${Date.now()}`,
          field: firstField,
          operator: numField ? '<=' : '==',
          compareToType: 'static',
          value: numField ? '1000' : '',
        },
      ],
      outputs: [{ field: outField, value: '' }],
      actions: [
        {
          id: `act_${Date.now()}`,
          type: 'set_field',
          field: outField,
          value: '',
        },
      ],
    };

    updateTable({ ...activeTable, rules: [...activeTable.rules, newRow] });
  };

  const duplicateRuleRow = (rule: DecisionRuleRow) => {
    if (!activeTable) return;
    const copy: DecisionRuleRow = {
      ...rule,
      id: `rule_${Date.now()}`,
      name: `${rule.name} (Copy)`,
      conditions: rule.conditions.map((c, idx) => ({ ...c, id: `c_${Date.now()}_${idx}` })),
      outputs: rule.outputs.map((o) => ({ ...o })),
      actions: getEffectiveRuleActions(rule).map((a, idx) => ({
        ...a,
        id: `act_${Date.now()}_${idx}`,
      })),
    };
    updateTable({ ...activeTable, rules: [...activeTable.rules, copy] });
  };

  const moveRuleRow = (index: number, delta: -1 | 1) => {
    if (!activeTable) return;
    const target = index + delta;
    if (target < 0 || target >= activeTable.rules.length) return;
    const nextRules = [...activeTable.rules];
    const [removed] = nextRules.splice(index, 1);
    nextRules.splice(target, 0, removed);
    updateTable({ ...activeTable, rules: nextRules });
  };

  const deleteRuleRow = (ruleId: string) => {
    if (!activeTable) return;
    updateTable({
      ...activeTable,
      rules: activeTable.rules.filter((r) => r.id !== ruleId),
    });
  };

  const updateRuleRow = (ruleId: string, updater: (r: DecisionRuleRow) => DecisionRuleRow) => {
    if (!activeTable) return;
    updateTable({
      ...activeTable,
      rules: activeTable.rules.map((r) => (r.id === ruleId ? updater(r) : r)),
    });
  };

  const updateRuleActions = (
    ruleId: string,
    updater: (actions: RuleAction[]) => RuleAction[]
  ) => {
    updateRuleRow(ruleId, (r) => {
      const current = getEffectiveRuleActions(r);
      const nextActions = updater(current);
      // Mirror set_field items into outputs for YAML/legacy compatibility
      const mirroredOutputs = nextActions
        .filter((a) => a.type === 'set_field' && a.field)
        .map((a) => ({ field: a.field!, value: a.value ?? '' }));
      return {
        ...r,
        actions: nextActions,
        outputs: mirroredOutputs,
      };
    });
  };

  const createDefaultAction = (type: RuleActionType): RuleAction => {
    const id = `act_${Date.now()}_${Math.floor(Math.random() * 100)}`;
    if (type === 'set_field') {
      const targetField =
        boundCollection?.fields.find((f) => f.name === 'status')?.name ??
        boundCollection?.fields[0]?.name ??
        'status';
      return { id, type, field: targetField, value: '' };
    }
    if (type === 'mutate_record') {
      const otherCol =
        workspace.collections.find((c) => c.id !== activeTable?.collectionId) ??
        workspace.collections[0];
      return {
        id,
        type,
        operation: 'update',
        targetCollectionId: otherCol?.id ?? activeTable?.collectionId ?? '',
        matchField: 'id',
        matchValueExpr: '',
        targetField: otherCol?.fields[0]?.name ?? 'status',
        value: '',
      };
    }
    if (type === 'trigger_flow') {
      const candidateFlow =
        workspace.flows.find((f) => f.collectionId === activeTable?.collectionId) ??
        workspace.flows[0];
      return {
        id,
        type,
        flowId: candidateFlow?.id ?? '',
        flowPayloadTemplate: '',
      };
    }
    if (type === 'control_flow') {
      return {
        id,
        type,
        controlAction: 'close',
        controlTargetMode: 'bound_record',
        controlTargetExpr: '',
        controlFlowId: '',
        controlNote: '',
      };
    }
    return {
      id,
      type: 'reject_save',
      rejectMessage: 'Transaction blocked by business rule policy.',
    };
  };

  const simulatorFields = useMemo(() => {
    const map = new Map<
      string,
      { name: string; label: string; type: string; options?: string[] }
    >();
    // Prioritize record fields referenced in aggregates or rule conditions
    (activeTable?.aggregates ?? []).forEach((agg) => {
      (agg.filters ?? []).forEach((flt) => {
        if (flt.valueSource === 'record_field' && flt.value && !map.has(flt.value)) {
          const sf = boundCollection?.fields.find((f) => f.name === flt.value);
          if (sf) map.set(sf.name, { name: sf.name, label: sf.label, type: sf.type, options: sf.options });
        }
      });
    });
    activeTable?.rules.forEach((r) => {
      r.conditions.forEach((c) => {
        if (
          c.field &&
          !c.field.startsWith('agg.') &&
          !c.field.startsWith('context.') &&
          !map.has(c.field)
        ) {
          const clean = c.field.replace(/^record\./, '');
          const schemaField = boundCollection?.fields.find((f) => f.name === clean);
          map.set(clean, {
            name: clean,
            label: schemaField?.label ?? clean,
            type: schemaField?.type ?? 'string',
            options: schemaField?.options,
          });
        }
      });
    });
    boundCollection?.fields.forEach((f) => {
      if (!map.has(f.name)) {
        map.set(f.name, { name: f.name, label: f.label, type: f.type, options: f.options });
      }
    });
    return Array.from(map.values());
  }, [boundCollection, activeTable]);

  const boundRecords = boundCollection ? workspace.records[boundCollection.id] ?? [] : [];

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Top Studio Toolbar */}
        <div className="bg-white border border-slate-200 rounded-lg px-5 py-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-base font-semibold text-slate-900 font-display">
                Dynamic Rule Engine Studio
              </h2>
              <select
                value={activeTable?.id ?? ''}
                onChange={(e) => setSelectedTableId(e.target.value)}
                className="px-3 py-1.5 text-xs font-mono font-medium border border-slate-300 rounded-md bg-white text-slate-900"
              >
                {workspace.decisionTables.length === 0 && (
                  <option value="">No decision tables</option>
                )}
                {workspace.decisionTables.map((dt) => (
                  <option key={dt.id} value={dt.id}>
                    {dt.name}
                  </option>
                ))}
              </select>

              {activeTable && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>Collection:</span>
                  <select
                    value={activeTable.collectionId}
                    onChange={(e) =>
                      updateTable({ ...activeTable, collectionId: e.target.value })
                    }
                    className="px-2 py-1 text-xs font-mono border border-slate-200 rounded bg-slate-50 text-slate-800"
                  >
                    {workspace.collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id}
                      </option>
                    ))}
                  </select>

                  <span>Hook:</span>
                  <select
                    value={activeTable.hookEvent}
                    onChange={(e) =>
                      updateTable({
                        ...activeTable,
                        hookEvent: e.target.value as DecisionTableSchema['hookEvent'],
                      })
                    }
                    className="px-2 py-1 text-xs font-mono border border-slate-200 rounded bg-slate-50 text-slate-800"
                  >
                    <option value="beforeSave">beforeSave</option>
                    <option value="onCreate">onCreate</option>
                    <option value="onUpdate">onUpdate</option>
                    <option value="onDelete">onDelete</option>
                  </select>

                  <span>Hit Policy:</span>
                  <select
                    value={activeTable.hitPolicy ?? 'first_match'}
                    onChange={(e) =>
                      updateTable({
                        ...activeTable,
                        hitPolicy: e.target.value as 'first_match' | 'all_matches',
                      })
                    }
                    className="px-2 py-1 text-xs font-mono border border-slate-200 rounded bg-slate-50 text-slate-800"
                  >
                    <option value="first_match">First Match (Priority)</option>
                    <option value="all_matches">All Matches (Multi-Rule)</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setEditingMeta((p) => !p)}
                    title="Rename or edit description"
                    className="p-1 text-slate-400 hover:text-blue-600 rounded"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTable(activeTable.id)}
                    title="Delete decision table"
                    className="p-1 text-slate-400 hover:text-rose-600 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New Decision Table
            </button>
          </div>

          {activeTable && editingMeta && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateTable({
                  ...activeTable,
                  name: metaName.trim().replace(/\s+/g, '_') || activeTable.name,
                  description: metaDesc.trim(),
                });
                setEditingMeta(false);
              }}
              className="pt-3 border-t border-slate-100 flex flex-wrap items-end gap-3"
            >
              <div className="w-60">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Table Name
                </label>
                <input
                  type="text"
                  required
                  value={metaName}
                  onChange={(e) => setMetaName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div className="flex-1 min-w-[220px]">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={metaDesc}
                  onChange={(e) => setMetaDesc(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
              >
                Save Details
              </button>
            </form>
          )}
        </div>

        {!activeTable ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-xl p-12 text-center">
            <p className="text-sm font-semibold text-slate-800">No Decision Tables Configured</p>
            <p className="text-xs text-slate-500 mt-1">
              Create a Rule Table with multi-table Aggregate queries, multi-variable comparisons,
              and dynamic actions (Set Field, Mutate Record, Trigger Flow, Reject Guard).
            </p>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Decision Table
            </button>
          </div>
        ) : (
          <>
            {/* Multi-Table Data Sources & Aggregates (OutSystems Aggregate Style) */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => setAggregatesExpanded((p) => !p)}
                  className="flex items-center gap-2.5 text-left"
                >
                  <Database className="w-4 h-4 text-indigo-600" />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Data Sources &amp; Multi-Table Aggregates ({(activeTable.aggregates ?? []).length})
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Join related tables or compute live rollups (Lookup, Count, Sum, Avg, Min, Max)
                      before evaluating rules — exposed as <code className="font-mono text-indigo-700">agg.*</code> variables.
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={addAggregate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md hover:bg-indigo-100 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Query / Aggregate
                  </button>
                </div>
              </div>

              {aggregatesExpanded && (
                <div className="p-4">
                  {(activeTable.aggregates ?? []).length === 0 ? (
                    <div className="text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-md p-4 text-center">
                      No cross-table aggregates configured. Click <strong>+ Add Query / Aggregate</strong>{' '}
                      to lookup related collections or calculate counts/sums across tables.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                      {(activeTable.aggregates ?? []).map((agg) => {
                        const srcCol = workspace.collections.find(
                          (c) => c.id === agg.sourceCollectionId
                        );
                        const numericFields = (srcCol?.fields ?? []).filter(
                          (f) => f.type === 'number' || f.type === 'currency'
                        );
                        const liveTrace = evalResult?.aggTraces.find((t) => t.id === agg.id);

                        return (
                          <div
                            key={agg.id}
                            className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/40 space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 flex-1">
                                <span className="text-[11px] font-mono font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                                  agg.
                                </span>
                                <input
                                  type="text"
                                  value={agg.alias}
                                  onChange={(e) =>
                                    updateAggregate(agg.id, (a) => ({
                                      ...a,
                                      alias: e.target.value.replace(/[^a-zA-Z0-9_]/g, '_'),
                                    }))
                                  }
                                  placeholder="alias"
                                  className="w-32 px-2 py-1 text-xs font-mono font-semibold border border-slate-300 rounded bg-white"
                                />
                                <select
                                  value={agg.kind}
                                  onChange={(e) =>
                                    updateAggregate(agg.id, (a) => ({
                                      ...a,
                                      kind: e.target.value as AggregateKind,
                                    }))
                                  }
                                  className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                                >
                                  {AGG_KINDS.map((k) => (
                                    <option key={k.value} value={k.value}>
                                      {k.label}
                                    </option>
                                  ))}
                                </select>
                                <span className="text-[11px] text-slate-400">from</span>
                                <select
                                  value={agg.sourceCollectionId}
                                  onChange={(e) => {
                                    const nextCol = workspace.collections.find(
                                      (c) => c.id === e.target.value
                                    );
                                    updateAggregate(agg.id, (a) => ({
                                      ...a,
                                      sourceCollectionId: e.target.value,
                                      targetField:
                                        nextCol?.fields.find(
                                          (f) => f.type === 'number' || f.type === 'currency'
                                        )?.name ?? nextCol?.fields[0]?.name,
                                      filters: [],
                                    }));
                                  }}
                                  className="px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                                >
                                  {workspace.collections.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.id}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <button
                                type="button"
                                onClick={() => deleteAggregate(agg.id)}
                                title="Remove aggregate"
                                className="p-1 text-slate-400 hover:text-rose-600 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {agg.kind !== 'lookup' && agg.kind !== 'count' && (
                              <div className="flex items-center gap-2 text-xs">
                                <span className="text-[11px] text-slate-500">Target Field:</span>
                                <select
                                  value={agg.targetField ?? ''}
                                  onChange={(e) =>
                                    updateAggregate(agg.id, (a) => ({
                                      ...a,
                                      targetField: e.target.value,
                                    }))
                                  }
                                  className="px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                                >
                                  {(numericFields.length > 0
                                    ? numericFields
                                    : srcCol?.fields ?? []
                                  ).map((f) => (
                                    <option key={f.name} value={f.name}>
                                      {f.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            {/* WHERE Filters */}
                            <div className="space-y-1.5 pt-1 border-t border-slate-200/70">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-semibold text-slate-500">
                                  WHERE Conditions (Join / Filter)
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateAggregate(agg.id, (a) => ({
                                      ...a,
                                      filters: [
                                        ...(a.filters ?? []),
                                        {
                                          id: `flt_${Date.now()}`,
                                          field: srcCol?.fields[0]?.name ?? 'id',
                                          operator: '==',
                                          valueSource: 'record_field',
                                          value: boundCollection?.fields[0]?.name ?? 'id',
                                        },
                                      ],
                                    }))
                                  }
                                  className="text-[11px] font-medium text-indigo-600 hover:underline"
                                >
                                  + Filter
                                </button>
                              </div>

                              {(agg.filters ?? []).length === 0 ? (
                                <div className="text-[11px] text-slate-400 italic">
                                  Matches all rows in {agg.sourceCollectionId}.
                                </div>
                              ) : (
                                (agg.filters ?? []).map((flt) => (
                                  <div key={flt.id} className="flex flex-wrap items-center gap-1.5">
                                    <select
                                      value={flt.field}
                                      onChange={(e) =>
                                        updateAggregate(agg.id, (a) => ({
                                          ...a,
                                          filters: a.filters.map((x) =>
                                            x.id === flt.id ? { ...x, field: e.target.value } : x
                                          ),
                                        }))
                                      }
                                      className="px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white w-28"
                                    >
                                      <option value="id">id</option>
                                      {(srcCol?.fields ?? []).map((f) => (
                                        <option key={f.name} value={f.name}>
                                          {f.name}
                                        </option>
                                      ))}
                                    </select>

                                    <select
                                      value={flt.operator}
                                      onChange={(e) =>
                                        updateAggregate(agg.id, (a) => ({
                                          ...a,
                                          filters: a.filters.map((x) =>
                                            x.id === flt.id
                                              ? {
                                                  ...x,
                                                  operator: e.target.value as AggregateFilterOperator,
                                                }
                                              : x
                                          ),
                                        }))
                                      }
                                      className="px-1.5 py-1 text-xs font-mono border border-slate-300 rounded bg-white w-16"
                                    >
                                      {AGG_FILTER_OPERATORS.map((op) => (
                                        <option key={op} value={op}>
                                          {op}
                                        </option>
                                      ))}
                                    </select>

                                    <select
                                      value={flt.valueSource}
                                      onChange={(e) => {
                                        const nextSrc = e.target.value as RuleAggregateFilter['valueSource'];
                                        updateAggregate(agg.id, (a) => ({
                                          ...a,
                                          filters: a.filters.map((x) =>
                                            x.id === flt.id
                                              ? {
                                                  ...x,
                                                  valueSource: nextSrc,
                                                  value:
                                                    nextSrc === 'record_field'
                                                      ? boundCollection?.fields[0]?.name ?? 'id'
                                                      : '',
                                                }
                                              : x
                                          ),
                                        }));
                                      }}
                                      className="px-1.5 py-1 text-[11px] border border-slate-300 rounded bg-white text-slate-600"
                                    >
                                      <option value="record_field">$record.</option>
                                      <option value="static">Literal</option>
                                    </select>

                                    {flt.valueSource === 'record_field' ? (
                                      <select
                                        value={flt.value}
                                        onChange={(e) =>
                                          updateAggregate(agg.id, (a) => ({
                                            ...a,
                                            filters: a.filters.map((x) =>
                                              x.id === flt.id ? { ...x, value: e.target.value } : x
                                            ),
                                          }))
                                        }
                                        className="flex-1 min-w-[100px] px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                                      >
                                        <option value="id">id</option>
                                        {(boundCollection?.fields ?? []).map((f) => (
                                          <option key={f.name} value={f.name}>
                                            {f.name}
                                          </option>
                                        ))}
                                      </select>
                                    ) : (
                                      <input
                                        type="text"
                                        value={flt.value}
                                        onChange={(e) =>
                                          updateAggregate(agg.id, (a) => ({
                                            ...a,
                                            filters: a.filters.map((x) =>
                                              x.id === flt.id ? { ...x, value: e.target.value } : x
                                            ),
                                          }))
                                        }
                                        placeholder="Value..."
                                        className="flex-1 min-w-[100px] px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                                      />
                                    )}

                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateAggregate(agg.id, (a) => ({
                                          ...a,
                                          filters: a.filters.filter((x) => x.id !== flt.id),
                                        }))
                                      }
                                      className="p-1 text-slate-400 hover:text-rose-600"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))
                              )}
                            </div>

                            {liveTrace && (
                              <div className="flex items-center justify-between text-[11px] font-mono pt-1.5 border-t border-slate-200/70 text-slate-600">
                                <span>
                                  Matched {liveTrace.matchedCount} row(s)
                                </span>
                                <span className="text-indigo-700 font-semibold truncate max-w-[220px]">
                                  = {liveTrace.previewText}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left 8 Columns: Multi-Variable Decision Matrix & Dynamic Actions */}
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Decision Rules &amp; Dynamic Actions ({activeTable.rules.length})
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {activeTable.description ||
                        'Compare record, aggregate ($agg), and context variables; execute field updates, cross-table mutations, guards, or idempotent flows.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addRuleRow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/70 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Rule Row
                  </button>
                </div>

                <div className="divide-y divide-slate-200">
                  {activeTable.rules.map((rule, rIdx) => {
                    const rowTrace = evalResult?.rowTraces.find((rt) => rt.ruleId === rule.id);
                    const isMatched = Boolean(rowTrace?.matched);
                    const isSuppressed = Boolean(rowTrace?.suppressedByFirstMatch);
                    const isEnabled = rule.enabled !== false;
                    const actions = getEffectiveRuleActions(rule);

                    return (
                      <div
                        key={rule.id}
                        className={`p-4 transition-colors ${
                          !isEnabled
                            ? 'bg-slate-50/80 opacity-65'
                            : isMatched
                            ? 'bg-emerald-50/75 ring-1 ring-inset ring-emerald-400'
                            : 'bg-white hover:bg-slate-50/50'
                        }`}
                      >
                        {/* Rule Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                            <span className="text-xs font-mono tabular-nums text-slate-400 w-5">
                              #{rIdx + 1}
                            </span>
                            <input
                              type="checkbox"
                              checked={isEnabled}
                              onChange={(e) =>
                                updateRuleRow(rule.id, (r) => ({ ...r, enabled: e.target.checked }))
                              }
                              title="Enable or disable rule row"
                              className="rounded border-slate-300 text-blue-600"
                            />
                            <input
                              type="text"
                              value={rule.name}
                              onChange={(e) =>
                                updateRuleRow(rule.id, (r) => ({ ...r, name: e.target.value }))
                              }
                              className="px-2.5 py-1 text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded w-full max-w-xs focus:outline-none focus:border-blue-500"
                            />
                            {isMatched && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-emerald-600 text-white rounded whitespace-nowrap">
                                <CheckCircle2 className="w-3 h-3" />
                                MATCHED
                              </span>
                            )}
                            {isSuppressed && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-amber-100 text-amber-800 border border-amber-200 rounded whitespace-nowrap">
                                OVERLAPPED (First Match Policy)
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => duplicateRuleRow(rule)}
                              title="Duplicate rule row"
                              className="p-1 text-slate-400 hover:text-slate-800 rounded"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={rIdx === 0}
                              onClick={() => moveRuleRow(rIdx, -1)}
                              title="Move up priority"
                              className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30 rounded"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={rIdx === activeTable.rules.length - 1}
                              onClick={() => moveRuleRow(rIdx, 1)}
                              title="Move down priority"
                              className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30 rounded"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteRuleRow(rule.id)}
                              title="Delete rule row"
                              className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Conditions + Dynamic Actions */}
                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 pl-7">
                          {/* WHEN Multi-Variable Conditions */}
                          <div className="xl:col-span-6 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-slate-500">
                                WHEN (Multi-Variable Conditions)
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateRuleRow(rule.id, (r) => ({
                                    ...r,
                                    conditions: [
                                      ...r.conditions,
                                      {
                                        id: `c_${Date.now()}`,
                                        field: boundCollection?.fields[0]?.name ?? 'amount',
                                        operator: '==',
                                        compareToType: 'static',
                                        value: '',
                                      },
                                    ],
                                  }))
                                }
                                className="text-[11px] font-medium text-blue-600 hover:underline"
                              >
                                + Condition
                              </button>
                            </div>

                            {rule.conditions.map((cond) => {
                              const cleanField = cond.field.replace(/^record\./, '');
                              const condSchema = boundCollection?.fields.find(
                                (f) => f.name === cleanField
                              );
                              const datalistId = `dl_cond_${cond.id}`;
                              const allVarOptions = variableGroups.flatMap((g) => g.options);
                              const isUnary =
                                cond.operator === 'is_empty' || cond.operator === 'is_not_empty';
                              const compareType = cond.compareToType ?? 'static';

                              return (
                                <div key={cond.id} className="flex flex-wrap items-center gap-1.5">
                                  <select
                                    value={cond.field}
                                    onChange={(e) =>
                                      updateRuleRow(rule.id, (r) => ({
                                        ...r,
                                        conditions: r.conditions.map((c) =>
                                          c.id === cond.id ? { ...c, field: e.target.value } : c
                                        ),
                                      }))
                                    }
                                    className="px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white max-w-[155px]"
                                  >
                                    {variableGroups.map((grp) => (
                                      <optgroup key={grp.label} label={grp.label}>
                                        {grp.options.map((opt) => (
                                          <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                          </option>
                                        ))}
                                      </optgroup>
                                    ))}
                                    {!allVarOptions.some((o) => o.value === cond.field) && (
                                      <option value={cond.field}>{cond.field}</option>
                                    )}
                                  </select>

                                  <select
                                    value={cond.operator}
                                    onChange={(e) =>
                                      updateRuleRow(rule.id, (r) => ({
                                        ...r,
                                        conditions: r.conditions.map((c) =>
                                          c.id === cond.id
                                            ? { ...c, operator: e.target.value as RuleOperator }
                                            : c
                                        ),
                                      }))
                                    }
                                    className="px-1.5 py-1 text-xs font-mono border border-slate-300 rounded bg-white w-24"
                                  >
                                    {OPERATORS.map((op) => (
                                      <option key={op.value} value={op.value}>
                                        {op.value}
                                      </option>
                                    ))}
                                  </select>

                                  {!isUnary && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateRuleRow(rule.id, (r) => ({
                                            ...r,
                                            conditions: r.conditions.map((c) =>
                                              c.id === cond.id
                                                ? {
                                                    ...c,
                                                    compareToType:
                                                      compareType === 'variable'
                                                        ? 'static'
                                                        : 'variable',
                                                    value:
                                                      compareType === 'variable'
                                                        ? ''
                                                        : allVarOptions[0]?.value ?? '',
                                                  }
                                                : c
                                            ),
                                          }))
                                        }
                                        title={
                                          compareType === 'variable'
                                            ? 'Comparing against another variable (click for literal value)'
                                            : 'Comparing against literal value (click for variable-to-variable)'
                                        }
                                        className={`px-1.5 py-1 text-[10px] font-mono rounded border shrink-0 ${
                                          compareType === 'variable'
                                            ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-semibold'
                                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800'
                                        }`}
                                      >
                                        {compareType === 'variable' ? 'Var' : 'Val'}
                                      </button>

                                      {compareType === 'variable' ? (
                                        <select
                                          value={cond.value}
                                          onChange={(e) =>
                                            updateRuleRow(rule.id, (r) => ({
                                              ...r,
                                              conditions: r.conditions.map((c) =>
                                                c.id === cond.id
                                                  ? { ...c, value: e.target.value }
                                                  : c
                                              ),
                                            }))
                                          }
                                          className="flex-1 min-w-[110px] px-2 py-1 text-xs font-mono border border-indigo-300 rounded bg-indigo-50/30"
                                        >
                                          {variableGroups.map((grp) => (
                                            <optgroup key={grp.label} label={grp.label}>
                                              {grp.options.map((opt) => (
                                                <option key={opt.value} value={opt.value}>
                                                  {opt.value}
                                                </option>
                                              ))}
                                            </optgroup>
                                          ))}
                                        </select>
                                      ) : (
                                        <div className="flex-1 min-w-[130px] flex items-center gap-1">
                                          <div className="flex-1 min-w-0">
                                            <LightCodeEditor
                                              value={cond.value}
                                              onChange={(next) =>
                                                updateRuleRow(rule.id, (r) => ({
                                                  ...r,
                                                  conditions: r.conditions.map((c) =>
                                                    c.id === cond.id ? { ...c, value: next } : c
                                                  ),
                                                }))
                                              }
                                              language="template"
                                              compact
                                              showLintPanel={false}
                                              lintContext={{
                                                knownFields: (boundCollection?.fields ?? []).map(
                                                  (f) => f.name
                                                ),
                                              }}
                                              placeholder={
                                                cond.operator === 'between'
                                                  ? '1001, 5000'
                                                  : cond.operator === 'in' || cond.operator === 'not_in'
                                                  ? 'Engineering, Operations'
                                                  : 'Value or {{var}}'
                                              }
                                            />
                                          </div>
                                          {condSchema?.type === 'enum' && condSchema.options && (
                                            <select
                                              aria-label="Pick enum option"
                                              value=""
                                              onChange={(e) => {
                                                if (!e.target.value) return;
                                                updateRuleRow(rule.id, (r) => ({
                                                  ...r,
                                                  conditions: r.conditions.map((c) =>
                                                    c.id === cond.id
                                                      ? { ...c, value: e.target.value }
                                                      : c
                                                  ),
                                                }));
                                              }}
                                              className="w-6 px-0.5 py-1 text-[10px] border border-slate-300 rounded bg-white text-slate-600"
                                              title="Pick enum value"
                                            >
                                              <option value="">▾</option>
                                              {condSchema.options.map((opt) => (
                                                <option key={opt} value={opt}>
                                                  {opt}
                                                </option>
                                              ))}
                                            </select>
                                          )}
                                        </div>
                                      )}
                                    </>
                                  )}

                                  {rule.conditions.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateRuleRow(rule.id, (r) => ({
                                          ...r,
                                          conditions: r.conditions.filter((c) => c.id !== cond.id),
                                        }))
                                      }
                                      className="p-1 text-slate-400 hover:text-rose-600"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* THEN EXECUTE Dynamic Actions */}
                          <div className="xl:col-span-6 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-slate-500">
                                THEN EXECUTE Dynamic Actions
                              </span>
                              <div className="flex items-center gap-2 text-[11px]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateRuleActions(rule.id, (prev) => [
                                      ...prev,
                                      createDefaultAction('set_field'),
                                    ])
                                  }
                                  className="font-medium text-blue-600 hover:underline"
                                >
                                  + Set Field
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateRuleActions(rule.id, (prev) => [
                                      ...prev,
                                      createDefaultAction('trigger_flow'),
                                    ])
                                  }
                                  className="font-medium text-indigo-600 hover:underline"
                                >
                                  + Flow
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateRuleActions(rule.id, (prev) => [
                                      ...prev,
                                      createDefaultAction('mutate_record'),
                                    ])
                                  }
                                  className="font-medium text-teal-700 hover:underline"
                                >
                                  + Mutate
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateRuleActions(rule.id, (prev) => [
                                      ...prev,
                                      createDefaultAction('control_flow'),
                                    ])
                                  }
                                  className="font-medium text-amber-700 hover:underline"
                                >
                                  + Flow Control
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateRuleActions(rule.id, (prev) => [
                                      ...prev,
                                      createDefaultAction('reject_save'),
                                    ])
                                  }
                                  className="font-medium text-rose-600 hover:underline"
                                >
                                  + Reject
                                </button>
                              </div>
                            </div>

                            {actions.map((act) => {
                              const outSchema = boundCollection?.fields.find(
                                (f) => f.name === act.field
                              );
                              const outDatalistId = `dl_act_${rule.id}_${act.id}`;
                              const selectedFlow = workspace.flows.find(
                                (f) => f.id === act.flowId
                              );

                              return (
                                <div
                                  key={act.id}
                                  className="p-2 rounded border border-slate-200 bg-slate-50/70 space-y-1.5"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <select
                                      value={act.type}
                                      onChange={(e) => {
                                        const nextType = e.target.value as RuleActionType;
                                        const fresh = createDefaultAction(nextType);
                                        updateRuleActions(rule.id, (prev) =>
                                          prev.map((x) =>
                                            x.id === act.id ? { ...fresh, id: act.id } : x
                                          )
                                        );
                                      }}
                                      className="px-2 py-1 text-[11px] font-semibold border border-slate-300 rounded bg-white text-slate-700 w-32 shrink-0"
                                    >
                                      <option value="set_field">Set Field</option>
                                      <option value="trigger_flow">Trigger Flow</option>
                                      <option value="mutate_record">Mutate Table</option>
                                      <option value="control_flow">Control Wait/Flow</option>
                                      <option value="reject_save">Reject Save</option>
                                    </select>

                                    {act.type === 'set_field' && (
                                      <>
                                        <select
                                          value={act.field ?? ''}
                                          onChange={(e) =>
                                            updateRuleActions(rule.id, (prev) =>
                                              prev.map((x) =>
                                                x.id === act.id
                                                  ? { ...x, field: e.target.value }
                                                  : x
                                              )
                                            )
                                          }
                                          className="px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white w-28"
                                        >
                                          {(boundCollection?.fields ?? []).map((f) => (
                                            <option key={f.name} value={f.name}>
                                              {f.name}
                                            </option>
                                          ))}
                                          {act.field &&
                                            !boundCollection?.fields.some(
                                              (f) => f.name === act.field
                                            ) && <option value={act.field}>{act.field}</option>}
                                        </select>
                                        <span className="text-xs text-slate-400">=</span>
                                        <div className="flex-1 min-w-[120px]">
                                          <LightCodeEditor
                                            value={act.value ?? ''}
                                            onChange={(next) =>
                                              updateRuleActions(rule.id, (prev) =>
                                                prev.map((x) =>
                                                  x.id === act.id ? { ...x, value: next } : x
                                                )
                                              )
                                            }
                                            language="template"
                                            compact
                                            showLintPanel={false}
                                            lintContext={{
                                              knownFields: (boundCollection?.fields ?? []).map(
                                                (f) => f.name
                                              ),
                                            }}
                                            placeholder="Value or {{expr}}"
                                          />
                                        </div>
                                        {outSchema?.type === 'enum' && outSchema.options && (
                                          <select
                                            aria-label="Pick enum value"
                                            value=""
                                            onChange={(e) => {
                                              if (!e.target.value) return;
                                              updateRuleActions(rule.id, (prev) =>
                                                prev.map((x) =>
                                                  x.id === act.id
                                                    ? { ...x, value: e.target.value }
                                                    : x
                                                )
                                              );
                                            }}
                                            className="w-6 px-0.5 py-1 text-[10px] border border-slate-300 rounded bg-white text-slate-600"
                                            title="Pick enum value"
                                          >
                                            <option value="">▾</option>
                                            {outSchema.options.map((opt) => (
                                              <option key={opt} value={opt}>
                                                {opt}
                                              </option>
                                            ))}
                                          </select>
                                        )}
                                        <TokenHelperButton
                                          variableGroups={variableGroups}
                                          onInsert={(tok) =>
                                            updateRuleActions(rule.id, (prev) =>
                                              prev.map((x) =>
                                                x.id === act.id
                                                  ? {
                                                      ...x,
                                                      value: `${x.value ?? ''}${tok}`,
                                                    }
                                                  : x
                                              )
                                            )
                                          }
                                        />
                                      </>
                                    )}

                                    {act.type === 'trigger_flow' && (
                                      <div className="flex-1 flex items-center gap-1.5 min-w-0">
                                        <select
                                          value={act.flowId ?? ''}
                                          onChange={(e) =>
                                            updateRuleActions(rule.id, (prev) =>
                                              prev.map((x) =>
                                                x.id === act.id
                                                  ? { ...x, flowId: e.target.value }
                                                  : x
                                              )
                                            )
                                          }
                                          className="flex-1 min-w-0 px-2 py-1 text-xs font-mono border border-indigo-300 rounded bg-white"
                                        >
                                          <option value="">Select flow...</option>
                                          {workspace.flows.map((f) => (
                                            <option key={f.id} value={f.id}>
                                              {f.name} ({f.triggerEvent})
                                            </option>
                                          ))}
                                        </select>
                                        {selectedFlow && (
                                          <span
                                            title="Protected by per-transaction Flow Idempotency barrier"
                                            className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 rounded shrink-0"
                                          >
                                            <ShieldCheck className="w-3 h-3" />
                                            Idempotent
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    {act.type === 'reject_save' && (
                                      <input
                                        type="text"
                                        value={act.rejectMessage ?? ''}
                                        onChange={(e) =>
                                          updateRuleActions(rule.id, (prev) =>
                                            prev.map((x) =>
                                              x.id === act.id
                                                ? { ...x, rejectMessage: e.target.value }
                                                : x
                                            )
                                          )
                                        }
                                        placeholder="Error message (blocks save atomically)"
                                        className="flex-1 min-w-0 px-2 py-1 text-xs border border-rose-300 rounded bg-white text-rose-800"
                                      />
                                    )}

                                    {act.type === 'mutate_record' && (
                                      <div className="flex-1 flex items-center gap-1.5 min-w-0">
                                        <select
                                          value={act.operation ?? 'update'}
                                          onChange={(e) =>
                                            updateRuleActions(rule.id, (prev) =>
                                              prev.map((x) =>
                                                x.id === act.id
                                                  ? {
                                                      ...x,
                                                      operation: e.target.value as
                                                        | 'create'
                                                        | 'update',
                                                    }
                                                  : x
                                              )
                                            )
                                          }
                                          className="px-1.5 py-1 text-[11px] border border-slate-300 rounded bg-white"
                                        >
                                          <option value="update">Update</option>
                                          <option value="create">Create</option>
                                        </select>
                                        <select
                                          value={act.targetCollectionId ?? ''}
                                          onChange={(e) =>
                                            updateRuleActions(rule.id, (prev) =>
                                              prev.map((x) =>
                                                x.id === act.id
                                                  ? { ...x, targetCollectionId: e.target.value }
                                                  : x
                                              )
                                            )
                                          }
                                          className="flex-1 min-w-0 px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                                        >
                                          {workspace.collections.map((c) => (
                                            <option key={c.id} value={c.id}>
                                              {c.id}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    )}

                                    {act.type === 'control_flow' && (
                                      <div className="flex-1 flex items-center gap-1.5 min-w-0">
                                        <select
                                          value={act.controlAction ?? 'close'}
                                          onChange={(e) =>
                                            updateRuleActions(rule.id, (prev) =>
                                              prev.map((x) =>
                                                x.id === act.id
                                                  ? {
                                                      ...x,
                                                      controlAction: e.target.value as FlowControlAction,
                                                    }
                                                  : x
                                              )
                                            )
                                          }
                                          className="px-2 py-1 text-[11px] font-semibold border border-amber-300 rounded bg-white text-amber-800"
                                        >
                                          <option value="close">Close Wait/Gate</option>
                                          <option value="skip">Skip Wait/Gate</option>
                                          <option value="terminate">Terminate Process</option>
                                        </select>
                                        <select
                                          value={act.controlTargetMode ?? 'bound_record'}
                                          onChange={(e) =>
                                            updateRuleActions(rule.id, (prev) =>
                                              prev.map((x) =>
                                                x.id === act.id
                                                  ? {
                                                      ...x,
                                                      controlTargetMode: e.target.value as
                                                        | 'bound_record'
                                                        | 'process_id'
                                                        | 'node_transaction_id',
                                                    }
                                                  : x
                                              )
                                            )
                                          }
                                          className="flex-1 min-w-0 px-2 py-1 text-[11px] border border-slate-300 rounded bg-white"
                                        >
                                          <option value="bound_record">Target: Bound Record ID</option>
                                          <option value="process_id">Target: flow_process_id</option>
                                          <option value="node_transaction_id">
                                            Target: flow_node_transaction_id
                                          </option>
                                        </select>
                                      </div>
                                    )}

                                    {actions.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateRuleActions(rule.id, (prev) =>
                                            prev.filter((x) => x.id !== act.id)
                                          )
                                        }
                                        className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>

                                  {act.type === 'control_flow' && (
                                    <div className="flex flex-wrap items-center gap-1.5 pl-1 pt-0.5">
                                      {(act.controlTargetMode ?? 'bound_record') !== 'bound_record' && (
                                        <div className="flex items-center gap-1 flex-1 min-w-[180px]">
                                          <div className="flex-1 min-w-0">
                                            <LightCodeEditor
                                              value={act.controlTargetExpr ?? ''}
                                              onChange={(next) =>
                                                updateRuleActions(rule.id, (prev) =>
                                                  prev.map((x) =>
                                                    x.id === act.id
                                                      ? { ...x, controlTargetExpr: next }
                                                      : x
                                                  )
                                                )
                                              }
                                              language="template"
                                              compact
                                              showLintPanel={false}
                                              placeholder={
                                                act.controlTargetMode === 'process_id'
                                                  ? '{{record.flow_process_id}} or proc_...'
                                                  : '{{record.flow_node_transaction_id}} or ntx_...'
                                              }
                                            />
                                          </div>
                                          <TokenHelperButton
                                            variableGroups={variableGroups}
                                            onInsert={(tok) =>
                                              updateRuleActions(rule.id, (prev) =>
                                                prev.map((x) =>
                                                  x.id === act.id
                                                    ? {
                                                        ...x,
                                                        controlTargetExpr: `${x.controlTargetExpr ?? ''}${tok}`,
                                                      }
                                                    : x
                                                )
                                              )
                                            }
                                          />
                                        </div>
                                      )}
                                      <select
                                        value={act.controlFlowId ?? ''}
                                        onChange={(e) =>
                                          updateRuleActions(rule.id, (prev) =>
                                            prev.map((x) =>
                                              x.id === act.id
                                                ? { ...x, controlFlowId: e.target.value }
                                                : x
                                            )
                                          )
                                        }
                                        className="px-1.5 py-0.5 text-[11px] font-mono border border-slate-300 rounded bg-white max-w-[160px]"
                                      >
                                        <option value="">Any Matching Flow</option>
                                        {workspace.flows.map((f) => (
                                          <option key={f.id} value={f.id}>
                                            Flow: {f.name}
                                          </option>
                                        ))}
                                      </select>
                                      <input
                                        type="text"
                                        value={act.controlNote ?? ''}
                                        onChange={(e) =>
                                          updateRuleActions(rule.id, (prev) =>
                                            prev.map((x) =>
                                              x.id === act.id
                                                ? { ...x, controlNote: e.target.value }
                                                : x
                                            )
                                          )
                                        }
                                        placeholder="Reason / audit note (optional)"
                                        className="flex-1 min-w-[120px] px-1.5 py-0.5 text-[11px] border border-slate-300 rounded bg-white"
                                      />
                                    </div>
                                  )}

                                  {act.type === 'mutate_record' && (
                                    <div className="flex flex-wrap items-center gap-1.5 pl-1 pt-0.5">
                                      {(act.operation ?? 'update') === 'update' && (
                                        <>
                                          <span className="text-[10px] text-slate-500">Where</span>
                                          <input
                                            type="text"
                                            value={act.matchField ?? 'id'}
                                            onChange={(e) =>
                                              updateRuleActions(rule.id, (prev) =>
                                                prev.map((x) =>
                                                  x.id === act.id
                                                    ? { ...x, matchField: e.target.value }
                                                    : x
                                                )
                                              )
                                            }
                                            placeholder="id"
                                            className="w-20 px-1.5 py-0.5 text-[11px] font-mono border border-slate-300 rounded bg-white"
                                          />
                                          <span className="text-[10px] text-slate-400">==</span>
                                          <div className="w-32">
                                            <LightCodeEditor
                                              value={act.matchValueExpr ?? ''}
                                              onChange={(next) =>
                                                updateRuleActions(rule.id, (prev) =>
                                                  prev.map((x) =>
                                                    x.id === act.id
                                                      ? { ...x, matchValueExpr: next }
                                                      : x
                                                  )
                                                )
                                              }
                                              language="template"
                                              compact
                                              showLintPanel={false}
                                              placeholder="{{record.vendor_id}}"
                                            />
                                          </div>
                                        </>
                                      )}
                                      <span className="text-[10px] text-slate-500">Set</span>
                                      <input
                                        type="text"
                                        value={act.targetField ?? ''}
                                        onChange={(e) =>
                                          updateRuleActions(rule.id, (prev) =>
                                            prev.map((x) =>
                                              x.id === act.id
                                                ? { ...x, targetField: e.target.value }
                                                : x
                                            )
                                          )
                                        }
                                        placeholder="field"
                                        className="w-24 px-1.5 py-0.5 text-[11px] font-mono border border-slate-300 rounded bg-white"
                                      />
                                      <span className="text-[10px] text-slate-400">=</span>
                                      <div className="flex-1 min-w-[110px]">
                                        <LightCodeEditor
                                          value={act.value ?? ''}
                                          onChange={(next) =>
                                            updateRuleActions(rule.id, (prev) =>
                                              prev.map((x) =>
                                                x.id === act.id ? { ...x, value: next } : x
                                              )
                                            )
                                          }
                                          language="template"
                                          compact
                                          showLintPanel={false}
                                          placeholder="Value or {{expr}}"
                                        />
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right 4 Columns: Live Aggregate + Rule Simulator + Idempotency Preview */}
              <div className="lg:col-span-4 space-y-4">
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <Play className="w-4 h-4 text-blue-600" />
                      <h3 className="text-sm font-semibold text-slate-900">Live Simulator</h3>
                    </div>

                    {boundRecords.length > 0 && (
                      <select
                        aria-label="Load existing record"
                        defaultValue=""
                        onChange={(e) => {
                          const found = boundRecords.find((r) => r.id === e.target.value);
                          if (found) setSimPayload({ ...found });
                        }}
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded bg-slate-50 text-slate-700 max-w-[140px]"
                      >
                        <option value="" disabled>
                          Load record...
                        </option>
                        {boundRecords.map((rec) => (
                          <option key={rec.id} value={rec.id}>
                            {String(
                              boundCollection ? rec[boundCollection.displayField] ?? rec.id : rec.id
                            )}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                    {simulatorFields.map((sf) => {
                      const schemaField = boundCollection?.fields.find((f) => f.name === sf.name);
                      return (
                        <div key={sf.name}>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            {sf.label}{' '}
                            <span className="font-mono text-[11px] text-slate-400">
                              ({sf.name})
                            </span>
                          </label>
                          {sf.type === 'relation' && schemaField?.relationCollectionId ? (
                            <select
                              value={String(simPayload[sf.name] ?? '')}
                              onChange={(e) =>
                                setSimPayload((p) => ({ ...p, [sf.name]: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                            >
                              <option value="">-- Select --</option>
                              {(workspace.records[schemaField.relationCollectionId] ?? []).map(
                                (relRow) => (
                                  <option key={relRow.id} value={relRow.id}>
                                    {String(
                                      relRow[schemaField.relationDisplayField ?? 'name'] ??
                                        relRow.id
                                    )}
                                  </option>
                                )
                              )}
                            </select>
                          ) : sf.type === 'enum' && sf.options?.length ? (
                            <select
                              value={String(simPayload[sf.name] ?? '')}
                              onChange={(e) =>
                                setSimPayload((p) => ({ ...p, [sf.name]: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                            >
                              {sf.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : sf.type === 'boolean' ? (
                            <select
                              value={String(Boolean(simPayload[sf.name]))}
                              onChange={(e) =>
                                setSimPayload((p) => ({
                                  ...p,
                                  [sf.name]: e.target.value === 'true',
                                }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                            >
                              <option value="true">true</option>
                              <option value="false">false</option>
                            </select>
                          ) : (
                            <input
                              type={
                                sf.type === 'number' || sf.type === 'currency'
                                  ? 'number'
                                  : sf.type === 'date'
                                  ? 'date'
                                  : sf.type === 'datetime'
                                  ? 'datetime-local'
                                  : 'text'
                              }
                              step="any"
                              value={
                                simPayload[sf.name] === undefined || simPayload[sf.name] === null
                                  ? ''
                                  : String(simPayload[sf.name])
                              }
                              onChange={(e) =>
                                setSimPayload((p) => ({
                                  ...p,
                                  [sf.name]:
                                    sf.type === 'number' || sf.type === 'currency'
                                      ? Number(e.target.value)
                                      : e.target.value,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md tabular-nums"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Live Resolved Aggregates Preview */}
                  {evalResult && evalResult.aggTraces.length > 0 && (
                    <div className="mt-4 pt-3.5 border-t border-slate-200 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-800">
                        <Layers className="w-3.5 h-3.5" />
                        Resolved Aggregate Variables
                      </div>
                      <div className="bg-indigo-50/70 border border-indigo-200 rounded-md p-2.5 space-y-1.5">
                        {evalResult.aggTraces.map((tr) => (
                          <div
                            key={tr.id}
                            className="flex items-center justify-between gap-2 text-[11px] font-mono"
                          >
                            <span className="text-indigo-700 truncate">
                              agg.{tr.alias}
                            </span>
                            <span className="font-semibold text-indigo-950 truncate">
                              {tr.previewText}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Evaluated Output & Atomic Action Preview */}
                  <div className="mt-4 pt-4 border-t border-slate-200 space-y-2.5">
                    <div className="text-xs font-semibold text-slate-700">
                      Resulting Actions &amp; Flow Dispatch
                    </div>

                    {evalResult?.rejectedMessage && (
                      <div className="bg-rose-50 border border-rose-300 rounded-md p-3 flex items-start gap-2 text-xs text-rose-800">
                        <AlertOctagon className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        <div>
                          <div className="font-semibold">Atomic Save Blocked</div>
                          <div>{evalResult.rejectedMessage}</div>
                        </div>
                      </div>
                    )}

                    {evalResult && evalResult.matchedRuleIds.length > 0 ? (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-md p-3 space-y-1.5">
                        <div className="text-xs font-semibold text-emerald-800">
                          Matched ({evalResult.matchedRuleIds.length}):{' '}
                          {evalResult.rowTraces
                            .filter((rt) => rt.matched)
                            .map((rt) => rt.ruleName)
                            .join(', ')}
                        </div>
                        {Object.entries(evalResult.outputs).map(([k, v]) => (
                          <div
                            key={k}
                            className="flex items-center justify-between text-xs font-mono"
                          >
                            <span className="text-emerald-700">{k}</span>
                            <span className="font-semibold text-emerald-950">{v}</span>
                          </div>
                        ))}
                        {evalResult.mutateRequests.map((m, idx) => (
                          <div
                            key={idx}
                            className="text-[11px] font-mono text-teal-800 bg-teal-50/90 border border-teal-200 rounded px-2 py-1"
                          >
                            {m.operation.toUpperCase()} {m.targetCollectionId}.{m.targetField} ={' '}
                            {String(m.value)}
                          </div>
                        ))}
                        {evalResult.controlFlowRequests.map((cf, idx) => (
                          <div
                            key={`cf_${idx}`}
                            className="text-[11px] font-mono text-amber-900 bg-amber-50 border border-amber-300 rounded px-2 py-1"
                          >
                            FLOW_CTRL [{cf.action.toUpperCase()}] {cf.targetMode} = {cf.targetId}
                            {cf.flowId ? ` (flow: ${cf.flowId})` : ''}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bg-slate-100 border border-slate-200 rounded-md p-3 text-xs text-slate-600">
                        No rule row matched the current test input.
                      </div>
                    )}

                    {/* Idempotent Flow Dispatch Preview (Light Theme) */}
                    {simulatedDispatchQueue.length > 0 && !evalResult?.rejectedMessage && (
                      <div className="bg-blue-50/70 border border-blue-200 text-slate-800 rounded-md p-3 space-y-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-800">
                          <Zap className="w-3.5 h-3.5 text-blue-600" />
                          Atomic Flow Queue (Idempotent)
                        </div>
                        {simulatedDispatchQueue.map((item) => (
                          <div
                            key={item.flow.id}
                            className="bg-white border border-blue-200/80 rounded p-2 text-[11px] space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 font-mono">
                              <span className="font-semibold text-slate-900 truncate">
                                {item.flow.name}
                              </span>
                              <span className="text-emerald-700 font-semibold shrink-0">RUN 1x</span>
                            </div>
                            <div className="text-slate-600 text-[10px]">
                              Trigger: {item.primaryTriggeredBy}
                            </div>
                            {item.suppressedTriggers.length > 0 && (
                              <div className="text-amber-700 text-[10px] font-mono">
                                Deduped overlap: {item.suppressedTriggers.join(' · ')}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Step-by-Step Condition Evaluation Trace */}
                {evalResult && (
                  <div className="bg-white border border-slate-200 rounded-lg p-5">
                    <h4 className="text-xs font-semibold text-slate-800 mb-3">
                      Step-by-Step Evaluation Trace
                    </h4>
                    <div className="space-y-2.5">
                      {evalResult.rowTraces.map((rt, idx) => (
                        <div
                          key={rt.ruleId}
                          className={`p-2.5 rounded-md border text-xs ${
                            rt.matched
                              ? 'bg-emerald-50/70 border-emerald-300'
                              : rt.suppressedByFirstMatch
                              ? 'bg-amber-50/60 border-amber-200'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 font-medium">
                            <span className="text-slate-900 truncate">
                              #{idx + 1} {rt.ruleName}
                            </span>
                            <span
                              className={`text-[11px] font-mono font-semibold ${
                                !rt.enabled
                                  ? 'text-slate-400'
                                  : rt.matched
                                  ? 'text-emerald-700'
                                  : rt.suppressedByFirstMatch
                                  ? 'text-amber-700'
                                  : 'text-slate-400'
                              }`}
                            >
                              {!rt.enabled
                                ? 'DISABLED'
                                : rt.matched
                                ? 'MATCHED'
                                : rt.suppressedByFirstMatch
                                ? 'SUPPRESSED'
                                : 'NO MATCH'}
                            </span>
                          </div>
                          <div className="mt-1.5 space-y-1">
                            {rt.conditions.map((ct) => (
                              <div
                                key={ct.conditionId}
                                className="flex items-center justify-between gap-2 text-[11px] font-mono"
                              >
                                <span className="text-slate-600 truncate">
                                  {ct.field} ({String(ct.actual ?? '∅')}) {ct.operator}{' '}
                                  {ct.operator === 'is_empty' || ct.operator === 'is_not_empty'
                                    ? ''
                                    : ct.compareToType === 'variable'
                                    ? `${ct.expected} (${String(ct.resolvedExpected ?? '∅')})`
                                    : String(ct.resolvedExpected ?? ct.expected)}
                                </span>
                                {ct.passed ? (
                                  <span className="inline-flex items-center gap-0.5 text-emerald-700 shrink-0">
                                    <CheckCircle2 className="w-3 h-3" />
                                    PASS
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 text-rose-600 shrink-0">
                                    <XCircle className="w-3 h-3" />
                                    FAIL
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Create Decision Table Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-semibold text-slate-900">New Decision Table</h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTable} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Decision Table Name
                </label>
                <input
                  type="text"
                  required
                  value={newTableName}
                  onChange={(e) => setNewTableName(e.target.value)}
                  placeholder="e.g. Asset_Depreciation_Rules"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Bind to Collection
                </label>
                <select
                  value={newTableColId}
                  onChange={(e) => setNewTableColId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  {workspace.collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Create Table
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
