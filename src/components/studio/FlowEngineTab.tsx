import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDownToLine,
  Ban,
  Bell,
  Bug,
  CheckCircle2,
  CircleDot,
  Clock,
  Code2,
  Copy,
  Database,
  FileCheck2,
  GitBranch,
  Globe,
  Hourglass,
  KeyRound,
  Layers,
  LayoutGrid,
  Lock,
  Mail,
  Maximize2,
  Play,
  Plus,
  Radio,
  Reply,
  RotateCcw,
  Scale,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  SkipForward,
  Split,
  Trash2,
  UserCheck,
  Wand2,
  Workflow,
  X,
  XCircle,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  applyFlowControlCommands,
  checkApprovalMatrixAclAlignment,
  controlFlowTransaction,
  executeFlowPipeline,
  getGroupPathLabel,
  getWorkspaceRoles,
  replayFlowFromFailedStep,
  resolveApprovalTask,
  resolveFieldDefaultValue,
} from '../../engine/coreEngine';
import {
  decryptVaultSecret,
  encryptVaultSecret,
  preloadVaultSecrets,
} from '../../engine/cryptoVault';
import {
  deriveConditionExpression,
  evalConditionExpression,
  evalDateTimeExpression,
  evaluateSwitchCases,
  getConditionNodeBranches,
  lintNodeRedScript,
  normalizeAuthScheme,
  ScriptLintDiagnostic,
  validateConditionExpression,
  validateDateTimeExpression,
  validateFlowIntegrity,
} from '../../engine/flowRuntime';
import {
  CoreGridRecord,
  CoreGridWorkspace,
  EncryptedSecretEnvelope,
  FlowBranchLabel,
  FlowEdge,
  FlowNode,
  FlowNodeType,
  FlowRunLog,
  FlowSchema,
  FlowTriggerEvent,
  IntegrationKind,
  NodeRedMessage,
  RoleId,
  SwitchCaseOperator,
  SwitchCaseRule,
} from '../../types/coregrid';
import { LightCodeEditor } from '../common/LightCodeEditor';
import { IntegrationsVaultPanel } from './IntegrationsVaultPanel';

interface FlowEngineTabProps {
  workspace: CoreGridWorkspace;
  role: RoleId;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
}

const NODE_WIDTH = 228;
const NODE_HEIGHT = 92;

interface NodeCatalogEntry {
  type: FlowNodeType;
  category: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeClass: string;
}

const NODE_CATALOG: NodeCatalogEntry[] = [
  // Inputs & REST API
  {
    type: 'http_request',
    category: 'Inputs & REST API',
    title: 'HTTP Request',
    subtitle: 'Inbound REST endpoint + Auth',
    icon: ArrowDownToLine,
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    type: 'http_response',
    category: 'Inputs & REST API',
    title: 'HTTP Response',
    subtitle: 'Set status, headers & body',
    icon: Reply,
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    type: 'mqtt_in',
    category: 'Inputs & REST API',
    title: 'MQTT Subscribe',
    subtitle: 'Inbound MQTT topic push',
    icon: Radio,
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  // Logic & Scripting
  {
    type: 'function',
    category: 'Logic & Script',
    title: 'Function (Script)',
    subtitle: 'JS script on msg.payload',
    icon: Code2,
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    type: 'rule_eval',
    category: 'Logic & Script',
    title: 'Rule Eval',
    subtitle: 'Run Decision Table',
    icon: Scale,
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    type: 'condition',
    category: 'Logic & Script',
    title: 'Condition / Switch',
    subtitle: 'Boolean expr or Switch case',
    icon: GitBranch,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    type: 'transform',
    category: 'Logic & Script',
    title: 'Change / Map',
    subtitle: 'Set msg.* / payload field',
    icon: Wand2,
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  // Sequence & Modular Subflows
  {
    type: 'split',
    category: 'Sequence & Subflow',
    title: 'Split',
    subtitle: 'Split array / items → _parts',
    icon: Split,
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  {
    type: 'batch',
    category: 'Sequence & Subflow',
    title: 'Batch / Join',
    subtitle: 'Collect split parts',
    icon: Layers,
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  {
    type: 'subflow',
    category: 'Sequence & Subflow',
    title: 'Trigger Flow',
    subtitle: 'Modular subflow call',
    icon: Workflow,
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  {
    type: 'delay',
    category: 'Sequence & Subflow',
    title: 'Delay',
    subtitle: 'Pause execution step',
    icon: Clock,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  {
    type: 'wait',
    category: 'Sequence & Subflow',
    title: 'Wait Until (DateTime)',
    subtitle: 'Hold until DateTime expr',
    icon: Hourglass,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  // Human-in-the-Loop
  {
    type: 'approval_wait',
    category: 'Human-in-the-Loop',
    title: 'Approval Gate',
    subtitle: 'Hold for Approve / Reject',
    icon: UserCheck,
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  // Integrations
  {
    type: 'telegram',
    category: 'Integrations',
    title: 'Telegram Bot',
    subtitle: 'Send bot alert / buttons',
    icon: Send,
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    type: 'email',
    category: 'Integrations',
    title: 'SMTP Email',
    subtitle: 'Send templated email',
    icon: Mail,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    type: 'webhook',
    category: 'Integrations',
    title: 'HTTP Webhook',
    subtitle: 'External REST request',
    icon: Globe,
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    type: 'mqtt_out',
    category: 'Integrations',
    title: 'MQTT Publish',
    subtitle: 'Publish to MQTT topic',
    icon: Radio,
    badgeClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
  },
  {
    type: 'notification',
    category: 'Integrations',
    title: 'Team Alert',
    subtitle: 'Slack / Teams message',
    icon: Bell,
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  // Data, Debug & Errors
  {
    type: 'record_mutate',
    category: 'Data & Debug',
    title: 'Mutate Record',
    subtitle: 'Create / update / delete',
    icon: Database,
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    type: 'audit_log',
    category: 'Data & Debug',
    title: 'Audit Log',
    subtitle: 'Write compliance trail',
    icon: FileCheck2,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    type: 'debug',
    category: 'Data & Debug',
    title: 'Debug (msg)',
    subtitle: 'Stream msg to Debug tab',
    icon: Bug,
    badgeClass: 'bg-lime-50 text-lime-700 border-lime-300',
  },
  {
    type: 'catch_error',
    category: 'Error Handling',
    title: 'Catch Error',
    subtitle: 'Global exception handler',
    icon: ShieldX,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-300',
  },
];

const PALETTE_CATEGORIES = [
  'Inputs & REST API',
  'Logic & Script',
  'Sequence & Subflow',
  'Human-in-the-Loop',
  'Integrations',
  'Data & Debug',
  'Error Handling',
];

const TRIGGER_OPTIONS: Array<{ value: FlowTriggerEvent; label: string }> = [
  { value: 'onCreate', label: 'onCreate (DB)' },
  { value: 'onUpdate', label: 'onUpdate (DB)' },
  { value: 'onDelete', label: 'onDelete (DB)' },
  { value: 'onRuleMatch', label: 'onRuleMatch (Rule)' },
  { value: 'http_in', label: 'HTTP In (REST)' },
  { value: 'webhook_in', label: 'Webhook In' },
  { value: 'mqtt_in', label: 'MQTT Subscribe' },
  { value: 'manual', label: 'Manual / Inject' },
];

function getNodeMeta(type: FlowNodeType): NodeCatalogEntry {
  if (type === 'trigger') {
    return {
      type: 'trigger',
      category: 'Inputs',
      title: 'Trigger / Inject',
      subtitle: 'Entry msg source',
      icon: Zap,
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    };
  }
  return (
    NODE_CATALOG.find((c) => c.type === type) ?? {
      type,
      category: 'Logic & Script',
      title: type,
      subtitle: 'Step',
      icon: Zap,
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    }
  );
}

function getNodeStatusInRun(run: FlowRunLog | undefined, nodeId: string) {
  return run?.steps.find((s) => s.nodeId === nodeId)?.status;
}

function buildSchemaSamplePayload(
  workspace: CoreGridWorkspace,
  collectionId: string
): CoreGridRecord {
  const existing = (workspace.records[collectionId] ?? [])[0];
  if (existing) return { ...existing };

  const col = workspace.collections.find((c) => c.id === collectionId);
  const sample: CoreGridRecord = { id: `sim_${Date.now()}` };
  const recCount = (workspace.records[collectionId] ?? []).length;
  col?.fields.forEach((f) => {
    sample[f.name] = resolveFieldDefaultValue(f, {
      collectionId,
      recordCount: recCount,
    });
  });
  return sample;
}

function getNodeHeight(node: FlowNode): number {
  if (node.type === 'condition' && node.config.mode === 'switch') {
    const branches = getConditionNodeBranches(node);
    return Math.max(NODE_HEIGHT, 54 + Math.max(1, branches.length) * 22);
  }
  return NODE_HEIGHT;
}

function getSourcePortCoords(node: FlowNode, branchLabel?: FlowBranchLabel) {
  const x = node.position.x + NODE_WIDTH;
  if (node.type === 'condition') {
    if (node.config.mode === 'switch') {
      const branches = getConditionNodeBranches(node);
      const idx = branchLabel ? branches.indexOf(branchLabel) : 0;
      const safeIdx = idx >= 0 ? idx : 0;
      return { x, y: node.position.y + 42 + safeIdx * 22 };
    }
    const y = branchLabel === 'False' ? node.position.y + 64 : node.position.y + 30;
    return { x, y };
  }
  if (node.type === 'approval_wait') {
    const y = branchLabel === 'Rejected' ? node.position.y + 64 : node.position.y + 30;
    return { x, y };
  }
  return { x, y: node.position.y + getNodeHeight(node) / 2 };
}

function getTargetPortCoords(node: FlowNode) {
  return { x: node.position.x, y: node.position.y + getNodeHeight(node) / 2 };
}

function computeBezierPath(sx: number, sy: number, dx: number, dy: number) {
  const dist = Math.max(60, Math.abs(dx - sx) * 0.5);
  return `M ${sx} ${sy} C ${sx + dist} ${sy}, ${dx - dist} ${dy}, ${dx} ${dy}`;
}

function computeAutoLayout(flow: FlowSchema): FlowNode[] {
  const depth = new Map<string, number>();
  const rootNodes = flow.nodes.filter(
    (n) =>
      n.type === 'trigger' ||
      n.type === 'http_request' ||
      n.type === 'mqtt_in' ||
      n.type === 'catch_error'
  );
  const seeds = rootNodes.length > 0 ? rootNodes : flow.nodes.slice(0, 1);
  if (seeds.length === 0) return flow.nodes;

  const queue: string[] = [];
  seeds.forEach((s) => {
    depth.set(s.id, 0);
    queue.push(s.id);
  });

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const d = depth.get(curr) ?? 0;
    const outgoing = flow.edges.filter((e) => e.source === curr);
    for (const edge of outgoing) {
      const nextDepth = d + 1;
      if ((depth.get(edge.target) ?? -1) < nextDepth && nextDepth <= flow.nodes.length) {
        depth.set(edge.target, nextDepth);
        queue.push(edge.target);
      }
    }
  }

  let maxDepth = 0;
  depth.forEach((v) => {
    if (v > maxDepth) maxDepth = v;
  });
  flow.nodes.forEach((n) => {
    if (!depth.has(n.id)) {
      maxDepth += 1;
      depth.set(n.id, maxDepth);
    }
  });

  const columns = new Map<number, FlowNode[]>();
  flow.nodes.forEach((n) => {
    const colIdx = depth.get(n.id) ?? 0;
    const list = columns.get(colIdx) ?? [];
    list.push(n);
    columns.set(colIdx, list);
  });

  const COL_GAP = 290;
  const ROW_GAP = 132;
  const START_X = 50;
  const CENTER_Y = 185;

  const positioned = new Map<string, { x: number; y: number }>();
  columns.forEach((nodesInCol, colIdx) => {
    const totalHeight = (nodesInCol.length - 1) * ROW_GAP;
    const startY = CENTER_Y - totalHeight / 2;
    nodesInCol.forEach((n, idx) => {
      positioned.set(n.id, {
        x: START_X + colIdx * COL_GAP,
        y: Math.max(30, Math.round(startY + idx * ROW_GAP)),
      });
    });
  });

  return flow.nodes.map((n, idx) => ({
    ...n,
    stepNumber: idx + 1,
    position: positioned.get(n.id) ?? n.position,
  }));
}

export const FlowEngineTab: React.FC<FlowEngineTabProps> = ({
  workspace,
  role,
  onUpdateWorkspace,
}) => {
  const [selectedFlowId, setSelectedFlowId] = useState<string>(workspace.flows[0]?.id ?? '');
  const [inspectedNodeId, setInspectedNodeId] = useState<string | null>(
    workspace.flows[0]?.nodes[0]?.id ?? null
  );
  const [sidebarTab, setSidebarTab] = useState<'config' | 'debug' | 'integrity' | 'approvals'>(
    'config'
  );
  const [selectedRunId, setSelectedRunId] = useState<string>(
    workspace.executionLogs[0]?.id ?? ''
  );
  const [selectedStepIdx, setSelectedStepIdx] = useState<number>(0);
  const [replayJsonText, setReplayJsonText] = useState<string>('');
  const [replayError, setReplayError] = useState<string | null>(null);

  // Test Trigger / HTTP API Tester Modal state
  const [showTestModal, setShowTestModal] = useState(false);
  const [testTopic, setTestTopic] = useState('');
  const [testPayloadJson, setTestPayloadJson] = useState('');
  const [testPayloadError, setTestPayloadError] = useState<string | null>(null);
  const [testHttpMethod, setTestHttpMethod] = useState('POST');
  const [testHttpPath, setTestHttpPath] = useState('');
  const [testHttpHeadersJson, setTestHttpHeadersJson] = useState('{\n  "Content-Type": "application/json"\n}');
  const [testHttpQueryJson, setTestHttpQueryJson] = useState('{}');

  // Integration Vault drawer state
  const [vaultOpen, setVaultOpen] = useState(false);
  const [vaultFilterKind, setVaultFilterKind] = useState<IntegrationKind | 'all'>('all');

  // New Flow modal
  const [showNewFlowModal, setShowNewFlowModal] = useState(false);
  const [newFlowName, setNewFlowName] = useState('');
  const [newFlowColId, setNewFlowColId] = useState(workspace.collections[0]?.id ?? '');
  const [newFlowEvent, setNewFlowEvent] = useState<FlowTriggerEvent>('onCreate');
  const [newFlowTemplate, setNewFlowTemplate] = useState<
    'standard' | 'approval' | 'batch_script' | 'rest_api'
  >('standard');

  // Interactive Canvas Pan, Zoom, Node Drag & Edge Wiring State
  const viewportRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number>(0.85);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 24, y: 40 });
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ mouseX: number; mouseY: number; panX: number; panY: number } | null>(
    null
  );

  const draggingNodeRef = useRef<{
    nodeId: string;
    startMouseX: number;
    startMouseY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const [connectingFrom, setConnectingFrom] = useState<{
    nodeId: string;
    branchLabel?: FlowBranchLabel;
  } | null>(null);
  const [wireCursor, setWireCursor] = useState<{ x: number; y: number } | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  useEffect(() => {
    if (!workspace.flows.some((f) => f.id === selectedFlowId)) {
      const next = workspace.flows[0];
      setSelectedFlowId(next?.id ?? '');
      setInspectedNodeId(next?.nodes[0]?.id ?? null);
    }
  }, [workspace.flows, selectedFlowId]);

  useEffect(() => {
    if (!workspace.collections.some((c) => c.id === newFlowColId)) {
      setNewFlowColId(workspace.collections[0]?.id ?? '');
    }
  }, [workspace.collections, newFlowColId]);

  // Preload encrypted Vault & node-level secrets into runtime cache for HTTP Auth & MQTT
  useEffect(() => {
    void preloadVaultSecrets(workspace.integrationConfigs ?? []);
    workspace.flows.forEach((f) => {
      f.nodes.forEach((n) => {
        const env = n.config.authSecretEnv as EncryptedSecretEnvelope | undefined;
        if (env && env.ciphertext) {
          void decryptVaultSecret(env);
        }
      });
    });
  }, [workspace.integrationConfigs, workspace.flows]);

  const activeFlow = workspace.flows.find((f) => f.id === selectedFlowId);
  const flowRuns = workspace.executionLogs.filter(
    (r) => !activeFlow || r.flowId === activeFlow.id
  );

  useEffect(() => {
    if (!flowRuns.some((r) => r.id === selectedRunId)) {
      setSelectedRunId(flowRuns[0]?.id ?? '');
    }
  }, [activeFlow?.id, workspace.executionLogs.length]);

  const activeRun = flowRuns.find((r) => r.id === selectedRunId) ?? flowRuns[0];

  const integrityIssues = useMemo(() => {
    if (!activeFlow) return [];
    return validateFlowIntegrity(activeFlow, workspace);
  }, [activeFlow, workspace]);

  const errorIssues = integrityIssues.filter((i) => i.severity === 'error');
  const warningIssues = integrityIssues.filter((i) => i.severity === 'warning');
  const errorNodeIds = new Set(errorIssues.map((i) => i.nodeId).filter(Boolean));
  const warningNodeIds = new Set(warningIssues.map((i) => i.nodeId).filter(Boolean));
  const cyclicEdgeIds = new Set(
    errorIssues.filter((i) => i.code === 'CYCLE_DETECTED').map((i) => i.edgeId).filter(Boolean)
  );

  const pendingApprovals = (workspace.pendingApprovals ?? []).filter((t) => t.status === 'PENDING');
  const activeWaitingTasks = (workspace.waitingTasks ?? []).filter((w) => w.status === 'WAITING');
  const debugLogs = workspace.debugLogs ?? [];

  const fitView = useCallback(() => {
    if (!activeFlow || !viewportRef.current || activeFlow.nodes.length === 0) return;
    const rect = viewportRef.current.getBoundingClientRect();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    activeFlow.nodes.forEach((n) => {
      minX = Math.min(minX, n.position.x);
      minY = Math.min(minY, n.position.y);
      maxX = Math.max(maxX, n.position.x + NODE_WIDTH);
      maxY = Math.max(maxY, n.position.y + getNodeHeight(n));
    });
    const contentW = Math.max(200, maxX - minX);
    const contentH = Math.max(120, maxY - minY);
    const pad = 48;
    const scaleX = (rect.width - pad * 2) / contentW;
    const scaleY = (rect.height - pad * 2) / contentH;
    const nextZoom = Math.min(1.05, Math.max(0.42, Math.min(scaleX, scaleY)));
    const offsetX = (rect.width - contentW * nextZoom) / 2 - minX * nextZoom;
    const offsetY = (rect.height - contentH * nextZoom) / 2 - minY * nextZoom;
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({ x: Math.round(offsetX), y: Math.round(offsetY) });
  }, [activeFlow?.id, activeFlow?.nodes.length]);

  useEffect(() => {
    const timer = setTimeout(() => fitView(), 40);
    return () => clearTimeout(timer);
  }, [activeFlow?.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConnectingFrom(null);
        setWireCursor(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!activeRun) return;
    const failedIdx = activeRun.steps.findIndex((s) => s.status === 'FAILED');
    const waitIdx = activeRun.steps.findIndex((s) => s.status === 'WAITING');
    const idx = failedIdx !== -1 ? failedIdx : waitIdx !== -1 ? waitIdx : 0;
    setSelectedStepIdx(idx);
    const step = activeRun.steps[idx];
    if (step) {
      setReplayJsonText(JSON.stringify(step.inputJson, null, 2));
      setReplayError(null);
    }
  }, [activeRun?.id]);

  const handleSelectStep = (idx: number) => {
    setSelectedStepIdx(idx);
    const step = activeRun?.steps[idx];
    if (step) {
      setReplayJsonText(JSON.stringify(step.inputJson, null, 2));
      setReplayError(null);
    }
  };

  const updateFlow = (updated: FlowSchema) => {
    onUpdateWorkspace({
      ...workspace,
      flows: workspace.flows.map((f) => (f.id === updated.id ? updated : f)),
    });
  };

  const handleDeleteFlow = (flowId: string) => {
    onUpdateWorkspace({
      ...workspace,
      flows: workspace.flows.filter((f) => f.id !== flowId),
      executionLogs: workspace.executionLogs.filter((l) => l.flowId !== flowId),
    });
  };

  const toggleWebhookFailure = (nodeId: string, nextVal: boolean) => {
    if (!activeFlow) return;
    updateFlow({
      ...activeFlow,
      nodes: activeFlow.nodes.map((n) =>
        n.id === nodeId
          ? { ...n, config: { ...n.config, simulateFailure: nextVal } }
          : n
      ),
    });

    const inspectedStep = activeRun?.steps[selectedStepIdx];
    if (inspectedStep && inspectedStep.nodeId === nodeId && inspectedStep.status === 'FAILED') {
      try {
        const parsed = JSON.parse(replayJsonText) as Record<string, unknown>;
        parsed.simulateFailure = nextVal;
        setReplayJsonText(JSON.stringify(parsed, null, 2));
        setReplayError(null);
      } catch {
        // Keep draft intact
      }
    }
  };

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const currentZoom = zoomRef.current;
      const currentPan = panRef.current;
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const nextZoom = Math.min(1.8, Math.max(0.35, Number((currentZoom * factor).toFixed(2))));
      const worldX = (mouseX - currentPan.x) / currentZoom;
      const worldY = (mouseY - currentPan.y) / currentZoom;
      setPan({
        x: Math.round(mouseX - worldX * nextZoom),
        y: Math.round(mouseY - worldY * nextZoom),
      });
      setZoom(nextZoom);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [activeFlow?.id]);

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (connectingFrom) {
      setConnectingFrom(null);
      setWireCursor(null);
      return;
    }
    setIsPanning(true);
    panStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (connectingFrom && viewportRef.current) {
      const rect = viewportRef.current.getBoundingClientRect();
      setWireCursor({
        x: (e.clientX - rect.left - pan.x) / zoom,
        y: (e.clientY - rect.top - pan.y) / zoom,
      });
    }

    if (draggingNodeRef.current && activeFlow) {
      const drag = draggingNodeRef.current;
      const dx = (e.clientX - drag.startMouseX) / zoom;
      const dy = (e.clientY - drag.startMouseY) / zoom;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        drag.moved = true;
      }
      const nextX = Math.round(drag.origX + dx);
      const nextY = Math.round(drag.origY + dy);
      updateFlow({
        ...activeFlow,
        nodes: activeFlow.nodes.map((n) =>
          n.id === drag.nodeId ? { ...n, position: { x: nextX, y: nextY } } : n
        ),
      });
      return;
    }

    if (isPanning && panStartRef.current) {
      const start = panStartRef.current;
      setPan({
        x: start.panX + (e.clientX - start.mouseX),
        y: start.panY + (e.clientY - start.mouseY),
      });
    }
  };

  const handleCanvasMouseUp = () => {
    if (draggingNodeRef.current) {
      const drag = draggingNodeRef.current;
      draggingNodeRef.current = null;
      if (!drag.moved) {
        setInspectedNodeId(drag.nodeId);
        setSidebarTab('config');
      }
    }
    setIsPanning(false);
    panStartRef.current = null;
  };

  const handleStartNodeDrag = (e: React.MouseEvent, node: FlowNode) => {
    e.stopPropagation();
    if (connectingFrom) {
      completeConnection(node.id);
      return;
    }
    draggingNodeRef.current = {
      nodeId: node.id,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      origX: node.position.x,
      origY: node.position.y,
      moved: false,
    };
  };

  const startConnection = (
    e: React.MouseEvent,
    node: FlowNode,
    branchLabel?: FlowBranchLabel
  ) => {
    e.stopPropagation();
    setConnectingFrom({ nodeId: node.id, branchLabel });
    setWireCursor(getSourcePortCoords(node, branchLabel));
  };

  const completeConnection = (targetNodeId: string) => {
    if (!activeFlow || !connectingFrom) return;
    if (connectingFrom.nodeId === targetNodeId) {
      setConnectingFrom(null);
      setWireCursor(null);
      return;
    }
    const filteredEdges = activeFlow.edges.filter(
      (edge) =>
        !(
          edge.source === connectingFrom.nodeId &&
          edge.branchLabel === connectingFrom.branchLabel
        )
    );
    const newEdge: FlowEdge = {
      id: `edge_${Date.now()}`,
      source: connectingFrom.nodeId,
      target: targetNodeId,
      branchLabel: connectingFrom.branchLabel,
    };
    updateFlow({ ...activeFlow, edges: [...filteredEdges, newEdge] });
    setConnectingFrom(null);
    setWireCursor(null);
  };

  const handleDeleteEdge = (e: React.MouseEvent, edgeId: string) => {
    e.stopPropagation();
    if (!activeFlow) return;
    updateFlow({
      ...activeFlow,
      edges: activeFlow.edges.filter((edge) => edge.id !== edgeId),
    });
  };

  const handleAddNode = (nodeType: FlowNodeType) => {
    if (!activeFlow) return;
    const stepNum = activeFlow.nodes.length + 1;
    const lastNode = activeFlow.nodes[activeFlow.nodes.length - 1];
    const nextX = lastNode ? lastNode.position.x + 280 : 80;
    const nextY = lastNode ? lastNode.position.y : 140;
    const meta = getNodeMeta(nodeType);
    const col = workspace.collections.find((c) => c.id === activeFlow.collectionId);
    const firstField = col?.fields[0]?.name ?? 'status';
    const displayKey = col?.displayField ?? firstField;
    const dtForCol = workspace.decisionTables.find(
      (d) => d.collectionId === activeFlow.collectionId
    );
    const otherFlow = workspace.flows.find((f) => f.id !== activeFlow.id);

    let defaultConfig: Record<string, unknown> = {};
    if (nodeType === 'http_request') {
      defaultConfig = {
        method: 'POST',
        path: `/api/v1/${activeFlow.collectionId}`,
        authType: 'none',
        authHeaderName: 'Authorization',
        authUsername: '',
        requiredFields: '',
        validateCollectionSchema: true,
        requestSchemaJson: '',
        validationExpression: '',
        validationErrorMessage: '',
        autoIngestOnWrite: true,
        autoSupplyOnGet: false,
      };
    } else if (nodeType === 'http_response') {
      defaultConfig = {
        statusCode: '{{msg.statusCode}}',
        headersJson: '{\n  "Content-Type": "application/json"\n}',
        bodyMode: 'msg_payload',
        bodyTemplate: '{\n  "ok": true,\n  "data": {{msg.payload}}\n}',
      };
    } else if (nodeType === 'mqtt_in') {
      defaultConfig = {
        brokerUrl: 'mqtts://broker.internal.acme:8883',
        topicPattern: `${activeFlow.collectionId}/+/ingest`,
        qos: 1,
        payloadFormat: 'json',
        autoIngest: true,
      };
    } else if (nodeType === 'catch_error') {
      defaultConfig = {
        scope: 'all',
        targetNodeIds: [],
      };
    } else if (nodeType === 'rule_eval') {
      defaultConfig = { decisionTableId: dtForCol?.id ?? '' };
    } else if (nodeType === 'condition') {
      const numField = col?.fields.find((f) => f.type === 'number' || f.type === 'currency');
      const enumField = col?.fields.find((f) => f.type === 'enum' && (f.options?.length ?? 0) > 0);
      const defaultExpr = numField
        ? `msg.payload.${numField.name} > 1000`
        : enumField
        ? `msg.payload.${enumField.name} == '${enumField.options![0]}'`
        : `msg.payload.${firstField} != ''`;
      defaultConfig = {
        mode: 'expression',
        expression: defaultExpr,
      };
    } else if (nodeType === 'function') {
      defaultConfig = {
        script: `// msg scripting\nconst val = Number(msg.payload.amount || 0);\nif (val > 5000) {\n  msg.payload.priority = 'HIGH';\n  node.warn('High value item detected: ' + val);\n} else {\n  msg.payload.priority = 'NORMAL';\n}\nreturn msg;`,
      };
    } else if (nodeType === 'transform') {
      defaultConfig = {
        targetField: `msg.payload.notes`,
        expression: `Processed {{msg.payload.${displayKey}}} via {{msg.topic}}`,
      };
    } else if (nodeType === 'split') {
      defaultConfig = { splitField: 'items', delimiter: ',' };
    } else if (nodeType === 'batch') {
      defaultConfig = { mode: 'join_parts', batchSize: 10 };
    } else if (nodeType === 'subflow') {
      defaultConfig = { targetFlowId: otherFlow?.id ?? '' };
    } else if (nodeType === 'approval_wait') {
      defaultConfig = {
        assigneeRole: 'Manager',
        waitMode: 'manual_or_status',
        watchField: 'status',
        approveStatusValue: 'Approved',
        rejectStatusValue: 'Rejected',
        instructions: `Review {{msg.payload.${displayKey}}} and approve or reject to continue pipeline.`,
      };
    } else if (nodeType === 'telegram') {
      defaultConfig = {
        botTokenRef: 'TELEGRAM_BOT_TOKEN',
        chatId: '@ops_approvals_channel',
        parseMode: 'Markdown',
        includeApproveButtons: true,
        messageTemplate: `*CoreGrid Workflow*\nTopic: \`{{msg.topic}}\`\nRecord: {{msg.payload.${displayKey}}}\nStatus: {{msg.payload.status}}`,
      };
    } else if (nodeType === 'email') {
      defaultConfig = {
        to: 'approvers@acme.io',
        cc: '',
        subject: `[CoreGrid] {{msg.payload.${displayKey}}} Action Required`,
        bodyTemplate: `Hello,\n\nWorkflow topic {{msg.topic}} received record {{msg.payload.${displayKey}}}.\nStatus: {{msg.payload.status}}`,
      };
    } else if (nodeType === 'mqtt_out') {
      defaultConfig = {
        brokerUrl: 'mqtts://broker.internal.acme:8883',
        topic: `${activeFlow.collectionId}/events`,
        qos: 1,
        retain: false,
      };
    } else if (nodeType === 'webhook') {
      defaultConfig = {
        url: 'https://api.internal.example/hooks/sync',
        method: 'POST',
        timeoutMs: 3000,
        simulateFailure: false,
      };
    } else if (nodeType === 'record_mutate') {
      defaultConfig = {
        targetCollectionId: activeFlow.collectionId,
        operation: 'update',
        field: 'status',
        value: 'Approved',
        recordIdExpr: '{{msg.payload.id}}',
      };
    } else if (nodeType === 'notification') {
      defaultConfig = {
        channel: 'Slack',
        recipient: '#ops-approvals',
        subject: `Alert: {{msg.payload.${displayKey}}}`,
        message: 'Pipeline reached notification step.',
      };
    } else if (nodeType === 'delay') {
      defaultConfig = { delayMs: 500, unit: 'ms' };
    } else if (nodeType === 'wait') {
      defaultConfig = { waitUntilExpr: 'now() + 5m', skipIfPast: true };
    } else if (nodeType === 'debug') {
      defaultConfig = { propertyPath: 'msg.payload', level: 'info' };
    } else if (nodeType === 'audit_log') {
      defaultConfig = {
        targetCollectionId:
          workspace.collections.find((c) => c.id === 'audit_logs')?.id ?? activeFlow.collectionId,
        eventName: `${activeFlow.collectionId.toUpperCase()}_EVENT`,
        summaryTemplate: `Executed ${activeFlow.name} via {{msg.topic}}`,
      };
    }

    const isRootNode = ['http_request', 'mqtt_in', 'catch_error'].includes(nodeType);
    const rootCount = activeFlow.nodes.filter((n) =>
      ['trigger', 'http_request', 'mqtt_in', 'catch_error'].includes(n.type)
    ).length;

    const newNode: FlowNode = {
      id: `node_${Date.now()}`,
      stepNumber: stepNum,
      type: nodeType,
      label: `${stepNum}. ${meta.title}`,
      position: isRootNode ? { x: 50, y: 135 + rootCount * 145 } : { x: nextX, y: nextY },
      config: defaultConfig,
    };

    const nextEdges = [...activeFlow.edges];
    if (
      lastNode &&
      !isRootNode &&
      !['condition', 'approval_wait', 'catch_error', 'http_response'].includes(lastNode.type)
    ) {
      const hasOutgoing = nextEdges.some((e) => e.source === lastNode.id);
      if (!hasOutgoing) {
        nextEdges.push({
          id: `edge_${Date.now()}`,
          source: lastNode.id,
          target: newNode.id,
        });
      }
    }

    updateFlow({
      ...activeFlow,
      nodes: [...activeFlow.nodes, newNode],
      edges: nextEdges,
    });
    setInspectedNodeId(newNode.id);
    setSidebarTab('config');
  };

  const handleDuplicateNode = (e: React.MouseEvent, node: FlowNode) => {
    e.stopPropagation();
    if (!activeFlow || node.type === 'trigger') return;
    const stepNum = activeFlow.nodes.length + 1;
    const copy: FlowNode = {
      ...node,
      id: `node_${Date.now()}`,
      stepNumber: stepNum,
      label: `${node.label} (Copy)`,
      position: { x: node.position.x + 40, y: node.position.y + 115 },
      config: { ...node.config },
    };
    updateFlow({ ...activeFlow, nodes: [...activeFlow.nodes, copy] });
  };

  const handleDeleteNode = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    if (!activeFlow) return;
    const node = activeFlow.nodes.find((n) => n.id === nodeId);
    if (!node || node.type === 'trigger') return;
    updateFlow({
      ...activeFlow,
      nodes: activeFlow.nodes.filter((n) => n.id !== nodeId),
      edges: activeFlow.edges.filter(
        (edge) => edge.source !== nodeId && edge.target !== nodeId
      ),
    });
    if (inspectedNodeId === nodeId) setInspectedNodeId(null);
  };

  const handleAutoLayout = () => {
    if (!activeFlow) return;
    const arranged = computeAutoLayout(activeFlow);
    updateFlow({ ...activeFlow, nodes: arranged });
    setTimeout(() => fitView(), 30);
  };

  const openTestTriggerModal = () => {
    if (!activeFlow) return;
    const sample = buildSchemaSamplePayload(workspace, activeFlow.collectionId);
    const httpEntry = activeFlow.nodes.find((n) => n.type === 'http_request');
    const mqttEntry = activeFlow.nodes.find((n) => n.type === 'mqtt_in');

    if (httpEntry) {
      const method = String(httpEntry.config.method ?? 'POST').toUpperCase();
      const path = String(httpEntry.config.path ?? `/api/v1/${activeFlow.collectionId}`);
      setTestHttpMethod(method);
      setTestHttpPath(path);
      setTestTopic(`${method} ${path}`);

      const cfgId = String(httpEntry.config.integrationConfigId ?? '').trim();
      const boundCfg = cfgId
        ? (workspace.integrationConfigs ?? []).find((c) => c.id === cfgId && c.kind === 'webhook')
        : undefined;
      const useVaultAuth =
        Boolean(boundCfg) && (httpEntry.config.authType === 'inherit' || !httpEntry.config.authType);
      const scheme = normalizeAuthScheme(
        useVaultAuth
          ? String(boundCfg?.settings?.authType ?? 'none')
          : String(httpEntry.config.authType ?? 'none')
      );
      const headerName = String(
        (useVaultAuth ? boundCfg?.settings?.authHeaderName : httpEntry.config.authHeaderName) ||
          (scheme === 'api_key' ? 'X-API-Key' : 'Authorization')
      );
      const defaultHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
      if (scheme === 'bearer') defaultHeaders[headerName] = 'Bearer <paste-token>';
      else if (scheme === 'basic') defaultHeaders[headerName] = 'Basic <base64(user:pass)>';
      else if (scheme === 'api_key') defaultHeaders[headerName] = '<paste-api-key>';
      setTestHttpHeadersJson(JSON.stringify(defaultHeaders, null, 2));
      setTestHttpQueryJson('{}');
    } else if (mqttEntry) {
      const pattern = String(mqttEntry.config.topicPattern ?? `${activeFlow.collectionId}/ingest`);
      setTestTopic(pattern.replace(/#/g, 'events/01').replace(/\+/g, 'device_01'));
    } else {
      setTestTopic(`${activeFlow.collectionId}/${activeFlow.triggerEvent}`);
    }

    setTestPayloadJson(JSON.stringify(sample, null, 2));
    setTestPayloadError(null);
    setShowTestModal(true);
  };

  const handleExecuteTestTrigger = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFlow) return;
    try {
      await preloadVaultSecrets(workspace.integrationConfigs ?? []);
      for (const n of activeFlow.nodes) {
        const env = n.config.authSecretEnv as EncryptedSecretEnvelope | undefined;
        if (env && env.ciphertext) {
          await decryptVaultSecret(env);
        }
      }

      const parsed = JSON.parse(testPayloadJson) as CoreGridRecord;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setTestPayloadError('msg.payload must be a JSON object.');
        return;
      }

      const httpEntry = activeFlow.nodes.find((n) => n.type === 'http_request');
      let parsedHeaders: Record<string, string> | undefined;
      let parsedQuery: Record<string, string> | undefined;
      if (httpEntry) {
        const hObj = JSON.parse(testHttpHeadersJson || '{}') as Record<string, unknown>;
        if (!hObj || typeof hObj !== 'object' || Array.isArray(hObj)) {
          setTestPayloadError('Request Headers must be a JSON object.');
          return;
        }
        parsedHeaders = Object.fromEntries(
          Object.entries(hObj).map(([k, v]) => [k, String(v ?? '')])
        );
        const qObj = JSON.parse(testHttpQueryJson || '{}') as Record<string, unknown>;
        if (!qObj || typeof qObj !== 'object' || Array.isArray(qObj)) {
          setTestPayloadError('Query Params must be a JSON object.');
          return;
        }
        parsedQuery = Object.fromEntries(
          Object.entries(qObj).map(([k, v]) => [k, String(v ?? '')])
        );
      }

      const record: CoreGridRecord = {
        ...parsed,
        id: typeof parsed.id === 'string' && parsed.id ? parsed.id : `test_${Date.now()}`,
      };
      const initialMsg: NodeRedMessage = {
        _msgid: `msg_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
        topic: httpEntry
          ? `${testHttpMethod} ${testHttpPath || String(httpEntry.config.path ?? '/')}`
          : testTopic.trim() || `${activeFlow.collectionId}/${activeFlow.triggerEvent}`,
        payload: record,
        headers: parsedHeaders,
        query: parsedQuery,
        httpMeta: httpEntry
          ? {
              method: testHttpMethod,
              path: testHttpPath || String(httpEntry.config.path ?? '/'),
              receivedAt: new Date().toISOString(),
            }
          : undefined,
        meta: {
          collectionId: activeFlow.collectionId,
          recordId: record.id,
          event: activeFlow.triggerEvent,
          actorRole: role,
          flowId: activeFlow.id,
        },
      };

      const {
        runLog,
        createdAuditRecords,
        pendingApprovals: newApprovals,
        waitingTasks: newWaits,
        flowControlCommands,
        debugEntries,
      } = executeFlowPipeline(workspace, activeFlow, record, activeFlow.triggerEvent, role, {
        transactionId: `manual_test_${Date.now()}`,
        idempotencyKey: `${activeFlow.id}:${record.id}:manual_${Date.now()}`,
        triggeredBy: httpEntry
          ? `HTTP ${testHttpMethod} ${testHttpPath}`
          : `Manual Inject (${activeFlow.triggerEvent})`,
        initialMsg,
      });

      let nextRecords = { ...workspace.records };
      for (const item of createdAuditRecords) {
        if (workspace.collections.some((c) => c.id === item.collectionId)) {
          const list = nextRecords[item.collectionId] ?? [];
          if (item.mode === 'delete') {
            nextRecords[item.collectionId] = list.filter((r) => r.id !== item.record.id);
          } else {
            nextRecords = {
              ...nextRecords,
              [item.collectionId]:
                item.mode === 'update'
                  ? list.map((r) => (r.id === item.record.id ? item.record : r))
                  : [item.record, ...list],
            };
          }
        }
      }

      let nextWs: CoreGridWorkspace = {
        ...workspace,
        records: nextRecords,
        executionLogs: [runLog, ...workspace.executionLogs],
        pendingApprovals: [...newApprovals, ...(workspace.pendingApprovals ?? [])],
        waitingTasks: [...newWaits, ...(workspace.waitingTasks ?? [])],
        debugLogs: [...debugEntries, ...(workspace.debugLogs ?? [])].slice(0, 150),
      };
      if (flowControlCommands.length > 0) {
        nextWs = applyFlowControlCommands(nextWs, flowControlCommands, role);
      }

      onUpdateWorkspace(nextWs);
      setSelectedRunId(runLog.id);
      if (newApprovals.length > 0 || newWaits.length > 0) setSidebarTab('approvals');
      else if (debugEntries.length > 0) setSidebarTab('debug');
      setShowTestModal(false);
    } catch (err) {
      setTestPayloadError(err instanceof Error ? err.message : 'Invalid JSON payload');
    }
  };

  const handleReplayFromFailedStep = () => {
    if (!activeRun) return;
    try {
      const parsed = JSON.parse(replayJsonText) as Record<string, unknown>;
      setReplayError(null);
      const nextWs = replayFlowFromFailedStep(workspace, activeRun.id, parsed, role);
      onUpdateWorkspace(nextWs);
      const updatedRun = nextWs.executionLogs.find((r) => r.id === activeRun.id);
      if (updatedRun) {
        const failedIdx = updatedRun.steps.findIndex((s) => s.status === 'FAILED');
        const nextIdx = failedIdx !== -1 ? failedIdx : Math.max(0, updatedRun.steps.length - 1);
        setSelectedStepIdx(nextIdx);
        const step = updatedRun.steps[nextIdx];
        if (step) {
          setReplayJsonText(JSON.stringify(step.inputJson, null, 2));
        }
      }
    } catch (err) {
      setReplayError(err instanceof Error ? err.message : 'Invalid JSON payload');
    }
  };

  const handleCreateFlow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFlowName.trim() || !newFlowColId) return;
    const dtForCol = workspace.decisionTables.find((d) => d.collectionId === newFlowColId);
    const col = workspace.collections.find((c) => c.id === newFlowColId);
    const displayKey = col?.displayField ?? col?.fields[0]?.name ?? 'id';
    const numericField = col?.fields.find(
      (f) => f.type === 'number' || f.type === 'currency'
    )?.name;
    const fallbackField = numericField ?? col?.fields[0]?.name ?? 'status';
    const condOp = numericField ? '>' : '==';
    const condVal = numericField ? '1000' : col?.fields[0]?.options?.[0] ?? 'Active';
    const auditCol =
      workspace.collections.find((c) => c.id === 'audit_logs')?.id ??
      workspace.collections[0]?.id ??
      'audit_logs';

    let nodes: FlowNode[] = [];
    let edges: FlowEdge[] = [];

    if (newFlowTemplate === 'rest_api') {
      nodes = [
        {
          id: 'n_1',
          stepNumber: 1,
          type: 'http_request',
          label: `1. HTTP Request: POST /api/v1/${newFlowColId}`,
          position: { x: 50, y: 110 },
          config: {
            method: 'POST',
            path: `/api/v1/${newFlowColId}`,
            authType: 'none',
            authHeaderName: 'Authorization',
            requiredFields: displayKey,
            validateCollectionSchema: true,
            requestSchemaJson: '',
            validationExpression: '',
            validationErrorMessage: '',
            autoIngestOnWrite: true,
            autoSupplyOnGet: false,
          },
        },
        {
          id: 'n_2',
          stepNumber: 2,
          type: 'function',
          label: '2. Script: Enrich Payload',
          position: { x: 340, y: 110 },
          config: {
            script: `// Enrich inbound API payload\nmsg.payload.ingested_via = 'HTTP_REST_API';\nreturn msg;`,
          },
        },
        {
          id: 'n_3',
          stepNumber: 3,
          type: 'http_response',
          label: '3. HTTP Response (201/200)',
          position: { x: 630, y: 110 },
          config: {
            statusCode: '{{msg.statusCode}}',
            headersJson: '{\n  "Content-Type": "application/json"\n}',
            bodyMode: 'json',
            bodyTemplate: '{\n  "ok": true,\n  "recordId": "{{msg.payload.id}}",\n  "data": {{msg.payload}}\n}',
          },
        },
        {
          id: 'n_4',
          stepNumber: 4,
          type: 'catch_error',
          label: '4. Catch Error (Global)',
          position: { x: 50, y: 265 },
          config: { scope: 'all', targetNodeIds: [] },
        },
        {
          id: 'n_5',
          stepNumber: 5,
          type: 'http_response',
          label: '5. Error HTTP Response',
          position: { x: 340, y: 265 },
          config: {
            statusCode: '{{msg.statusCode}}',
            headersJson: '{\n  "Content-Type": "application/json"\n}',
            bodyMode: 'msg_payload',
            bodyTemplate: '',
          },
        },
      ];
      edges = [
        { id: 'e1', source: 'n_1', target: 'n_2' },
        { id: 'e2', source: 'n_2', target: 'n_3' },
        { id: 'e3', source: 'n_4', target: 'n_5' },
      ];
    } else if (newFlowTemplate === 'approval') {
      nodes = [
        {
          id: 'n_1',
          stepNumber: 1,
          type: 'trigger',
          label: `1. Trigger: ${newFlowEvent}`,
          position: { x: 40, y: 150 },
          config: { collectionId: newFlowColId, event: newFlowEvent, topic: `${newFlowColId}/approval` },
        },
        {
          id: 'n_2',
          stepNumber: 2,
          type: 'telegram',
          label: '2. Telegram: Notify Manager',
          position: { x: 320, y: 150 },
          config: {
            botTokenRef: 'TELEGRAM_BOT_TOKEN',
            chatId: '@approvals_ops',
            parseMode: 'Markdown',
            includeApproveButtons: true,
            messageTemplate: `*Approval Requested*\nRecord: {{msg.payload.${displayKey}}}`,
          },
        },
        {
          id: 'n_3',
          stepNumber: 3,
          type: 'approval_wait',
          label: '3. Human Approval Gate',
          position: { x: 600, y: 150 },
          config: {
            assigneeRole: 'Manager',
            waitMode: 'manual_or_status',
            watchField: 'status',
            approveStatusValue: 'Approved',
            rejectStatusValue: 'Rejected',
            instructions: `Approve or Reject {{msg.payload.${displayKey}}} (or change status).`,
          },
        },
        {
          id: 'n_4',
          stepNumber: 4,
          type: 'email',
          label: '4. Email: Approved Notice',
          position: { x: 890, y: 70 },
          config: {
            to: 'requester@acme.io',
            subject: `Approved: {{msg.payload.${displayKey}}}`,
            bodyTemplate: `Record {{msg.payload.${displayKey}}} has been approved.`,
          },
        },
        {
          id: 'n_5',
          stepNumber: 5,
          type: 'debug',
          label: '5. Debug: Rejected',
          position: { x: 890, y: 230 },
          config: { propertyPath: 'msg', level: 'warn' },
        },
        {
          id: 'n_6',
          stepNumber: 6,
          type: 'audit_log',
          label: '6. Audit Log',
          position: { x: 1180, y: 150 },
          config: {
            targetCollectionId: auditCol,
            eventName: `${newFlowColId.toUpperCase()}_DECISION`,
            summaryTemplate: `Approval flow completed for {{msg.payload.${displayKey}}}`,
          },
        },
      ];
      edges = [
        { id: 'e1', source: 'n_1', target: 'n_2' },
        { id: 'e2', source: 'n_2', target: 'n_3' },
        { id: 'e3', source: 'n_3', target: 'n_4', branchLabel: 'Approved' },
        { id: 'e4', source: 'n_3', target: 'n_5', branchLabel: 'Rejected' },
        { id: 'e5', source: 'n_4', target: 'n_6' },
        { id: 'e6', source: 'n_5', target: 'n_6' },
      ];
    } else if (newFlowTemplate === 'batch_script') {
      nodes = [
        {
          id: 'n_1',
          stepNumber: 1,
          type: 'trigger',
          label: `1. Trigger: ${newFlowEvent}`,
          position: { x: 40, y: 140 },
          config: { collectionId: newFlowColId, event: newFlowEvent, topic: `${newFlowColId}/batch` },
        },
        {
          id: 'n_2',
          stepNumber: 2,
          type: 'function',
          label: '2. Script: Prepare Items',
          position: { x: 320, y: 140 },
          config: {
            script: `msg.payload.items = ['step_a', 'step_b', 'step_c'];\nnode.log('Prepared 3 batch items');\nreturn msg;`,
          },
        },
        {
          id: 'n_3',
          stepNumber: 3,
          type: 'split',
          label: '3. Split (_parts)',
          position: { x: 600, y: 140 },
          config: { splitField: 'items', delimiter: ',' },
        },
        {
          id: 'n_4',
          stepNumber: 4,
          type: 'batch',
          label: '4. Batch / Join',
          position: { x: 880, y: 140 },
          config: { mode: 'join_parts', batchSize: 10 },
        },
        {
          id: 'n_5',
          stepNumber: 5,
          type: 'debug',
          label: '5. Debug (msg)',
          position: { x: 1160, y: 140 },
          config: { propertyPath: 'msg.payload', level: 'info' },
        },
      ];
      edges = [
        { id: 'e1', source: 'n_1', target: 'n_2' },
        { id: 'e2', source: 'n_2', target: 'n_3' },
        { id: 'e3', source: 'n_3', target: 'n_4' },
        { id: 'e4', source: 'n_4', target: 'n_5' },
      ];
    } else {
      nodes = [
        {
          id: 'n_1',
          stepNumber: 1,
          type: 'trigger',
          label: `1. Trigger: ${newFlowEvent}`,
          position: { x: 50, y: 135 },
          config: { collectionId: newFlowColId, event: newFlowEvent, topic: `${newFlowColId}/${newFlowEvent}` },
        },
        {
          id: 'n_2',
          stepNumber: 2,
          type: 'rule_eval',
          label: `2. Rule Eval: ${dtForCol?.name ?? 'Select Matrix'}`,
          position: { x: 330, y: 135 },
          config: { decisionTableId: dtForCol?.id ?? '' },
        },
        {
          id: 'n_3',
          stepNumber: 3,
          type: 'condition',
          label: `3. Condition: ${fallbackField} ${condOp} ${condVal}`,
          position: { x: 610, y: 135 },
          config: {
            mode: 'expression',
            expression:
              condOp === '>'
                ? `msg.payload.${fallbackField} > ${condVal}`
                : `msg.payload.${fallbackField} == '${condVal}'`,
          },
        },
        {
          id: 'n_4',
          stepNumber: 4,
          type: 'webhook',
          label: '4. HTTP Webhook: Sync',
          position: { x: 910, y: 45 },
          config: {
            url: 'https://api.internal.example/hooks/sync',
            method: 'POST',
            timeoutMs: 3000,
            simulateFailure: false,
          },
        },
        {
          id: 'n_5',
          stepNumber: 5,
          type: 'audit_log',
          label: '5. Audit Log',
          position: { x: 1210, y: 135 },
          config: {
            targetCollectionId: auditCol,
            eventName: `${newFlowColId.toUpperCase()}_PIPELINE`,
            summaryTemplate: `Completed ${newFlowName.trim()} pipeline`,
          },
        },
      ];
      edges = [
        { id: 'e1', source: 'n_1', target: 'n_2' },
        { id: 'e2', source: 'n_2', target: 'n_3' },
        { id: 'e3', source: 'n_3', target: 'n_4', branchLabel: 'True' },
        { id: 'e4', source: 'n_3', target: 'n_5', branchLabel: 'False' },
        { id: 'e5', source: 'n_4', target: 'n_5' },
      ];
    }

    const created: FlowSchema = {
      id: `flow_${Date.now()}`,
      name: newFlowName.trim().replace(/\s+/g, '_'),
      collectionId: newFlowColId,
      triggerEvent: newFlowEvent,
      enabled: true,
      nodes,
      edges,
    };

    onUpdateWorkspace({
      ...workspace,
      flows: [...workspace.flows, created],
    });
    setSelectedFlowId(created.id);
    setInspectedNodeId(created.nodes[0]?.id ?? null);
    setNewFlowName('');
    setShowNewFlowModal(false);
  };

  const inspectedNode = activeFlow?.nodes.find((n) => n.id === inspectedNodeId);
  const activeStep = activeRun?.steps[selectedStepIdx];
  const boundColRecords = activeFlow ? workspace.records[activeFlow.collectionId] ?? [] : [];
  const boundColSchema = activeFlow
    ? workspace.collections.find((c) => c.id === activeFlow.collectionId)
    : undefined;

  const updateInspectedNode = (updatedNode: FlowNode, updatedEdges?: FlowEdge[]) => {
    if (!activeFlow) return;
    updateFlow({
      ...activeFlow,
      collectionId:
        updatedNode.type === 'trigger' && typeof updatedNode.config.collectionId === 'string'
          ? updatedNode.config.collectionId
          : activeFlow.collectionId,
      triggerEvent:
        updatedNode.type === 'trigger' && typeof updatedNode.config.event === 'string'
          ? (updatedNode.config.event as FlowTriggerEvent)
          : activeFlow.triggerEvent,
      nodes: activeFlow.nodes.map((n) => (n.id === updatedNode.id ? updatedNode : n)),
      edges: updatedEdges ?? activeFlow.edges,
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-slate-50">
      <div className="max-w-[1600px] mx-auto space-y-4">
        {/* Top Flow Orchestrator Header */}
        <div className="bg-white border border-slate-200 rounded-lg px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Workflow className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900 font-display">
                Flow Engine
              </h2>
            </div>

            <select
              value={activeFlow?.id ?? ''}
              onChange={(e) => {
                setSelectedFlowId(e.target.value);
                const target = workspace.flows.find((f) => f.id === e.target.value);
                setInspectedNodeId(target?.nodes[0]?.id ?? null);
              }}
              className="px-2.5 py-1.5 text-xs font-mono font-medium border border-slate-300 rounded-md bg-white text-slate-900"
            >
              {workspace.flows.length === 0 && <option value="">No flows configured</option>}
              {workspace.flows.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>

            {activeFlow && (
              <>
                <select
                  value={activeFlow.collectionId}
                  onChange={(e) => {
                    const nextColId = e.target.value;
                    updateFlow({
                      ...activeFlow,
                      collectionId: nextColId,
                      nodes: activeFlow.nodes.map((n) =>
                        n.type === 'trigger'
                          ? { ...n, config: { ...n.config, collectionId: nextColId } }
                          : n
                      ),
                    });
                  }}
                  className="px-2 py-1 text-xs font-mono border border-slate-200 rounded bg-slate-50 text-slate-800"
                >
                  {workspace.collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id}
                    </option>
                  ))}
                </select>

                <select
                  value={activeFlow.triggerEvent}
                  onChange={(e) => {
                    const nextEvt = e.target.value as FlowTriggerEvent;
                    const defaultDt = workspace.decisionTables.find(
                      (dt) => dt.collectionId === activeFlow.collectionId
                    );
                    updateFlow({
                      ...activeFlow,
                      triggerEvent: nextEvt,
                      triggerRuleTableId:
                        nextEvt === 'onRuleMatch'
                          ? activeFlow.triggerRuleTableId ?? defaultDt?.id ?? ''
                          : activeFlow.triggerRuleTableId,
                      nodes: activeFlow.nodes.map((n) =>
                        n.type === 'trigger'
                          ? {
                              ...n,
                              label: `1. Trigger: ${nextEvt}`,
                              config: {
                                ...n.config,
                                event: nextEvt,
                                topic:
                                  n.config.topic || `${activeFlow.collectionId}/${nextEvt}`,
                              },
                            }
                          : n
                      ),
                    });
                  }}
                  className="px-2 py-1 text-xs font-mono border border-slate-200 rounded bg-slate-50 text-slate-800"
                >
                  {TRIGGER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                {activeFlow.triggerEvent === 'onRuleMatch' && (
                  <>
                    <select
                      value={activeFlow.triggerRuleTableId ?? ''}
                      onChange={(e) =>
                        updateFlow({
                          ...activeFlow,
                          triggerRuleTableId: e.target.value || undefined,
                          triggerRuleId: undefined,
                        })
                      }
                      className="px-2 py-1 text-xs font-mono border border-indigo-200 rounded bg-indigo-50 text-indigo-800"
                    >
                      <option value="">Any Rule Table</option>
                      {workspace.decisionTables
                        .filter((dt) => dt.collectionId === activeFlow.collectionId)
                        .map((dt) => (
                          <option key={dt.id} value={dt.id}>
                            Table: {dt.name}
                          </option>
                        ))}
                    </select>
                    {activeFlow.triggerRuleTableId && (
                      <select
                        value={activeFlow.triggerRuleId ?? ''}
                        onChange={(e) =>
                          updateFlow({
                            ...activeFlow,
                            triggerRuleId: e.target.value || undefined,
                          })
                        }
                        className="px-2 py-1 text-xs font-mono border border-indigo-200 rounded bg-indigo-50 text-indigo-800 max-w-[150px]"
                      >
                        <option value="">Any Rule</option>
                        {(
                          workspace.decisionTables.find(
                            (dt) => dt.id === activeFlow.triggerRuleTableId
                          )?.rules ?? []
                        ).map((r) => (
                          <option key={r.id} value={r.id}>
                            Rule: {r.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => updateFlow({ ...activeFlow, enabled: !activeFlow.enabled })}
                  className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                    activeFlow.enabled
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-slate-100 border-slate-200 text-slate-500'
                  }`}
                >
                  {activeFlow.enabled ? 'Enabled' : 'Paused'}
                </button>

                {/* Live Flow Integrity Badge */}
                <button
                  type="button"
                  onClick={() => setSidebarTab('integrity')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                    errorIssues.length > 0
                      ? 'bg-rose-50 border-rose-300 text-rose-700'
                      : warningIssues.length > 0
                      ? 'bg-amber-50 border-amber-300 text-amber-700'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  {errorIssues.length > 0 ? (
                    <ShieldAlert className="w-3.5 h-3.5" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  )}
                  {errorIssues.length > 0
                    ? `${errorIssues.length} Integrity Error${errorIssues.length > 1 ? 's' : ''}`
                    : warningIssues.length > 0
                    ? `${warningIssues.length} Warning${warningIssues.length > 1 ? 's' : ''}`
                    : 'DAG Valid'}
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteFlow(activeFlow.id)}
                  title="Delete flow"
                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setVaultFilterKind('all');
                setVaultOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 text-emerald-700" />
              Configuration Vault ({(workspace.integrationConfigs ?? []).length})
            </button>
            {activeFlow && (
              <button
                type="button"
                onClick={openTestTriggerModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 text-blue-600" />
                {activeFlow.nodes.some((n) => n.type === 'http_request')
                  ? 'Test HTTP Endpoint'
                  : activeFlow.nodes.some((n) => n.type === 'mqtt_in')
                  ? 'Simulate MQTT Push'
                  : 'Inject Test msg'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowNewFlowModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New Flow
            </button>
          </div>
        </div>

        {!activeFlow ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-xl p-12 text-center">
            <p className="text-sm font-semibold text-slate-800">No Flows Configured</p>
            <p className="text-xs text-slate-500 mt-1">
              Create a workflow triggered by DB hooks (onCreate/onUpdate/onDelete), Rules, HTTP REST endpoints, or MQTT subscriptions.
            </p>
            <button
              type="button"
              onClick={() => setShowNewFlowModal(true)}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Flow
            </button>
          </div>
        ) : (
          <>
            {/* 3-Pane Node-RED Studio: Left Palette | Center Pan/Zoom Canvas | Right Inspector Sidebar */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
              {/* Left Categorized Node Palette (2 cols) */}
              <div className="xl:col-span-2 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col max-h-[540px]">
                <div className="px-3.5 py-2.5 border-b border-slate-200 bg-slate-50/80">
                  <div className="text-xs font-semibold text-slate-900">Node Palette</div>
                  <div className="text-[10px] text-slate-500">Click to drop onto canvas</div>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-3">
                  {PALETTE_CATEGORIES.map((cat) => (
                    <div key={cat} className="space-y-1">
                      <div className="px-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        {cat}
                      </div>
                      {NODE_CATALOG.filter((n) => n.category === cat).map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.type}
                            type="button"
                            onClick={() => handleAddNode(item.type)}
                            className="w-full px-2 py-1.5 text-left rounded-md border border-transparent hover:border-slate-200 hover:bg-slate-50 flex items-center gap-2 transition-colors"
                          >
                            <span
                              className={`w-6 h-6 rounded border flex items-center justify-center shrink-0 ${item.badgeClass}`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-slate-900 truncate">
                                {item.title}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {item.subtitle}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Center Interactive Pan/Zoom Canvas (6 cols) */}
              <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
                <div className="px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
                  <div className="flex items-center gap-2 min-w-0">
                    <GitBranch className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="text-xs font-semibold text-slate-900 font-mono truncate">
                      {activeFlow.name}
                    </span>
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                      · Drag nodes · Wire ports · Scroll zoom
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleAutoLayout}
                      title="Auto-arrange nodes neatly"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50"
                    >
                      <LayoutGrid className="w-3 h-3" />
                      Layout
                    </button>
                    <div className="inline-flex items-center bg-white border border-slate-200 rounded divide-x divide-slate-200">
                      <button
                        type="button"
                        onClick={() =>
                          setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))
                        }
                        title="Zoom out"
                        className="p-1 text-slate-600 hover:bg-slate-50"
                      >
                        <ZoomOut className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setZoom(1);
                          setPan({ x: 24, y: 40 });
                        }}
                        className="px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-slate-700"
                      >
                        {Math.round(zoom * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setZoom((z) => Math.min(1.8, Number((z + 0.1).toFixed(2))))
                        }
                        title="Zoom in"
                        className="p-1 text-slate-600 hover:bg-slate-50"
                      >
                        <ZoomIn className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={fitView}
                        title="Fit view"
                        className="p-1 text-slate-600 hover:bg-slate-50"
                      >
                        <Maximize2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {connectingFrom && (
                  <div className="px-4 py-1.5 bg-blue-50 border-b border-blue-200 text-xs text-blue-800 flex items-center justify-between">
                    <span>
                      Wiring from{' '}
                      <strong className="font-mono">
                        {activeFlow.nodes.find((n) => n.id === connectingFrom.nodeId)?.label}
                      </strong>
                      {connectingFrom.branchLabel ? ` (${connectingFrom.branchLabel})` : ''} — click
                      target node
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setConnectingFrom(null);
                        setWireCursor(null);
                      }}
                      className="text-xs font-medium text-blue-700 hover:underline"
                    >
                      Cancel (Esc)
                    </button>
                  </div>
                )}

                <div
                  ref={viewportRef}
                  onMouseDown={handleCanvasMouseDown}
                  onMouseMove={handleCanvasMouseMove}
                  onMouseUp={handleCanvasMouseUp}
                  onMouseLeave={handleCanvasMouseUp}
                  className={`relative w-full flex-1 min-h-[470px] overflow-hidden select-none bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] bg-slate-50/40 ${
                    isPanning
                      ? 'cursor-grabbing'
                      : connectingFrom
                      ? 'cursor-crosshair'
                      : 'cursor-grab'
                  }`}
                >
                  <div
                    style={{
                      transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                      transformOrigin: '0 0',
                    }}
                    className="absolute top-0 left-0 w-0 h-0"
                  >
                    <svg className="absolute top-0 left-0 overflow-visible pointer-events-none">
                      <defs>
                        <marker
                          id="arrow-slate"
                          markerWidth="8"
                          markerHeight="8"
                          refX="7"
                          refY="4"
                          orient="auto"
                        >
                          <path d="M0,1 L7,4 L0,7 Z" fill="#94a3b8" />
                        </marker>
                        <marker
                          id="arrow-emerald"
                          markerWidth="8"
                          markerHeight="8"
                          refX="7"
                          refY="4"
                          orient="auto"
                        >
                          <path d="M0,1 L7,4 L0,7 Z" fill="#16a34a" />
                        </marker>
                        <marker
                          id="arrow-rose"
                          markerWidth="8"
                          markerHeight="8"
                          refX="7"
                          refY="4"
                          orient="auto"
                        >
                          <path d="M0,1 L7,4 L0,7 Z" fill="#e11d48" />
                        </marker>
                        <marker
                          id="arrow-blue"
                          markerWidth="8"
                          markerHeight="8"
                          refX="7"
                          refY="4"
                          orient="auto"
                        >
                          <path d="M0,1 L7,4 L0,7 Z" fill="#2563eb" />
                        </marker>
                      </defs>

                      {activeFlow.edges.map((edge) => {
                        const src = activeFlow.nodes.find((n) => n.id === edge.source);
                        const dst = activeFlow.nodes.find((n) => n.id === edge.target);
                        if (!src || !dst) return null;

                        const start = getSourcePortCoords(src, edge.branchLabel);
                        const end = getTargetPortCoords(dst);
                        const pathD = computeBezierPath(start.x, start.y, end.x, end.y);
                        const midX = (start.x + end.x) / 2;
                        const midY = (start.y + end.y) / 2;

                        const srcStatus = getNodeStatusInRun(activeRun, src.id);
                        const dstStatus = getNodeStatusInRun(activeRun, dst.id);
                        const isCyclic = cyclicEdgeIds.has(edge.id);

                        let strokeColor = '#94a3b8';
                        let markerId = 'url(#arrow-slate)';
                        if (isCyclic) {
                          strokeColor = '#e11d48';
                          markerId = 'url(#arrow-rose)';
                        } else if (srcStatus === 'SUCCESS' && dstStatus === 'SUCCESS') {
                          strokeColor = '#16a34a';
                          markerId = 'url(#arrow-emerald)';
                        } else if (srcStatus === 'SUCCESS' && dstStatus === 'FAILED') {
                          strokeColor = '#e11d48';
                          markerId = 'url(#arrow-rose)';
                        }

                        const isHovered = hoveredEdgeId === edge.id;
                        const isPositiveBranch =
                          edge.branchLabel === 'True' || edge.branchLabel === 'Approved';
                        const isRejectedBranch = edge.branchLabel === 'Rejected';
                        const isSwitchBranch =
                          Boolean(edge.branchLabel) &&
                          !['True', 'False', 'Approved', 'Rejected', 'Default'].includes(
                            edge.branchLabel ?? ''
                          );
                        const labelWidth = edge.branchLabel
                          ? Math.max(52, edge.branchLabel.length * 6.5 + 16)
                          : 56;

                        return (
                          <g
                            key={edge.id}
                            className="pointer-events-auto"
                            onMouseEnter={() => setHoveredEdgeId(edge.id)}
                            onMouseLeave={() => setHoveredEdgeId(null)}
                          >
                            <path d={pathD} fill="none" stroke="transparent" strokeWidth={16} />
                            <path
                              d={pathD}
                              fill="none"
                              stroke={isHovered ? '#2563eb' : strokeColor}
                              strokeWidth={isHovered || isCyclic ? 2.5 : 2}
                              strokeDasharray={isCyclic ? '6 4' : undefined}
                              markerEnd={isHovered ? 'url(#arrow-blue)' : markerId}
                            />

                            {edge.branchLabel && (
                              <g transform={`translate(${midX}, ${midY - 12})`}>
                                <rect
                                  x={-labelWidth / 2}
                                  y={-10}
                                  width={labelWidth}
                                  height={18}
                                  rx={4}
                                  fill={
                                    isPositiveBranch
                                      ? '#ecfdf5'
                                      : isRejectedBranch
                                      ? '#fff1f2'
                                      : isSwitchBranch
                                      ? '#fffbeb'
                                      : '#f8fafc'
                                  }
                                  stroke={
                                    isPositiveBranch
                                      ? '#a7f3d0'
                                      : isRejectedBranch
                                      ? '#fecdd3'
                                      : isSwitchBranch
                                      ? '#fde68a'
                                      : '#cbd5e1'
                                  }
                                />
                                <text
                                  x={0}
                                  y={3}
                                  textAnchor="middle"
                                  className="text-[10px] font-semibold"
                                  fill={
                                    isPositiveBranch
                                      ? '#047857'
                                      : isRejectedBranch
                                      ? '#be123c'
                                      : isSwitchBranch
                                      ? '#b45309'
                                      : '#475569'
                                  }
                                >
                                  {edge.branchLabel}
                                </text>
                              </g>
                            )}

                            {isHovered && (
                              <g
                                transform={`translate(${midX}, ${
                                  midY + (edge.branchLabel ? 12 : 0)
                                })`}
                                onClick={(e) => handleDeleteEdge(e, edge.id)}
                                className="cursor-pointer"
                              >
                                <circle r={9} fill="#fff" stroke="#ef4444" strokeWidth={1.5} />
                                <text
                                  x={0}
                                  y={3.5}
                                  textAnchor="middle"
                                  fontSize={11}
                                  fontWeight="bold"
                                  fill="#ef4444"
                                >
                                  ×
                                </text>
                              </g>
                            )}
                          </g>
                        );
                      })}

                      {connectingFrom &&
                        wireCursor &&
                        (() => {
                          const srcNode = activeFlow.nodes.find(
                            (n) => n.id === connectingFrom.nodeId
                          );
                          if (!srcNode) return null;
                          const start = getSourcePortCoords(srcNode, connectingFrom.branchLabel);
                          const previewD = computeBezierPath(
                            start.x,
                            start.y,
                            wireCursor.x,
                            wireCursor.y
                          );
                          return (
                            <path
                              d={previewD}
                              fill="none"
                              stroke="#2563eb"
                              strokeWidth={2}
                              strokeDasharray="6 4"
                              markerEnd="url(#arrow-blue)"
                            />
                          );
                        })()}
                    </svg>

                    {activeFlow.nodes.map((node) => {
                      const runStatus = getNodeStatusInRun(activeRun, node.id);
                      const isWebhook = node.type === 'webhook';
                      const simFail = Boolean(node.config.simulateFailure);
                      const isSelected = inspectedNodeId === node.id;
                      const hasError = errorNodeIds.has(node.id);
                      const hasWarn = warningNodeIds.has(node.id);
                      const meta = getNodeMeta(node.type);
                      const Icon = meta.icon;

                      let cardClasses =
                        'bg-white border-slate-300 text-slate-900 hover:border-blue-400';
                      if (hasError) {
                        cardClasses = 'bg-rose-50/70 border-rose-500 text-rose-950';
                      } else if (isWebhook && simFail) {
                        cardClasses =
                          'bg-rose-50 border-rose-500 text-rose-950 ring-2 ring-rose-200';
                      } else if (runStatus === 'WAITING') {
                        cardClasses = 'bg-amber-50 border-amber-500 text-amber-950';
                      } else if (runStatus === 'FAILED') {
                        cardClasses = 'bg-rose-50 border-rose-500 text-rose-950';
                      } else if (runStatus === 'SKIPPED') {
                        cardClasses = 'bg-slate-100 border-slate-300 text-slate-500';
                      } else if (runStatus === 'SUCCESS') {
                        cardClasses = 'bg-white border-emerald-500 text-slate-900';
                      } else if (hasWarn) {
                        cardClasses = 'bg-amber-50/30 border-amber-400 text-slate-900';
                      }

                      const nodeHeight = getNodeHeight(node);
                      const isConditionSwitch =
                        node.type === 'condition' && node.config.mode === 'switch';
                      const switchBranches = isConditionSwitch
                        ? getConditionNodeBranches(node)
                        : [];

                      return (
                        <div
                          key={node.id}
                          onMouseDown={(e) => handleStartNodeDrag(e, node)}
                          style={{
                            left: `${node.position.x}px`,
                            top: `${node.position.y}px`,
                            width: `${NODE_WIDTH}px`,
                            height: `${nodeHeight}px`,
                          }}
                          className={`group absolute rounded-lg border-[1.5px] px-3 py-2.5 shadow-sm transition-shadow flex flex-col justify-between cursor-grab active:cursor-grabbing ${cardClasses} ${
                            isSelected ? 'ring-2 ring-blue-600/50' : ''
                          }`}
                        >
                          {!['trigger', 'http_request', 'mqtt_in', 'catch_error'].includes(node.type) && (
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                if (connectingFrom) completeConnection(node.id);
                              }}
                              title="Input port (msg)"
                              className={`absolute -left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 bg-white transition-transform hover:scale-125 ${
                                connectingFrom
                                  ? 'border-blue-600 ring-2 ring-blue-300'
                                  : 'border-slate-400'
                              }`}
                            />
                          )}

                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-6 h-6 rounded border flex items-center justify-center shrink-0 ${meta.badgeClass}`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </span>
                              <span className="text-xs font-semibold leading-tight truncate">
                                {node.label}
                              </span>
                            </div>

                            <div
                              className="flex items-center gap-0.5 shrink-0"
                              onMouseDown={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setInspectedNodeId(node.id);
                                  setSidebarTab('config');
                                }}
                                title="Configure node"
                                className="p-1 text-slate-400 hover:text-blue-600 rounded"
                              >
                                <Settings2 className="w-3.5 h-3.5" />
                              </button>
                              {node.type !== 'trigger' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={(e) => handleDuplicateNode(e, node)}
                                    title="Duplicate node"
                                    className="p-1 text-slate-400 hover:text-slate-800 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleDeleteNode(e, node.id)}
                                    title="Delete node"
                                    className="p-1 text-slate-400 hover:text-rose-600 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {isConditionSwitch ? (
                            <div className="mt-1 space-y-0.5 text-[10px] font-mono text-slate-600">
                              {switchBranches.map((br, bIdx) => (
                                <div
                                  key={`${br}_${bIdx}`}
                                  className="flex items-center justify-between pr-1.5 h-[20px]"
                                >
                                  <span className="text-[9px] text-slate-400 truncate max-w-[115px]">
                                    {bIdx === 0
                                      ? `switch (${String(node.config.switchProperty ?? 'msg.payload')})`
                                      : ''}
                                  </span>
                                  <span
                                    className={`px-1 rounded text-[9px] font-semibold truncate max-w-[82px] ${
                                      br === 'Default'
                                        ? 'bg-slate-100 text-slate-600'
                                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                                    }`}
                                  >
                                    {br}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : isWebhook ? (
                            <div
                              className="pt-1.5 border-t border-rose-200/70 flex items-center justify-between gap-2"
                              onMouseDown={(e) => e.stopPropagation()}
                            >
                              <span className="text-[11px] font-medium">Simulate Failure</span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={simFail}
                                onClick={() => toggleWebhookFailure(node.id, !simFail)}
                                className={`w-8 h-4 rounded-full relative transition-colors ${
                                  simFail ? 'bg-rose-600' : 'bg-slate-300'
                                }`}
                              >
                                <span
                                  className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
                                    simFail ? 'left-4.5' : 'left-0.5'
                                  }`}
                                />
                              </button>
                            </div>
                          ) : (
                            <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                              <span className="font-mono truncate">
                                {node.type === 'condition'
                                  ? `bool: ${deriveConditionExpression(node.config) || 'unset'}`
                                  : node.type === 'wait'
                                  ? `until: ${String(node.config.waitUntilExpr ?? 'now() + 5m')}`
                                  : node.type === 'http_request'
                                  ? `${String(node.config.method ?? 'POST')} ${String(node.config.path ?? '/')}`
                                  : node.type === 'http_response'
                                  ? `HTTP ${String(node.config.statusCode ?? '200')}`
                                  : node.type === 'mqtt_in'
                                  ? `sub: ${String(node.config.topicPattern ?? '#')}`
                                  : node.type === 'catch_error'
                                  ? `catch: ${
                                      node.config.scope === 'selected'
                                        ? `${
                                            Array.isArray(node.config.targetNodeIds)
                                              ? node.config.targetNodeIds.length
                                              : 0
                                          } node(s)`
                                        : 'all exceptions'
                                    }`
                                  : meta.title}
                              </span>
                              {runStatus && (
                                <span
                                  className={`font-mono font-semibold shrink-0 ${
                                    runStatus === 'SUCCESS'
                                      ? 'text-emerald-700'
                                      : runStatus === 'FAILED'
                                      ? 'text-rose-700'
                                      : runStatus === 'WAITING'
                                      ? 'text-amber-700'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  {runStatus}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Output Ports */}
                          {node.type === 'condition' ? (
                            isConditionSwitch ? (
                              <>
                                {switchBranches.map((br, idx) => (
                                  <button
                                    key={`${br}_port_${idx}`}
                                    type="button"
                                    onMouseDown={(e) => startConnection(e, node, br)}
                                    title={`Wire Case: ${br}`}
                                    style={{ top: `${42 + idx * 22}px` }}
                                    className={`absolute -right-2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 hover:scale-125 transition-transform ${
                                      br === 'Default'
                                        ? 'border-slate-500 bg-slate-100'
                                        : 'border-amber-600 bg-amber-50'
                                    }`}
                                  />
                                ))}
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onMouseDown={(e) => startConnection(e, node, 'True')}
                                  title="Wire True branch"
                                  style={{ top: '30px' }}
                                  className="absolute -right-2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-emerald-600 bg-emerald-50 hover:scale-125 transition-transform"
                                />
                                <button
                                  type="button"
                                  onMouseDown={(e) => startConnection(e, node, 'False')}
                                  title="Wire False branch"
                                  style={{ top: '64px' }}
                                  className="absolute -right-2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-slate-500 bg-slate-100 hover:scale-125 transition-transform"
                                />
                              </>
                            )
                          ) : node.type === 'approval_wait' ? (
                            <>
                              <button
                                type="button"
                                onMouseDown={(e) => startConnection(e, node, 'Approved')}
                                title="Wire Approved branch"
                                style={{ top: '30px' }}
                                className="absolute -right-2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-emerald-600 bg-emerald-50 hover:scale-125 transition-transform"
                              />
                              <button
                                type="button"
                                onMouseDown={(e) => startConnection(e, node, 'Rejected')}
                                title="Wire Rejected branch"
                                style={{ top: '64px' }}
                                className="absolute -right-2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-rose-600 bg-rose-50 hover:scale-125 transition-transform"
                              />
                            </>
                          ) : (
                            <button
                              type="button"
                              onMouseDown={(e) => startConnection(e, node)}
                              title="Connect output msg"
                              className="absolute -right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-blue-600 bg-white hover:scale-125 transition-transform"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Node-RED Inspector Sidebar (4 cols) */}
              <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col max-h-[540px]">
                <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold">
                  {(
                    [
                      { id: 'config', label: 'Config' },
                      {
                        id: 'debug',
                        label: `Debug (${debugLogs.length})`,
                      },
                      {
                        id: 'integrity',
                        label: `Check (${integrityIssues.length})`,
                      },
                      {
                        id: 'approvals',
                        label: `Inbox (${pendingApprovals.length + activeWaitingTasks.length})`,
                      },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSidebarTab(t.id)}
                      className={`py-2.5 px-2 text-center border-b-2 transition-colors truncate ${
                        sidebarTab === t.id
                          ? 'border-blue-600 text-blue-700 bg-white'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                  {/* Tab 1: Live Node Config Inspector */}
                  {sidebarTab === 'config' && (
                    <>
                      {!inspectedNode ? (
                        <div className="py-12 text-center text-xs text-slate-400">
                          Click any node on the canvas to configure its properties, script, or
                          msg bindings.
                        </div>
                      ) : (
                        <InlineNodeConfigEditor
                          node={inspectedNode}
                          flow={activeFlow}
                          workspace={workspace}
                          onChange={updateInspectedNode}
                          onOpenVault={(kind) => {
                            setVaultFilterKind(kind);
                            setVaultOpen(true);
                          }}
                        />
                      )}
                    </>
                  )}

                  {/* Tab 2: Live Node-RED Debug (msg) Sidebar */}
                  {sidebarTab === 'debug' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-800">
                          Node-RED Debug Stream (msg)
                        </span>
                        {debugLogs.length > 0 && (
                          <button
                            type="button"
                            onClick={() => onUpdateWorkspace({ ...workspace, debugLogs: [] })}
                            className="text-[11px] text-slate-500 hover:text-rose-600"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      {debugLogs.length === 0 ? (
                        <div className="text-xs text-slate-400 py-8 text-center border border-dashed border-slate-200 rounded-md">
                          Add a <strong>Debug (msg)</strong> node or call{' '}
                          <code className="font-mono">node.log(...)</code> inside a Function node
                          to stream live messages here.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {debugLogs.map((entry) => (
                            <div
                              key={entry.id}
                              className={`border rounded-md p-2.5 text-xs space-y-1.5 ${
                                entry.level === 'error'
                                  ? 'border-rose-300 bg-rose-50/50'
                                  : entry.level === 'warn'
                                  ? 'border-amber-300 bg-amber-50/50'
                                  : 'border-slate-200 bg-slate-50/60'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                                <span className="font-semibold text-slate-800 truncate">
                                  {entry.nodeLabel} · {entry.propertyPath}
                                </span>
                                <span className="text-slate-400 shrink-0">
                                  {new Date(entry.timestamp).toLocaleTimeString()}
                                </span>
                              </div>
                              <div className="text-[10px] font-mono text-blue-700">
                                topic: {entry.topic || '(empty)'}
                              </div>
                              <pre className="text-[11px] font-mono bg-white border border-slate-200 rounded p-2 overflow-x-auto max-h-36 text-slate-800">
                                {JSON.stringify(entry.data, null, 2)}
                              </pre>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tab 3: Flow Integrity & Validation Checker */}
                  {sidebarTab === 'integrity' && (
                    <div className="space-y-3">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-900">
                          Graph Integrity &amp; Cycle Validation
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Checks cycles, cross-flow subflow recursion, orphan nodes, branch
                          wires, and script syntax.
                        </p>
                      </div>
                      {integrityIssues.length === 0 ? (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-md p-4 flex items-start gap-2.5 text-xs text-emerald-800">
                          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-semibold">All Checks Passed</div>
                            <div className="mt-0.5">
                              Zero cycles, zero unreachable nodes, and all node configs are valid.
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {integrityIssues.map((issue) => (
                            <button
                              key={issue.id}
                              type="button"
                              onClick={() => {
                                if (issue.nodeId) {
                                  setInspectedNodeId(issue.nodeId);
                                  setSidebarTab('config');
                                }
                              }}
                              className={`w-full text-left p-2.5 rounded-md border text-xs space-y-1 transition-colors ${
                                issue.severity === 'error'
                                  ? 'bg-rose-50 border-rose-300 text-rose-900 hover:bg-rose-100/70'
                                  : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100/70'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-semibold">
                                <span>{issue.code}</span>
                                <span className="uppercase">{issue.severity}</span>
                              </div>
                              <div>{issue.message}</div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tab 4: Active Waits & Human Approval Gates */}
                  {sidebarTab === 'approvals' && (
                    <div className="space-y-4">
                      {/* Active DateTime Wait Gates */}
                      <div className="space-y-2.5">
                        <div>
                          <h4 className="text-xs font-semibold text-slate-900">
                            Active Wait Gates ({activeWaitingTasks.length})
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            Flows paused at <code className="font-mono">wait</code> nodes. Use{' '}
                            <code className="font-mono">flow_process_id</code> or{' '}
                            <code className="font-mono">flow_node_transaction_id</code> to skip,
                            close, or terminate from Rule Engine, Script, or below.
                          </p>
                        </div>

                        {activeWaitingTasks.length === 0 ? (
                          <div className="text-[11px] text-slate-400 py-4 text-center border border-dashed border-slate-200 rounded-md">
                            No flows currently paused at a Wait (DateTime) gate.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {activeWaitingTasks.map((wt) => (
                              <div
                                key={wt.id}
                                className="border border-amber-300 bg-amber-50/50 rounded-lg p-3 space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-mono font-semibold text-slate-900 truncate">
                                    {wt.recordSummary}
                                  </span>
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                                    WAITING
                                  </span>
                                </div>
                                <div className="text-[11px] font-mono text-slate-600 truncate">
                                  {wt.flowName} · {wt.nodeLabel}
                                </div>
                                <div className="text-[10px] font-mono bg-white border border-amber-200 rounded px-2 py-1 space-y-0.5 text-slate-700">
                                  <div className="truncate">
                                    <span className="text-slate-400">expr:</span> {wt.waitUntilExpr}
                                  </div>
                                  <div className="truncate">
                                    <span className="text-slate-400">until:</span>{' '}
                                    {new Date(wt.waitUntilIso).toLocaleString()}
                                  </div>
                                  <div className="truncate text-blue-700">
                                    <span className="text-slate-400">proc:</span>{' '}
                                    {wt.flow_process_id}
                                  </div>
                                  <div className="truncate text-indigo-700">
                                    <span className="text-slate-400">ntx:</span>{' '}
                                    {wt.flow_node_transaction_id}
                                  </div>
                                </div>
                                <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-amber-200/70">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateWorkspace(
                                        controlFlowTransaction(workspace, {
                                          action: 'skip',
                                          targetMode: 'node_transaction_id',
                                          targetId: wt.flow_node_transaction_id,
                                          actorRole: role,
                                          reason: `Wait skipped in Studio by ${role}`,
                                        })
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
                                  >
                                    <SkipForward className="w-3 h-3" />
                                    Skip
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateWorkspace(
                                        controlFlowTransaction(workspace, {
                                          action: 'close',
                                          targetMode: 'node_transaction_id',
                                          targetId: wt.flow_node_transaction_id,
                                          actorRole: role,
                                          reason: `Wait closed early in Studio by ${role}`,
                                        })
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    Close Wait
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateWorkspace(
                                        controlFlowTransaction(workspace, {
                                          action: 'terminate',
                                          targetMode: 'process_id',
                                          targetId: wt.flow_process_id,
                                          actorRole: role,
                                          reason: `Process terminated in Studio by ${role}`,
                                        })
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-rose-700 bg-white border border-rose-300 rounded hover:bg-rose-50"
                                  >
                                    <Ban className="w-3 h-3" />
                                    Terminate
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Human-in-the-Loop Approvals */}
                      <div className="space-y-2.5 pt-3 border-t border-slate-200">
                        <div>
                          <h4 className="text-xs font-semibold text-slate-900">
                            Human-in-the-Loop Approvals ({pendingApprovals.length})
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            Approve/Reject to route branch, or Skip/Close/Terminate process.
                          </p>
                        </div>
                        {pendingApprovals.length === 0 ? (
                          <div className="text-[11px] text-slate-400 py-4 text-center border border-dashed border-slate-200 rounded-md">
                            No flows currently waiting for human approval.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {pendingApprovals.map((task) => (
                              <div
                                key={task.id}
                                className="border border-amber-300 bg-amber-50/40 rounded-lg p-3 space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-mono font-semibold text-slate-900 truncate">
                                    {task.recordSummary}
                                  </span>
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                                    {task.assigneeRole}
                                  </span>
                                </div>
                                {(task.assigneeGroupName || task.assigneePositionTitle) && (
                                  <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono">
                                    {task.assigneeGroupName && (
                                      <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                                        Group: {task.assigneeGroupName}
                                        {task.cascadeChildGroups !== false ? ' (+sub)' : ''}
                                      </span>
                                    )}
                                    {task.assigneePositionTitle && (
                                      <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200">
                                        Pos: {task.assigneePositionTitle}
                                      </span>
                                    )}
                                  </div>
                                )}
                                {task.aclAligned === false && task.aclAlignmentNote && (
                                  <div className="text-[10px] px-2 py-1 rounded bg-rose-50 border border-rose-200 text-rose-800">
                                    {task.aclAlignmentNote}
                                  </div>
                                )}
                                <div className="text-[11px] font-mono text-slate-500 truncate">
                                  {task.flowName} · {task.collectionId}/{task.recordId}
                                </div>
                                {(task.flow_process_id || task.flow_node_transaction_id) && (
                                  <div className="text-[10px] font-mono bg-white border border-amber-200/80 rounded px-2 py-1 space-y-0.5">
                                    {task.flow_process_id && (
                                      <div className="truncate text-blue-700">
                                        <span className="text-slate-400">proc:</span>{' '}
                                        {task.flow_process_id}
                                      </div>
                                    )}
                                    {task.flow_node_transaction_id && (
                                      <div className="truncate text-indigo-700">
                                        <span className="text-slate-400">ntx:</span>{' '}
                                        {task.flow_node_transaction_id}
                                      </div>
                                    )}
                                  </div>
                                )}
                                <p className="text-xs text-slate-700">{task.instructions}</p>
                                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-amber-200/70">
                                  <div className="flex items-center gap-1">
                                    {task.flow_node_transaction_id && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateWorkspace(
                                            controlFlowTransaction(workspace, {
                                              action: 'skip',
                                              targetMode: 'node_transaction_id',
                                              targetId: task.flow_node_transaction_id!,
                                              actorRole: role,
                                              reason: `Approval skipped by ${role}`,
                                            })
                                          )
                                        }
                                        className="px-2 py-1 text-[10px] font-medium text-slate-600 bg-white border border-slate-200 rounded hover:bg-slate-50"
                                      >
                                        Skip
                                      </button>
                                    )}
                                    {task.flow_process_id && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateWorkspace(
                                            controlFlowTransaction(workspace, {
                                              action: 'terminate',
                                              targetMode: 'process_id',
                                              targetId: task.flow_process_id!,
                                              actorRole: role,
                                              reason: `Process terminated by ${role}`,
                                            })
                                          )
                                        }
                                        className="px-2 py-1 text-[10px] font-medium text-rose-700 bg-white border border-rose-200 rounded hover:bg-rose-50"
                                      >
                                        Terminate
                                      </button>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateWorkspace(
                                          resolveApprovalTask(
                                            workspace,
                                            task.id,
                                            'REJECTED',
                                            role,
                                            `Rejected in Studio by ${role}`
                                          )
                                        )
                                      }
                                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-rose-700 bg-white border border-rose-300 rounded hover:bg-rose-50"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                      Reject
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateWorkspace(
                                          resolveApprovalTask(
                                            workspace,
                                            task.id,
                                            'APPROVED',
                                            role,
                                            `Approved in Studio by ${role}`
                                          )
                                        )
                                      }
                                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-emerald-600 rounded hover:bg-emerald-700"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      Approve
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Execution History & Step Replay Inspector */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Execution History &amp; Step Replay
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Inspect per-node <code className="font-mono">msg</code> envelopes, edit
                    failed step payloads, and replay from failure.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  {flowRuns.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateWorkspace({
                          ...workspace,
                          executionLogs: workspace.executionLogs.filter(
                            (r) => r.flowId !== activeFlow.id
                          ),
                        })
                      }
                      className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap"
                    >
                      Clear History
                    </button>
                  )}

                  {activeRun?.status === 'FAILED' && (
                    <button
                      type="button"
                      onClick={handleReplayFromFailedStep}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap shadow-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Replay from Failed Step
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                {/* Col 1: Recent Runs */}
                <div className="lg:col-span-3 p-3 space-y-1.5 max-h-[360px] overflow-y-auto bg-slate-50/50">
                  <div className="px-2 py-1 text-[11px] font-semibold text-slate-500">
                    Flow Runs ({flowRuns.length})
                  </div>
                  {flowRuns.length === 0 ? (
                    <p className="text-xs text-slate-400 px-2 py-4">
                      No runs yet. Click "Inject Test msg" or trigger an app event.
                    </p>
                  ) : (
                    flowRuns.map((run) => {
                      const active = activeRun?.id === run.id;
                      return (
                        <button
                          key={run.id}
                          type="button"
                          onClick={() => setSelectedRunId(run.id)}
                          className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors ${
                            active
                              ? 'bg-white border-blue-500 shadow-xs'
                              : 'bg-white/70 border-slate-200 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono font-semibold text-slate-900 truncate">
                              {run.recordId}
                            </span>
                            <span
                              className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border ${
                                run.status === 'SUCCESS'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : run.status === 'WAITING_APPROVAL' || run.status === 'WAITING'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : run.status === 'TERMINATED'
                                  ? 'bg-slate-100 text-slate-700 border-slate-300'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {run.status}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums truncate">
                            {new Date(run.startedAt).toLocaleTimeString()} · {run.triggerEvent}
                          </div>
                          {run.flow_process_id && (
                            <div className="mt-0.5 text-[10px] font-mono text-blue-700 truncate">
                              proc: {run.flow_process_id}
                            </div>
                          )}
                          {run.triggeredBy && (
                            <div className="mt-0.5 text-[10px] text-slate-500 truncate">
                              {run.triggeredBy}
                            </div>
                          )}
                          {run.deduplicatedTriggers && run.deduplicatedTriggers.length > 0 && (
                            <div className="mt-1 text-[10px] font-mono text-indigo-700 bg-indigo-50 border border-indigo-200 rounded px-1.5 py-0.5 truncate">
                              Deduped: {run.deduplicatedTriggers.join(', ')}
                            </div>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Col 2: Step Execution Trace */}
                <div className="lg:col-span-4 p-4 space-y-2 max-h-[360px] overflow-y-auto">
                  {activeRun ? (
                    <>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-semibold text-slate-500">
                          Step Execution Trace
                        </span>
                        {activeRun.flow_process_id && (
                          <span className="text-[10px] font-mono text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded truncate max-w-[180px]">
                            {activeRun.flow_process_id}
                          </span>
                        )}
                      </div>
                      {activeRun.steps.map((step, idx) => {
                        const selected = selectedStepIdx === idx;
                        return (
                          <button
                            key={`${step.nodeId}_${idx}`}
                            type="button"
                            onClick={() => handleSelectStep(idx)}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md border text-left transition-colors ${
                              selected
                                ? 'bg-blue-50/60 border-blue-400'
                                : 'bg-white border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {step.status === 'SUCCESS' ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : step.status === 'FAILED' ? (
                                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                              ) : step.status === 'WAITING' ? (
                                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                              ) : (
                                <CircleDot className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-900 truncate">
                                  {step.nodeLabel}
                                </div>
                                <div className="text-[10px] font-mono text-slate-400 tabular-nums truncate">
                                  {step.durationMs}ms
                                  {step.flow_node_transaction_id
                                    ? ` · ${step.flow_node_transaction_id}`
                                    : ''}
                                </div>
                              </div>
                            </div>

                            <span
                              className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border shrink-0 ${
                                step.status === 'SUCCESS'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : step.status === 'FAILED'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : step.status === 'WAITING'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-slate-100 text-slate-500 border-slate-200'
                              }`}
                            >
                              {step.status}
                            </span>
                          </button>
                        );
                      })}
                    </>
                  ) : (
                    <div className="text-xs text-slate-400 py-8 text-center">
                      Select a run to inspect steps.
                    </div>
                  )}
                </div>

                {/* Col 3: Step Payload, Caught Exception & HTTP Response */}
                <div className="lg:col-span-5 p-4 bg-slate-50/40 max-h-[360px] overflow-y-auto space-y-3">
                  {activeRun?.caughtException && (
                    <div className="p-2.5 rounded-md border border-rose-300 bg-rose-50 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2 font-semibold text-rose-900">
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldX className="w-3.5 h-3.5 text-rose-600" />
                          Exception Caught
                          {activeRun.caughtException.statusCode
                            ? ` (HTTP ${activeRun.caughtException.statusCode})`
                            : ''}
                        </span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-rose-200 text-rose-700">
                          From: {activeRun.caughtException.nodeLabel}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-rose-800">
                        {activeRun.caughtException.message}
                      </p>
                    </div>
                  )}

                  {activeRun?.httpResponse && (
                    <div className="p-2.5 rounded-md border border-indigo-200 bg-indigo-50/60 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-950">
                          <Reply className="w-3.5 h-3.5 text-indigo-600" />
                          HTTP Response Returned
                          {activeRun.httpResponse.method && activeRun.httpResponse.path && (
                            <span className="font-mono text-[10px] text-indigo-700">
                              ({activeRun.httpResponse.method} {activeRun.httpResponse.path})
                            </span>
                          )}
                        </span>
                        <span
                          className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                            activeRun.httpResponse.statusCode >= 400
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          HTTP {activeRun.httpResponse.statusCode}
                        </span>
                      </div>
                      <pre className="p-2 text-[11px] font-mono bg-white border border-indigo-200/80 rounded text-slate-800 overflow-x-auto max-h-28">
                        {typeof activeRun.httpResponse.body === 'string'
                          ? activeRun.httpResponse.body
                          : JSON.stringify(activeRun.httpResponse.body, null, 2)}
                      </pre>
                    </div>
                  )}

                  {activeStep ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-slate-900 block truncate">
                            {activeStep.nodeLabel}
                          </span>
                          {activeStep.flow_node_transaction_id && (
                            <span className="text-[10px] font-mono text-indigo-700">
                              tx: {activeStep.flow_node_transaction_id}
                            </span>
                          )}
                        </div>
                        {activeStep.status === 'FAILED' && activeStep.nodeType === 'webhook' && (
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                const parsed = JSON.parse(replayJsonText);
                                parsed.simulateFailure = false;
                                setReplayJsonText(JSON.stringify(parsed, null, 2));
                                setReplayError(null);
                              } catch {
                                // ignore invalid JSON
                              }
                            }}
                            className="text-[11px] font-medium text-blue-600 hover:underline whitespace-nowrap"
                          >
                            Fix: Set simulateFailure = false
                          </button>
                        )}
                      </div>

                      {activeStep.status === 'FAILED' ? (
                        <div>
                          <LightCodeEditor
                            value={replayJsonText}
                            onChange={(next) => {
                              setReplayJsonText(next);
                              setReplayError(null);
                            }}
                            language="json"
                            label="Editable Failed Step Input / Config JSON (edit before replay)"
                            heightClass="h-[140px]"
                            showLintPanel
                          />
                          {replayError && (
                            <p className="text-xs text-rose-600 mt-1">{replayError}</p>
                          )}
                        </div>
                      ) : (
                        <div>
                          <div className="text-[11px] font-medium text-slate-500 mb-1">
                            Step Input JSON
                          </div>
                          <pre className="p-2.5 text-xs font-mono bg-white border border-slate-200 rounded-md text-slate-700 overflow-x-auto">
                            {JSON.stringify(activeStep.inputJson, null, 2)}
                          </pre>
                        </div>
                      )}

                      <div>
                        <div className="text-[11px] font-medium text-slate-500 mb-1">
                          Step Output JSON
                        </div>
                        <pre
                          className={`p-2.5 text-xs font-mono border rounded-md overflow-x-auto ${
                            activeStep.status === 'FAILED'
                              ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                              : activeStep.status === 'WAITING'
                              ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                              : 'bg-white border-slate-200 text-slate-800'
                          }`}
                        >
                          {JSON.stringify(activeStep.outputJson, null, 2)}
                        </pre>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-slate-400 py-8 text-center">
                      Select a step to inspect input/output JSON.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Inject Test msg / HTTP API / MQTT Simulator Modal */}
      {showTestModal && activeFlow && (() => {
        const httpEntry = activeFlow.nodes.find((n) => n.type === 'http_request');
        const mqttEntry = activeFlow.nodes.find((n) => n.type === 'mqtt_in');
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
                <h3 className="text-sm font-semibold text-slate-900">
                  {httpEntry
                    ? `HTTP Request Tester: ${activeFlow.name}`
                    : mqttEntry
                    ? `MQTT Push Simulator: ${activeFlow.name}`
                    : `Inject Flow msg: ${activeFlow.name}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowTestModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  void handleExecuteTestTrigger(e);
                }}
                className="p-5 space-y-4 overflow-y-auto"
              >
                {boundColRecords.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Load Existing Record from{' '}
                      <span className="font-mono">{activeFlow.collectionId}</span>
                    </label>
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const rec = boundColRecords.find((r) => r.id === e.target.value);
                        if (rec) {
                          setTestPayloadJson(JSON.stringify(rec, null, 2));
                          setTestPayloadError(null);
                        }
                      }}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      <option value="" disabled>
                        Select a record to populate msg.payload...
                      </option>
                      {boundColRecords.map((rec) => (
                        <option key={rec.id} value={rec.id}>
                          {String(
                            boundColSchema ? rec[boundColSchema.displayField] ?? rec.id : rec.id
                          )}{' '}
                          ({rec.id})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {httpEntry ? (
                  <>
                    <div className="grid grid-cols-4 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Method
                        </label>
                        <select
                          value={testHttpMethod}
                          onChange={(e) => setTestHttpMethod(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md bg-white"
                        >
                          {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-3">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Endpoint Path
                        </label>
                        <input
                          type="text"
                          value={testHttpPath}
                          onChange={(e) => setTestHttpPath(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <LightCodeEditor
                        value={testHttpHeadersJson}
                        onChange={(next) => {
                          setTestHttpHeadersJson(next);
                          setTestPayloadError(null);
                        }}
                        language="json"
                        label="Request Headers (Auth / Content-Type)"
                        heightClass="h-[105px]"
                        showLineNumbers={false}
                      />
                      <LightCodeEditor
                        value={testHttpQueryJson}
                        onChange={(next) => {
                          setTestHttpQueryJson(next);
                          setTestPayloadError(null);
                        }}
                        language="json"
                        label="Query Params (?key=value)"
                        heightClass="h-[105px]"
                        showLineNumbers={false}
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {mqttEntry ? 'Incoming MQTT Topic (msg.topic)' : 'msg.topic'}
                    </label>
                    <input
                      type="text"
                      value={testTopic}
                      onChange={(e) => setTestTopic(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                )}

                <div>
                  <LightCodeEditor
                    value={testPayloadJson}
                    onChange={(next) => {
                      setTestPayloadJson(next);
                      setTestPayloadError(null);
                    }}
                    language="json"
                    label={httpEntry ? 'Request Body (msg.payload JSON)' : 'msg.payload (JSON)'}
                    heightClass="h-[165px]"
                    showLintPanel
                  />
                  {testPayloadError && (
                    <p className="text-xs text-rose-600 mt-1">{testPayloadError}</p>
                  )}
                </div>

                <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowTestModal(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {httpEntry ? 'Send HTTP Request' : mqttEntry ? 'Publish MQTT Push' : 'Inject msg'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* New Flow Modal */}
      {showNewFlowModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-semibold text-slate-900">Create Flow</h3>
              <button
                type="button"
                onClick={() => setShowNewFlowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateFlow} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Flow Name</label>
                <input
                  type="text"
                  required
                  value={newFlowName}
                  onChange={(e) => setNewFlowName(e.target.value)}
                  placeholder="e.g. PO_REST_Ingest_API"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Collection
                  </label>
                  <select
                    value={newFlowColId}
                    onChange={(e) => setNewFlowColId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white font-mono"
                  >
                    {workspace.collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Trigger Input
                  </label>
                  <select
                    value={newFlowEvent}
                    onChange={(e) => setNewFlowEvent(e.target.value as FlowTriggerEvent)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white font-mono"
                  >
                    {TRIGGER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Starter Architecture
                </label>
                <select
                  value={newFlowTemplate}
                  onChange={(e) => {
                    const nextTpl = e.target.value as
                      | 'standard'
                      | 'approval'
                      | 'batch_script'
                      | 'rest_api';
                    setNewFlowTemplate(nextTpl);
                    if (nextTpl === 'rest_api') setNewFlowEvent('http_in');
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="standard">Rule Eval + Condition + Webhook</option>
                  <option value="rest_api">
                    HTTP Request API + Validation + Catch Error + HTTP Response
                  </option>
                  <option value="approval">
                    Human Approval Gate + Telegram + Email + Audit
                  </option>
                  <option value="batch_script">Function Script + Split + Batch Join + Debug</option>
                </select>
              </div>
              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewFlowModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Create Flow
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Encrypted Integrations Vault Modal */}
      {vaultOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-5xl max-h-[88vh] flex flex-col">
            <IntegrationsVaultPanel
              configs={workspace.integrationConfigs ?? []}
              onUpdateConfigs={(nextConfigs) =>
                onUpdateWorkspace({
                  ...workspace,
                  integrationConfigs: nextConfigs,
                })
              }
              initialFilterKind={vaultFilterKind}
              onClose={() => setVaultOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

interface InlineNodeConfigEditorProps {
  node: FlowNode;
  flow: FlowSchema;
  workspace: CoreGridWorkspace;
  onChange: (updatedNode: FlowNode, updatedEdges?: FlowEdge[]) => void;
  onOpenVault?: (kind: IntegrationKind) => void;
}

const InlineNodeConfigEditor: React.FC<InlineNodeConfigEditorProps> = ({
  node,
  flow,
  workspace,
  onChange,
  onOpenVault,
}) => {
  const boundCollection = workspace.collections.find((c) => c.id === flow.collectionId);
  const otherNodes = flow.nodes.filter((n) => n.id !== node.id);
  const config = node.config;

  const [nodeSecretDraft, setNodeSecretDraft] = useState('');
  const [savingNodeSecret, setSavingNodeSecret] = useState(false);

  useEffect(() => {
    setNodeSecretDraft('');
  }, [node.id]);

  const setCfg = (patch: Record<string, unknown>) => {
    onChange({ ...node, config: { ...config, ...patch } });
  };

  const renderIntegrationSelector = (kind: IntegrationKind, title: string) => {
    const profiles = (workspace.integrationConfigs ?? []).filter((p) =>
      kind === 'mqtt_in' ? p.kind === 'mqtt_in' || p.kind === 'mqtt_out' : p.kind === kind
    );
    const selectedProfile = profiles.find((p) => p.id === String(config.integrationConfigId ?? ''));
    const getProfileSummary = (p: (typeof profiles)[number]) =>
      String(
        p.settings?.baseUrl ||
          p.settings?.brokerUrl ||
          p.settings?.defaultTopicPattern ||
          p.settings?.smtpHost ||
          p.settings?.defaultChatId ||
          p.settings?.defaultChannel ||
          p.settings?.provider ||
          p.id
      );

    return (
      <div className="p-2.5 rounded-md border border-emerald-200 bg-emerald-50/50 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-900">
            <KeyRound className="w-3 h-3 text-emerald-700" />
            {title} Connection Profile
          </label>
          <button
            type="button"
            onClick={() => onOpenVault?.(kind)}
            className="text-[10px] font-semibold text-blue-700 hover:underline"
          >
            Manage Config ({profiles.length})
          </button>
        </div>
        <select
          value={String(config.integrationConfigId ?? '')}
          onChange={(e) => {
            const picked = profiles.find((p) => p.id === e.target.value);
            const patch: Record<string, unknown> = { integrationConfigId: e.target.value };
            if (picked) {
              const baseUrl = String(picked.settings?.baseUrl ?? '');
              const brokerUrl = String(picked.settings?.brokerUrl ?? '');
              const defaultChatId = String(picked.settings?.defaultChatId ?? '');
              const defaultTopicPattern = String(picked.settings?.defaultTopicPattern ?? '');
              if (kind === 'webhook' && baseUrl && !String(config.url ?? '').trim()) {
                patch.url = baseUrl;
              }
              if ((kind === 'mqtt_out' || kind === 'mqtt_in') && brokerUrl && !String(config.brokerUrl ?? '').trim()) {
                patch.brokerUrl = brokerUrl;
              }
              if (kind === 'mqtt_in' && defaultTopicPattern && !String(config.topicPattern ?? '').trim()) {
                patch.topicPattern = defaultTopicPattern;
              }
              if (kind === 'telegram' && defaultChatId && !String(config.chatId ?? '').trim()) {
                patch.chatId = defaultChatId;
              }
            }
            setCfg(patch);
          }}
          className="w-full px-2 py-1.5 text-xs font-mono border border-emerald-300 rounded bg-white text-slate-800"
        >
          <option value="">-- Inline / Manual Node Settings --</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({getProfileSummary(p)}){!p.enabled ? ' [DISABLED]' : ''}
            </option>
          ))}
        </select>
        {selectedProfile ? (
          <div
            className={`text-[10px] font-mono px-2 py-1 rounded border flex items-center justify-between gap-2 ${
              selectedProfile.enabled
                ? 'bg-white border-emerald-200 text-slate-600'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            <span className="truncate">
              {getProfileSummary(selectedProfile)} ·{' '}
              {Object.keys(selectedProfile.encryptedSecrets ?? {}).length} AES-GCM secret(s)
            </span>
            <span className="shrink-0 font-semibold">
              {selectedProfile.enabled ? 'ENCRYPTED' : 'DISABLED'}
            </span>
          </div>
        ) : (
          <div className="text-[10px] text-slate-500">
            Select an encrypted profile to route this node through Vault credentials.
          </div>
        )}
      </div>
    );
  };

  const getTargetForBranch = (branch?: FlowBranchLabel) =>
    flow.edges.find((e) => e.source === node.id && e.branchLabel === branch)?.target ?? '';

  const setTargetForBranch = (targetId: string, branch?: FlowBranchLabel) => {
    const filtered = flow.edges.filter(
      (e) => !(e.source === node.id && e.branchLabel === branch)
    );
    if (!targetId) {
      onChange(node, filtered);
    } else {
      onChange(node, [
        ...filtered,
        {
          id: `edge_${Date.now()}_${branch ?? 'out'}`,
          source: node.id,
          target: targetId,
          branchLabel: branch,
        },
      ]);
    }
  };

  const scriptText = String(config.script ?? '');

  return (
    <div className="space-y-3.5 text-xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <span className="font-mono text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
          {node.type}
        </span>
        <span className="font-mono text-[10px] text-slate-400">{node.id}</span>
      </div>

      <div>
        <label className="block text-[11px] font-medium text-slate-600 mb-1">Node Label</label>
        <input
          type="text"
          value={node.label}
          onChange={(e) => onChange({ ...node, label: e.target.value })}
          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
        />
      </div>

      {node.type === 'trigger' && (
        <div className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Collection</label>
            <select
              value={String(config.collectionId ?? flow.collectionId)}
              onChange={(e) => setCfg({ collectionId: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white font-mono"
            >
              {workspace.collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Trigger Event
            </label>
            <select
              value={String(config.event ?? flow.triggerEvent)}
              onChange={(e) =>
                onChange({
                  ...node,
                  label: `1. Trigger: ${e.target.value}`,
                  config: { ...config, event: e.target.value },
                })
              }
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white font-mono"
            >
              {TRIGGER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Default msg.topic / MQTT Topic / HTTP Path
            </label>
            <input
              type="text"
              value={String(config.topic ?? `${flow.collectionId}/${flow.triggerEvent}`)}
              onChange={(e) => setCfg({ topic: e.target.value })}
              placeholder="orders/created or /api/hooks/po"
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
            />
          </div>
        </div>
      )}

      {node.type === 'http_request' && (() => {
        const authMode = String(config.authType ?? 'none');
        const authSecretEnv = config.authSecretEnv as EncryptedSecretEnvelope | undefined;
        return (
          <div className="space-y-3">
            {renderIntegrationSelector('webhook', 'HTTP Auth / Integration')}

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Method</label>
                <select
                  value={String(config.method ?? 'POST')}
                  onChange={(e) => setCfg({ method: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
                >
                  {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Endpoint Path
                </label>
                <input
                  type="text"
                  value={String(config.path ?? `/api/v1/${flow.collectionId}`)}
                  onChange={(e) => setCfg({ path: e.target.value })}
                  placeholder="/api/v1/purchase_orders"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            </div>

            {/* Authentication Settings */}
            <div className="p-2.5 rounded-md border border-slate-200 bg-slate-50/70 space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-600 flex items-center gap-1">
                <Lock className="w-3 h-3 text-blue-600" />
                Authentication Settings
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Auth Scheme
                  </label>
                  <select
                    value={authMode}
                    onChange={(e) => {
                      const nextAuth = e.target.value;
                      setCfg({
                        authType: nextAuth,
                        authHeaderName:
                          nextAuth === 'api_key' ? 'X-API-Key' : 'Authorization',
                      });
                    }}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="none">None (Public)</option>
                    <option value="inherit">Inherit from Vault Profile</option>
                    <option value="bearer">Bearer Token</option>
                    <option value="basic">Basic Auth</option>
                    <option value="api_key">API Key Header</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Header Name
                  </label>
                  <input
                    type="text"
                    value={String(
                      config.authHeaderName ?? (authMode === 'api_key' ? 'X-API-Key' : 'Authorization')
                    )}
                    onChange={(e) => setCfg({ authHeaderName: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
                  />
                </div>
              </div>

              {authMode === 'basic' && (
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Expected Username (Basic Auth)
                  </label>
                  <input
                    type="text"
                    value={String(config.authUsername ?? '')}
                    onChange={(e) => setCfg({ authUsername: e.target.value })}
                    placeholder="api_client"
                    className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
                  />
                </div>
              )}

              {['bearer', 'basic', 'api_key'].includes(authMode) && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-medium text-slate-600">
                      Encrypted Endpoint Secret (AES-GCM)
                    </span>
                    {authSecretEnv && (
                      <span className="font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                        Saved ({authSecretEnv.maskedPreview})
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="password"
                      value={nodeSecretDraft}
                      onChange={(e) => setNodeSecretDraft(e.target.value)}
                      placeholder={
                        authSecretEnv
                          ? 'Enter new secret to rotate...'
                          : 'Enter token / API key / password...'
                      }
                      className="flex-1 px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                    />
                    <button
                      type="button"
                      disabled={!nodeSecretDraft.trim() || savingNodeSecret}
                      onClick={async () => {
                        if (!nodeSecretDraft.trim()) return;
                        setSavingNodeSecret(true);
                        try {
                          const env = await encryptVaultSecret(nodeSecretDraft.trim());
                          await decryptVaultSecret(env);
                          setCfg({ authSecretEnv: env });
                          setNodeSecretDraft('');
                        } finally {
                          setSavingNodeSecret(false);
                        }
                      }}
                      className="px-2.5 py-1 text-[11px] font-medium text-white bg-emerald-600 rounded hover:bg-emerald-700 disabled:opacity-40 whitespace-nowrap"
                    >
                      {savingNodeSecret ? 'Encrypting...' : 'Encrypt'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Ingestion / Supply toggles */}
            <div className="p-2.5 rounded-md border border-slate-200 bg-white space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Collection Data Binding ({flow.collectionId})
              </div>
              <label className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(config.autoIngestOnWrite)}
                  onChange={(e) => setCfg({ autoIngestOnWrite: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Auto-ingest POST/PUT/PATCH body into collection</span>
              </label>
              <label className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(config.autoSupplyOnGet)}
                  onChange={(e) => setCfg({ autoSupplyOnGet: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Auto-supply collection records on GET (with ?query filters)</span>
              </label>
            </div>

            {/* Request Validation Check */}
            <div className="p-2.5 rounded-md border border-slate-200 bg-slate-50/70 space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                Request Validation Check (Returns HTTP 422)
              </div>
              <label className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(config.validateCollectionSchema)}
                  onChange={(e) => setCfg({ validateCollectionSchema: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Validate against {flow.collectionId} schema types &amp; required fields</span>
              </label>
              <div>
                <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                  Required Fields (comma-separated)
                </label>
                <input
                  type="text"
                  value={String(config.requiredFields ?? '')}
                  onChange={(e) => setCfg({ requiredFields: e.target.value })}
                  placeholder="po_number, vendor_id, amount"
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                />
              </div>
              <LightCodeEditor
                value={String(config.validationExpression ?? '')}
                onChange={(next) => setCfg({ validationExpression: next })}
                language="expression"
                lintContext={{
                  knownFields: (boundCollection?.fields ?? []).map((f) => f.name),
                  requireBooleanResult: true,
                }}
                label="Validation Expression (must eval true)"
                placeholder="msg.payload.amount > 0 && msg.payload.po_number != ''"
                heightClass="h-[72px]"
                showLineNumbers={false}
                wrapLines
              />
              <div>
                <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                  Custom Validation Error Message
                </label>
                <input
                  type="text"
                  value={String(config.validationErrorMessage ?? '')}
                  onChange={(e) => setCfg({ validationErrorMessage: e.target.value })}
                  placeholder="Optional custom 422 message"
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                />
              </div>
              <LightCodeEditor
                value={String(config.requestSchemaJson ?? '')}
                onChange={(next) => setCfg({ requestSchemaJson: next })}
                language="json"
                label="Request JSON Schema (optional)"
                placeholder={'{\n  "required": ["po_number"],\n  "properties": { "amount": { "type": "number", "minimum": 1 } }\n}'}
                heightClass="h-[95px]"
                showLineNumbers={false}
              />
            </div>
          </div>
        );
      })()}

      {node.type === 'http_response' && (
        <div className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              HTTP Status Code (static or {'{{msg.statusCode}}'})
            </label>
            <input
              type="text"
              value={String(config.statusCode ?? '{{msg.statusCode}}')}
              onChange={(e) => setCfg({ statusCode: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
            />
            <div className="flex flex-wrap gap-1 mt-1.5">
              {['{{msg.statusCode}}', '200', '201', '400', '401', '422', '500'].map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setCfg({ statusCode: sc })}
                  className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 hover:bg-indigo-50 text-slate-700 rounded border border-slate-200"
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>
          <LightCodeEditor
            value={String(
              config.headersJson ?? '{\n  "Content-Type": "application/json"\n}'
            )}
            onChange={(next) => setCfg({ headersJson: next })}
            language="json"
            label="Response Headers (JSON)"
            heightClass="h-[88px]"
            showLineNumbers={false}
          />
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Response Body Mode
            </label>
            <select
              value={String(config.bodyMode ?? 'msg_payload')}
              onChange={(e) => setCfg({ bodyMode: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
            >
              <option value="msg_payload">Forward msg.payload (or msg.error on 4xx/5xx)</option>
              <option value="json">Custom JSON Template</option>
              <option value="template">Plain Text / Custom Template</option>
            </select>
          </div>
          {String(config.bodyMode ?? 'msg_payload') !== 'msg_payload' && (
            <LightCodeEditor
              value={String(config.bodyTemplate ?? '')}
              onChange={(next) => setCfg({ bodyTemplate: next })}
              language={config.bodyMode === 'json' ? 'json' : 'template'}
              label="Response Body Template"
              heightClass="h-[100px]"
              showLineNumbers={false}
              wrapLines
            />
          )}
        </div>
      )}

      {node.type === 'mqtt_in' && (
        <div className="space-y-2.5">
          {renderIntegrationSelector('mqtt_in', 'MQTT Subscribe')}
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Broker URL Override
            </label>
            <input
              type="text"
              value={String(config.brokerUrl ?? 'mqtts://broker.internal.acme:8883')}
              onChange={(e) => setCfg({ brokerUrl: e.target.value })}
              placeholder="Blank uses profile Broker URL"
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Subscribe Topic Pattern (supports + and # wildcards)
            </label>
            <input
              type="text"
              value={String(config.topicPattern ?? `${flow.collectionId}/+/ingest`)}
              onChange={(e) => setCfg({ topicPattern: e.target.value })}
              placeholder="devices/+/telemetry or orders/#"
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">QoS</label>
              <select
                value={Number(config.qos ?? 1)}
                onChange={(e) => setCfg({ qos: Number(e.target.value) })}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
              >
                <option value={0}>0 (At most once)</option>
                <option value={1}>1 (At least once)</option>
                <option value={2}>2 (Exactly once)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Payload Format
              </label>
              <select
                value={String(config.payloadFormat ?? 'json')}
                onChange={(e) => setCfg({ payloadFormat: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
              >
                <option value="json">JSON Object</option>
                <option value="text">Raw Text</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={config.autoIngest !== false}
              onChange={(e) => setCfg({ autoIngest: e.target.checked })}
              className="rounded border-slate-300"
            />
            <span>Auto-upsert pushed MQTT JSON into {flow.collectionId}</span>
          </label>
        </div>
      )}

      {node.type === 'catch_error' && (() => {
        const catchScope = config.scope === 'selected' ? 'selected' : 'all';
        const targetNodeIds = Array.isArray(config.targetNodeIds)
          ? config.targetNodeIds.map((x) => String(x))
          : [];
        const catchableNodes = flow.nodes.filter(
          (n) => n.id !== node.id && n.type !== 'catch_error'
        );
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Exception Scope
              </label>
              <select
                value={catchScope}
                onChange={(e) => setCfg({ scope: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                <option value="all">Catch all exceptions in this flow (Global)</option>
                <option value="selected">Catch errors from selected nodes only</option>
              </select>
            </div>

            {catchScope === 'selected' && (
              <div className="p-2.5 rounded-md border border-slate-200 bg-slate-50 space-y-1.5 max-h-40 overflow-y-auto">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Watch Nodes
                </div>
                {catchableNodes.map((cn) => {
                  const checked = targetNodeIds.includes(cn.id);
                  return (
                    <label
                      key={cn.id}
                      className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const nextIds = e.target.checked
                            ? [...targetNodeIds, cn.id]
                            : targetNodeIds.filter((id) => id !== cn.id);
                          setCfg({ targetNodeIds: nextIds });
                        }}
                        className="rounded border-slate-300"
                      />
                      <span className="truncate">{cn.label}</span>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="p-2.5 rounded-md bg-rose-50/70 border border-rose-200 text-[11px] text-rose-900 space-y-1">
              <div className="font-semibold">Error Context Injected on Exception:</div>
              <div className="font-mono text-[10px] text-rose-800 space-y-0.5">
                <div>msg.error.message · msg.error.statusCode</div>
                <div>msg.error.source.name · msg.statusCode</div>
              </div>
            </div>
          </div>
        );
      })()}

      {node.type === 'function' && (
        <LightScriptEditor
          value={scriptText}
          onChange={(nextScript) => setCfg({ script: nextScript })}
        />
      )}

      {node.type === 'rule_eval' && (
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Decision Table
          </label>
          <select
            value={String(config.decisionTableId ?? '')}
            onChange={(e) => setCfg({ decisionTableId: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white font-mono"
          >
            <option value="">None</option>
            {workspace.decisionTables.map((dt) => (
              <option key={dt.id} value={dt.id}>
                {dt.name} ({dt.collectionId})
              </option>
            ))}
          </select>
        </div>
      )}

      {node.type === 'condition' && (
        <ConditionNodeConfigSection
          key={node.id}
          node={node}
          flow={flow}
          workspace={workspace}
          boundCollection={boundCollection}
          onChange={onChange}
          setCfg={setCfg}
        />
      )}

      {node.type === 'transform' && (
        <div className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Target Path (e.g. <code className="font-mono">msg.payload.notes</code> or{' '}
              <code className="font-mono">msg.topic</code>)
            </label>
            <input
              type="text"
              value={String(config.targetField ?? '')}
              onChange={(e) => setCfg({ targetField: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
            />
          </div>
          <LightCodeEditor
            value={String(config.expression ?? '')}
            onChange={(next) => setCfg({ expression: next })}
            language="template"
            lintContext={{ knownFields: (boundCollection?.fields ?? []).map((f) => f.name) }}
            label={
              <span>
                Expression (supports <code className="font-mono">{'{{msg.payload.field}}'}</code>)
              </span>
            }
            heightClass="h-[92px]"
            showLineNumbers={false}
            wrapLines
          />
        </div>
      )}

      {node.type === 'split' && (
        <div className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Array / String Field to Split (blank = <code className="font-mono">msg.payload</code>)
            </label>
            <input
              type="text"
              value={String(config.splitField ?? '')}
              onChange={(e) => setCfg({ splitField: e.target.value })}
              placeholder="items"
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              String Delimiter
            </label>
            <input
              type="text"
              value={String(config.delimiter ?? ',')}
              onChange={(e) => setCfg({ delimiter: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
            />
          </div>
        </div>
      )}

      {node.type === 'batch' && (
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Batch Mode</label>
            <select
              value={String(config.mode ?? 'join_parts')}
              onChange={(e) => setCfg({ mode: e.target.value })}
              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
            >
              <option value="join_parts">Join Split _parts</option>
              <option value="fixed_count">Fixed Batch Size</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Max Size</label>
            <input
              type="number"
              min={1}
              value={Number(config.batchSize ?? 10)}
              onChange={(e) => setCfg({ batchSize: Number(e.target.value) })}
              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
            />
          </div>
        </div>
      )}

      {node.type === 'subflow' && (
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Target Modular Flow
          </label>
          <select
            value={String(config.targetFlowId ?? '')}
            onChange={(e) => setCfg({ targetFlowId: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white font-mono"
          >
            <option value="">Select flow...</option>
            {workspace.flows
              .filter((f) => f.id !== flow.id)
              .map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.collectionId})
                </option>
              ))}
          </select>
        </div>
      )}

      {node.type === 'approval_wait' && (() => {
        const roles = getWorkspaceRoles(workspace);
        const groups = workspace.orgGroups ?? [];
        const positions = workspace.positions ?? [];
        const aclAlignment = checkApprovalMatrixAclAlignment(
          workspace,
          {
            assigneeRole: String(config.assigneeRole ?? 'Manager'),
            assigneeGroupId: String(config.assigneeGroupId ?? ''),
            assigneePositionId: String(config.assigneePositionId ?? ''),
            watchField: String(config.watchField ?? 'status'),
          },
          flow.collectionId
        );
        return (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Approver Role
                </label>
                <select
                  value={String(config.assigneeRole ?? 'Manager')}
                  onChange={(e) => setCfg({ assigneeRole: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                  <option value="Any">Any Role</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Resume Trigger
                </label>
                <select
                  value={String(config.waitMode ?? 'manual_or_status')}
                  onChange={(e) => setCfg({ waitMode: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="manual_or_status">Click OR Status Change</option>
                  <option value="manual_only">Button Click Only</option>
                  <option value="status_only">Status Update Only</option>
                </select>
              </div>
            </div>

            <div className="p-2.5 rounded-md border border-slate-200 bg-slate-50/70 space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Org Hierarchy &amp; Position Scope
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Target Org Group (Entity / Div / Dept / Team)
                </label>
                <select
                  value={String(config.assigneeGroupId ?? '')}
                  onChange={(e) => setCfg({ assigneeGroupId: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="">Any Org Group</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {getGroupPathLabel(workspace, g.id)} ({g.level})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2 items-center">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Position
                  </label>
                  <select
                    value={String(config.assigneePositionId ?? '')}
                    onChange={(e) => setCfg({ assigneePositionId: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="">Any Position</option>
                    {positions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} (L{p.levelRank})
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-700 pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.cascadeChildGroups !== false}
                    onChange={(e) => setCfg({ cascadeChildGroups: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  <span>Cascade child groups</span>
                </label>
              </div>
            </div>

            <div
              className={`p-2 rounded-md border text-[11px] flex items-start gap-1.5 ${
                aclAlignment.aligned
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {aclAlignment.aligned ? (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{aclAlignment.note}</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <div>
                <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                  Watch Field
                </label>
                <input
                  type="text"
                  value={String(config.watchField ?? 'status')}
                  onChange={(e) => setCfg({ watchField: e.target.value })}
                  className="w-full px-2 py-1 text-[11px] font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[10px] font-medium text-emerald-700 mb-0.5">
                  Approve Val
                </label>
                <input
                  type="text"
                  value={String(config.approveStatusValue ?? 'Approved')}
                  onChange={(e) => setCfg({ approveStatusValue: e.target.value })}
                  className="w-full px-2 py-1 text-[11px] font-mono border border-emerald-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[10px] font-medium text-rose-700 mb-0.5">
                  Reject Val
                </label>
                <input
                  type="text"
                  value={String(config.rejectStatusValue ?? 'Rejected')}
                  onChange={(e) => setCfg({ rejectStatusValue: e.target.value })}
                  className="w-full px-2 py-1 text-[11px] font-mono border border-rose-300 rounded"
                />
              </div>
            </div>
            <LightCodeEditor
              value={String(config.instructions ?? '')}
              onChange={(next) => setCfg({ instructions: next })}
              language="template"
              lintContext={{ knownFields: (boundCollection?.fields ?? []).map((f) => f.name) }}
              label="Reviewer Instructions (supports {{msg.payload.*}})"
              heightClass="h-[72px]"
              showLineNumbers={false}
              wrapLines
            />
          </div>
        );
      })()}

      {node.type === 'telegram' && (
        <div className="space-y-2.5">
          {renderIntegrationSelector('telegram', 'Telegram Bot')}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Fallback Secret Ref
              </label>
              <input
                type="text"
                value={String(config.botTokenRef ?? 'TELEGRAM_BOT_TOKEN')}
                onChange={(e) => setCfg({ botTokenRef: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Chat ID Override
              </label>
              <input
                type="text"
                value={String(config.chatId ?? '')}
                onChange={(e) => setCfg({ chatId: e.target.value })}
                placeholder="Blank uses profile Chat ID"
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          </div>
          <LightCodeEditor
            value={String(config.messageTemplate ?? '')}
            onChange={(next) => setCfg({ messageTemplate: next })}
            language="template"
            lintContext={{ knownFields: (boundCollection?.fields ?? []).map((f) => f.name) }}
            label="Message Template (Markdown / {{msg.*}})"
            heightClass="h-[92px]"
            showLineNumbers={false}
            wrapLines
          />
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(config.includeApproveButtons)}
              onChange={(e) => setCfg({ includeApproveButtons: e.target.checked })}
              className="rounded border-slate-300"
            />
            <span>Attach Inline Approve / Reject Callback Buttons</span>
          </label>
        </div>
      )}

      {node.type === 'email' && (
        <div className="space-y-2">
          {renderIntegrationSelector('email', 'SMTP Email')}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">To</label>
              <input
                type="text"
                value={String(config.to ?? '')}
                onChange={(e) => setCfg({ to: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">CC</label>
              <input
                type="text"
                value={String(config.cc ?? '')}
                onChange={(e) => setCfg({ cc: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Subject</label>
            <input
              type="text"
              value={String(config.subject ?? '')}
              onChange={(e) => setCfg({ subject: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
            />
          </div>
          <LightCodeEditor
            value={String(config.bodyTemplate ?? '')}
            onChange={(next) => setCfg({ bodyTemplate: next })}
            language="template"
            lintContext={{ knownFields: (boundCollection?.fields ?? []).map((f) => f.name) }}
            label="Email Body Template"
            heightClass="h-[92px]"
            showLineNumbers={false}
            wrapLines
          />
        </div>
      )}

      {node.type === 'mqtt_out' && (
        <div className="space-y-2">
          {renderIntegrationSelector('mqtt_out', 'MQTT Broker')}
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Broker URL Override
            </label>
            <input
              type="text"
              value={String(config.brokerUrl ?? 'mqtts://broker.internal.acme:8883')}
              onChange={(e) => setCfg({ brokerUrl: e.target.value })}
              placeholder="Blank uses profile Broker URL"
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Topic</label>
              <input
                type="text"
                value={String(config.topic ?? '')}
                onChange={(e) => setCfg({ topic: e.target.value })}
                placeholder="Blank uses msg.topic"
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">QoS</label>
              <select
                value={Number(config.qos ?? 1)}
                onChange={(e) => setCfg({ qos: Number(e.target.value) })}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
              >
                <option value={0}>0</option>
                <option value={1}>1</option>
                <option value={2}>2</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {node.type === 'webhook' && (
        <div className="space-y-2.5">
          {renderIntegrationSelector('webhook', 'HTTP Webhook')}
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Endpoint URL (or path appended to Profile Base URL)
            </label>
            <input
              type="text"
              value={String(config.url ?? '')}
              onChange={(e) => setCfg({ url: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Method</label>
              <select
                value={String(config.method ?? 'POST')}
                onChange={(e) => setCfg({ method: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
              >
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Timeout (ms)
              </label>
              <input
                type="number"
                value={Number(config.timeoutMs ?? 3000)}
                onChange={(e) => setCfg({ timeoutMs: Number(e.target.value) })}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(config.simulateFailure)}
              onChange={(e) => setCfg({ simulateFailure: e.target.checked })}
              className="rounded border-slate-300 text-rose-600"
            />
            <span>Simulate 504 Gateway Timeout Failure</span>
          </label>
        </div>
      )}

      {node.type === 'record_mutate' && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Operation</label>
              <select
                value={String(config.operation ?? 'update')}
                onChange={(e) => setCfg({ operation: e.target.value })}
                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                <option value="update">Update</option>
                <option value="create">Create</option>
                <option value="delete">Delete</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Collection
              </label>
              <select
                value={String(config.targetCollectionId ?? flow.collectionId)}
                onChange={(e) => setCfg({ targetCollectionId: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
              >
                {workspace.collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Field</label>
              <input
                type="text"
                value={String(config.field ?? '')}
                onChange={(e) => setCfg({ field: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Value</label>
              <input
                type="text"
                value={String(config.value ?? '')}
                onChange={(e) => setCfg({ value: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          </div>
        </div>
      )}

      {node.type === 'notification' && (
        <div className="space-y-2">
          {renderIntegrationSelector('notification', 'Team Alert')}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Channel</label>
              <select
                value={String(config.channel ?? 'Slack')}
                onChange={(e) => setCfg({ channel: e.target.value })}
                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                <option value="Slack">Slack</option>
                <option value="Teams">Teams</option>
                <option value="Discord">Discord</option>
                <option value="Email">Email</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Recipient
              </label>
              <input
                type="text"
                value={String(config.recipient ?? '')}
                onChange={(e) => setCfg({ recipient: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          </div>
          <LightCodeEditor
            value={String(config.message ?? '')}
            onChange={(next) => setCfg({ message: next })}
            language="template"
            lintContext={{ knownFields: (boundCollection?.fields ?? []).map((f) => f.name) }}
            label="Message Template"
            heightClass="h-[78px]"
            showLineNumbers={false}
            wrapLines
          />
        </div>
      )}

      {node.type === 'delay' && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Duration (ms)
            </label>
            <input
              type="number"
              min={0}
              value={Number(config.delayMs ?? 500)}
              onChange={(e) => setCfg({ delayMs: Number(e.target.value) })}
              className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Unit</label>
            <select
              value={String(config.unit ?? 'ms')}
              onChange={(e) => setCfg({ unit: e.target.value })}
              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
            >
              <option value="ms">Milliseconds</option>
              <option value="s">Seconds</option>
            </select>
          </div>
        </div>
      )}

      {node.type === 'wait' && (
        <WaitNodeConfigSection
          key={node.id}
          node={node}
          flow={flow}
          workspace={workspace}
          boundCollection={boundCollection}
          setCfg={setCfg}
        />
      )}

      {node.type === 'debug' && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Output Property
            </label>
            <input
              type="text"
              value={String(config.propertyPath ?? 'msg.payload')}
              onChange={(e) => setCfg({ propertyPath: e.target.value })}
              placeholder="msg.payload or msg"
              className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Level</label>
            <select
              value={String(config.level ?? 'info')}
              onChange={(e) => setCfg({ level: e.target.value })}
              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
            >
              <option value="info">info</option>
              <option value="warn">warn</option>
              <option value="error">error</option>
            </select>
          </div>
        </div>
      )}

      {node.type === 'audit_log' && (
        <div className="space-y-2">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Audit Collection
            </label>
            <select
              value={String(config.targetCollectionId ?? 'audit_logs')}
              onChange={(e) => setCfg({ targetCollectionId: e.target.value })}
              className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
            >
              {workspace.collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Event Name
            </label>
            <input
              type="text"
              value={String(config.eventName ?? '')}
              onChange={(e) => setCfg({ eventName: e.target.value })}
              className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Summary Template
            </label>
            <input
              type="text"
              value={String(config.summaryTemplate ?? '')}
              onChange={(e) => setCfg({ summaryTemplate: e.target.value })}
              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded"
            />
          </div>
        </div>
      )}

      {/* Outgoing Wires Editor */}
      <div className="pt-3 border-t border-slate-200 space-y-2">
        <div className="text-[11px] font-semibold text-slate-700">Outgoing Wires</div>
        {node.type === 'condition' ? (
          <div className="space-y-2">
            {getConditionNodeBranches(node).map((branch, idx) => (
              <div key={`${branch}_wire_${idx}`}>
                <label
                  className={`block text-[10px] font-medium mb-0.5 ${
                    branch === 'True'
                      ? 'text-emerald-700'
                      : branch === 'False' || branch === 'Default'
                      ? 'text-slate-600'
                      : 'text-amber-700'
                  }`}
                >
                  {branch} Branch →
                </label>
                <select
                  value={getTargetForBranch(branch)}
                  onChange={(e) => setTargetForBranch(e.target.value, branch)}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                >
                  <option value="">(End)</option>
                  {otherNodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        ) : node.type === 'approval_wait' ? (
          <div className="space-y-2">
            <div>
              <label className="block text-[10px] font-medium text-emerald-700 mb-0.5">
                Approved Branch →
              </label>
              <select
                value={getTargetForBranch('Approved')}
                onChange={(e) => setTargetForBranch(e.target.value, 'Approved')}
                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                <option value="">(End)</option>
                {otherNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-medium text-rose-700 mb-0.5">
                Rejected Branch →
              </label>
              <select
                value={getTargetForBranch('Rejected')}
                onChange={(e) => setTargetForBranch(e.target.value, 'Rejected')}
                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                <option value="">(End)</option>
                {otherNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div>
            <select
              value={getTargetForBranch(undefined)}
              onChange={(e) => setTargetForBranch(e.target.value, undefined)}
              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
            >
              <option value="">(End of flow)</option>
              {otherNodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
};

interface ConditionNodeConfigSectionProps {
  node: FlowNode;
  flow: FlowSchema;
  workspace: CoreGridWorkspace;
  boundCollection?: CoreGridWorkspace['collections'][number];
  onChange: (updatedNode: FlowNode, updatedEdges?: FlowEdge[]) => void;
  setCfg: (patch: Record<string, unknown>) => void;
}

const ConditionNodeConfigSection: React.FC<ConditionNodeConfigSectionProps> = ({
  node,
  flow,
  workspace,
  boundCollection,
  onChange,
  setCfg,
}) => {
  const mode = node.config.mode === 'switch' ? 'switch' : 'expression';
  const records = workspace.records[flow.collectionId] ?? [];
  const [testRecordId, setTestRecordId] = useState<string>(records[0]?.id ?? '__sample__');

  const testMsg: NodeRedMessage = useMemo(() => {
    const picked =
      records.find((r) => r.id === testRecordId) ??
      buildSchemaSamplePayload(workspace, flow.collectionId);
    return {
      _msgid: 'preview_msg',
      topic: `${flow.collectionId}/${flow.triggerEvent}`,
      payload: picked,
      meta: {
        collectionId: flow.collectionId,
        recordId: String(picked.id ?? 'sample'),
        event: flow.triggerEvent,
        actorRole: 'Admin',
        flowId: flow.id,
      },
    };
  }, [records, testRecordId, workspace, flow.collectionId, flow.triggerEvent, flow.id]);

  const currentExpr = deriveConditionExpression(node.config);
  const exprValidation = useMemo(
    () => validateConditionExpression(currentExpr, boundCollection),
    [currentExpr, boundCollection]
  );
  const exprLiveEval = useMemo(
    () => evalConditionExpression(currentExpr, testMsg, boundCollection),
    [currentExpr, testMsg, boundCollection]
  );

  const switchCases: SwitchCaseRule[] = Array.isArray(node.config.switchCases)
    ? (node.config.switchCases as SwitchCaseRule[])
    : [];
  const switchLiveEval = useMemo(
    () => evaluateSwitchCases(node.config, testMsg),
    [node.config, testMsg]
  );

  const switchModeTo = (nextMode: 'expression' | 'switch') => {
    if (nextMode === mode) return;
    if (nextMode === 'expression') {
      const expr =
        typeof node.config.expression === 'string' && node.config.expression.trim()
          ? node.config.expression
          : deriveConditionExpression(node.config) || 'msg.payload.amount > 5000';
      setCfg({ mode: 'expression', expression: expr });
      return;
    }

    // Initialize Switch Case defaults if empty
    let seededCases = switchCases;
    let defaultProp = String(node.config.switchProperty ?? '').trim();
    if (!defaultProp) {
      const enumField = boundCollection?.fields.find(
        (f) => f.type === 'enum' && (f.options?.length ?? 0) > 0
      );
      const firstField = enumField ?? boundCollection?.fields[0];
      defaultProp = firstField ? `msg.payload.${firstField.name}` : 'msg.payload.status';
    }
    if (seededCases.length === 0) {
      const enumField = boundCollection?.fields.find(
        (f) => f.type === 'enum' && (f.options?.length ?? 0) > 0
      );
      if (enumField && enumField.options && enumField.options.length >= 2) {
        seededCases = [
          {
            id: `case_${Date.now()}_1`,
            label: enumField.options[0],
            operator: '==',
            value: enumField.options[0],
          },
          {
            id: `case_${Date.now()}_2`,
            label: enumField.options[1],
            operator: '==',
            value: enumField.options[1],
          },
        ];
      } else {
        seededCases = [
          { id: `case_${Date.now()}_1`, label: 'Case 1', operator: '==', value: 'Pending' },
          { id: `case_${Date.now()}_2`, label: 'Case 2', operator: '==', value: 'Approved' },
        ];
      }
    }
    setCfg({
      mode: 'switch',
      switchProperty: defaultProp,
      switchCases: seededCases,
      switchStopOnFirstMatch: node.config.switchStopOnFirstMatch !== false,
      includeDefaultBranch: node.config.includeDefaultBranch !== false,
    });
  };

  const updateCase = (caseId: string, patch: Partial<SwitchCaseRule>) => {
    const oldCase = switchCases.find((c) => c.id === caseId);
    const nextCases = switchCases.map((c) => (c.id === caseId ? { ...c, ...patch } : c));
    // Keep any existing edge label in sync when renaming case label
    if (oldCase && patch.label !== undefined && patch.label.trim() && patch.label !== oldCase.label) {
      const updatedEdges = flow.edges.map((e) =>
        e.source === node.id && e.branchLabel === oldCase.label
          ? { ...e, branchLabel: patch.label!.trim() }
          : e
      );
      onChange({ ...node, config: { ...node.config, switchCases: nextCases } }, updatedEdges);
      return;
    }
    setCfg({ switchCases: nextCases });
  };

  const addCase = () => {
    const idx = switchCases.length + 1;
    setCfg({
      switchCases: [
        ...switchCases,
        {
          id: `case_${Date.now()}_${idx}`,
          label: `Case ${idx}`,
          operator: '==',
          value: '',
        },
      ],
    });
  };

  const removeCase = (caseId: string) => {
    const target = switchCases.find((c) => c.id === caseId);
    const nextCases = switchCases.filter((c) => c.id !== caseId);
    const nextEdges = target
      ? flow.edges.filter((e) => !(e.source === node.id && e.branchLabel === target.label))
      : flow.edges;
    onChange({ ...node, config: { ...node.config, switchCases: nextCases } }, nextEdges);
  };

  const fieldTokens = (boundCollection?.fields ?? []).slice(0, 6).map((f) => `msg.payload.${f.name}`);

  return (
    <div className="space-y-3">
      {/* Mode Switcher */}
      <div>
        <label className="block text-[11px] font-medium text-slate-600 mb-1">
          Evaluation Mode
        </label>
        <div className="grid grid-cols-2 p-0.5 bg-slate-100 rounded-md border border-slate-200">
          <button
            type="button"
            onClick={() => switchModeTo('expression')}
            className={`py-1.5 text-[11px] font-semibold rounded transition-colors ${
              mode === 'expression'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Boolean Expression
          </button>
          <button
            type="button"
            onClick={() => switchModeTo('switch')}
            className={`py-1.5 text-[11px] font-semibold rounded transition-colors ${
              mode === 'switch'
                ? 'bg-white text-amber-800 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Switch Case
          </button>
        </div>
      </div>

      {mode === 'expression' ? (
        <div className="space-y-2.5">
          <LightCodeEditor
            value={currentExpr}
            onChange={(next) => setCfg({ mode: 'expression', expression: next })}
            language="expression"
            lintContext={{
              knownFields: (boundCollection?.fields ?? []).map((f) => f.name),
              requireBooleanResult: true,
            }}
            label={
              <span>
                Boolean Expression (<code className="font-mono">true</code> /{' '}
                <code className="font-mono">false</code>)
              </span>
            }
            placeholder="msg.payload.amount > 5000 && msg.payload.status == 'Pending'"
            heightClass="h-[92px]"
            showLineNumbers={false}
            wrapLines
            extraDiagnostics={
              !exprValidation.valid && exprValidation.error
                ? [
                    {
                      line: 1,
                      severity: 'error',
                      rule: 'boolean-contract',
                      message: exprValidation.error,
                    },
                  ]
                : []
            }
          />

          {/* Quick Insert Tokens */}
          <div className="flex flex-wrap gap-1">
            {[...fieldTokens, 'msg.topic', '&&', '||', '==', '>', '.includes(\'\')'].map(
              (tok) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() =>
                    setCfg({
                      mode: 'expression',
                      expression: currentExpr ? `${currentExpr} ${tok}` : tok,
                    })
                  }
                  className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-200"
                >
                  {tok}
                </button>
              )
            )}
          </div>

          {/* Built-in Boolean Validation Diagnostic */}
          {!exprValidation.valid ? (
            <div className="p-2 rounded-md bg-rose-50 border border-rose-200 text-[11px] text-rose-800 flex items-start gap-1.5">
              <AlertOctagon className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
              <span>{exprValidation.error}</span>
            </div>
          ) : (
            <div className="p-2 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] text-emerald-800 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Built-in validator: Expression guarantees boolean true / false output.</span>
            </div>
          )}

          {/* Live Expression Sandbox Preview */}
          <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Live Eval Validation
              </span>
              <select
                value={testRecordId}
                onChange={(e) => setTestRecordId(e.target.value)}
                className="px-1.5 py-0.5 text-[10px] font-mono border border-slate-300 rounded bg-white max-w-[140px]"
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {String(
                      (boundCollection ? r[boundCollection.displayField] : undefined) ?? r.id
                    )}
                  </option>
                ))}
                {records.length === 0 && <option value="__sample__">Schema Sample</option>}
              </select>
            </div>
            {exprLiveEval.ok ? (
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-600">Evaluated Result:</span>
                <span
                  className={`px-2 py-0.5 rounded font-semibold ${
                    exprLiveEval.value
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-200 text-slate-800 border border-slate-300'
                  }`}
                >
                  {String(exprLiveEval.value)} → {exprLiveEval.value ? 'True' : 'False'} branch
                </span>
              </div>
            ) : (
              <div className="text-[11px] font-mono text-rose-700 bg-rose-50 border border-rose-200 rounded p-1.5">
                {exprLiveEval.error}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Switch Property / Expression
            </label>
            <input
              type="text"
              list="switch_props_datalist"
              value={String(node.config.switchProperty ?? '')}
              onChange={(e) => setCfg({ switchProperty: e.target.value })}
              placeholder="msg.payload.department or msg.topic"
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
            />
            <datalist id="switch_props_datalist">
              <option value="msg.topic" />
              {(boundCollection?.fields ?? []).map((f) => (
                <option key={f.name} value={`msg.payload.${f.name}`} />
              ))}
            </datalist>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-medium text-slate-600">Routing Rule</label>
            <select
              value={node.config.switchStopOnFirstMatch === false ? 'all' : 'first'}
              onChange={(e) => setCfg({ switchStopOnFirstMatch: e.target.value === 'first' })}
              className="px-2 py-1 text-[11px] border border-slate-300 rounded bg-white"
            >
              <option value="first">Stop after first match</option>
              <option value="all">Check all matching cases</option>
            </select>
          </div>

          {/* Cases List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-700">
                Cases ({switchCases.length})
              </span>
              <button
                type="button"
                onClick={addCase}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
              >
                <Plus className="w-3 h-3" />
                Add Case
              </button>
            </div>

            {switchCases.length === 0 ? (
              <div className="p-2.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded">
                Add at least one Case rule to route messages.
              </div>
            ) : (
              <div className="space-y-2">
                {switchCases.map((c, idx) => {
                  const caseExprCheck =
                    c.operator === 'expr'
                      ? validateConditionExpression(c.value, boundCollection)
                      : null;
                  return (
                    <div
                      key={c.id}
                      className="p-2 rounded-md border border-slate-200 bg-slate-50/70 space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-400 w-4">
                          #{idx + 1}
                        </span>
                        <input
                          type="text"
                          value={c.label}
                          onChange={(e) => updateCase(c.id, { label: e.target.value })}
                          placeholder="Branch label"
                          className="flex-1 px-2 py-1 text-[11px] font-mono font-semibold border border-slate-300 rounded bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => removeCase(c.id)}
                          title="Delete case"
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        <select
                          value={c.operator}
                          onChange={(e) =>
                            updateCase(c.id, { operator: e.target.value as SwitchCaseOperator })
                          }
                          className="col-span-2 px-1.5 py-1 text-[11px] font-mono border border-slate-300 rounded bg-white"
                        >
                          <option value="==">==</option>
                          <option value="!=">!=</option>
                          <option value=">">&gt;</option>
                          <option value=">=">&gt;=</option>
                          <option value="<">&lt;</option>
                          <option value="<=">&lt;=</option>
                          <option value="contains">contains</option>
                          <option value="in">in (csv)</option>
                          <option value="expr">expr (bool)</option>
                        </select>
                        {c.operator === 'expr' ? (
                          <div className="col-span-3">
                            <LightCodeEditor
                              value={c.value}
                              onChange={(next) => updateCase(c.id, { value: next })}
                              language="expression"
                              compact
                              showLintPanel={false}
                              lintContext={{
                                knownFields: (boundCollection?.fields ?? []).map((f) => f.name),
                                requireBooleanResult: true,
                              }}
                              placeholder="msg.payload.amount > 5000"
                            />
                          </div>
                        ) : (
                          <input
                            type="text"
                            value={c.value}
                            onChange={(e) => updateCase(c.id, { value: e.target.value })}
                            placeholder="Match value..."
                            className="col-span-3 px-2 py-1 text-[11px] font-mono border border-slate-300 rounded bg-white"
                          />
                        )}
                      </div>
                      {caseExprCheck && !caseExprCheck.valid && (
                        <div className="text-[10px] text-rose-700 bg-rose-50 border border-rose-200 rounded px-1.5 py-1">
                          {caseExprCheck.error}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <label className="flex items-center gap-2 text-[11px] text-slate-700 pt-1">
              <input
                type="checkbox"
                checked={node.config.includeDefaultBranch !== false}
                onChange={(e) => setCfg({ includeDefaultBranch: e.target.checked })}
                className="rounded border-slate-300"
              />
              <span>Include "Default" fallback branch (otherwise)</span>
            </label>
          </div>

          {/* Live Switch Case Tester */}
          <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Live Switch Test
              </span>
              <select
                value={testRecordId}
                onChange={(e) => setTestRecordId(e.target.value)}
                className="px-1.5 py-0.5 text-[10px] font-mono border border-slate-300 rounded bg-white max-w-[140px]"
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {String(
                      (boundCollection ? r[boundCollection.displayField] : undefined) ?? r.id
                    )}
                  </option>
                ))}
                {records.length === 0 && <option value="__sample__">Schema Sample</option>}
              </select>
            </div>
            {switchLiveEval.ok ? (
              <div className="text-[11px] font-mono space-y-1">
                <div className="text-slate-500 truncate">
                  Value: <strong className="text-slate-800">{String(switchLiveEval.targetValue)}</strong>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-slate-600">Route:</span>
                  {switchLiveEval.matchedBranches.length === 0 ? (
                    <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                      None (Halted)
                    </span>
                  ) : (
                    switchLiveEval.matchedBranches.map((br) => (
                      <span
                        key={br}
                        className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200 font-semibold"
                      >
                        {br}
                      </span>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="text-[11px] font-mono text-rose-700 bg-rose-50 border border-rose-200 rounded p-1.5">
                {switchLiveEval.error}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// Light-Theme Syntax-Highlighted Script Editor with Live Linting Diagnostics
// ============================================================================

const SCRIPT_KEYWORDS = new Set([
  'const',
  'let',
  'var',
  'if',
  'else',
  'return',
  'throw',
  'true',
  'false',
  'null',
  'undefined',
  'new',
]);

const SCRIPT_BUILTINS = new Set([
  'msg',
  'payload',
  'topic',
  'meta',
  'node',
  'env',
  'flowControl',
  'Math',
  'JSON',
  'Date',
  'Number',
  'String',
  'Boolean',
  'Array',
  'now',
  'today',
  'date',
  'dateTime',
  'addMinutes',
  'subMinutes',
  'addHours',
  'subHours',
  'addDays',
  'subDays',
  'startOfDay',
  'endOfDay',
  'setTime',
  'flow_process_id',
  'flow_node_transaction_id',
]);

function renderHighlightedLine(line: string): React.ReactNode {
  if (!line) return '\u00A0';
  const tokens: React.ReactNode[] = [];
  const tokenRegex =
    /(\/\/.*$|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_$][a-zA-Z0-9_$]*\b|[=<>!+\-*/%&|?:.;,(){}[\]]+)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(line.slice(lastIdx, match.index));
    }
    const tok = match[0];
    let cls = 'text-slate-800';
    if (tok.startsWith('//')) {
      cls = 'text-slate-400 italic';
    } else if (tok.startsWith("'") || tok.startsWith('"') || tok.startsWith('`')) {
      cls = 'text-emerald-700';
    } else if (/^\d/.test(tok)) {
      cls = 'text-amber-700';
    } else if (SCRIPT_KEYWORDS.has(tok)) {
      cls = 'text-purple-700 font-semibold';
    } else if (SCRIPT_BUILTINS.has(tok)) {
      cls = 'text-blue-700 font-medium';
    } else if (/^[=<>!+\-*/%&|?:]+$/.test(tok)) {
      cls = 'text-rose-700';
    } else if (/^[.,;(){}[\]]+$/.test(tok)) {
      cls = 'text-slate-500';
    }

    tokens.push(
      <span key={keyIdx++} className={cls}>
        {tok}
      </span>
    );
    lastIdx = match.index + tok.length;
  }
  if (lastIdx < line.length) {
    tokens.push(line.slice(lastIdx));
  }
  return tokens;
}

const LightScriptEditor: React.FC<{
  value: string;
  onChange: (next: string) => void;
}> = ({ value, onChange }) => {
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const diagnostics = useMemo<ScriptLintDiagnostic[]>(() => lintNodeRedScript(value), [value]);
  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warnCount = diagnostics.filter((d) => d.severity === 'warning').length;
  const lines = useMemo(() => value.split('\n'), [value]);
  const diagByLine = useMemo(() => {
    const map = new Map<number, ScriptLintDiagnostic['severity']>();
    diagnostics.forEach((d) => {
      const prev = map.get(d.line);
      if (prev !== 'error') {
        map.set(d.line, d.severity);
      }
    });
    return map;
  }, [diagnostics]);

  const handleScroll = () => {
    if (!textareaRef.current) return;
    const { scrollTop, scrollLeft } = textareaRef.current;
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop;
      preRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  };

  const insertSnippet = (snippet: string) => {
    const trimmed = value.trimEnd();
    if (/\breturn\s+msg;\s*$/.test(trimmed)) {
      const idx = trimmed.lastIndexOf('return');
      onChange(`${trimmed.slice(0, idx)}${snippet}\n${trimmed.slice(idx)}`);
    } else {
      onChange(trimmed ? `${trimmed}\n${snippet}` : snippet);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[11px] font-medium text-slate-700">
          Script (Light Editor · <code className="font-mono">msg</code> &amp;{' '}
          <code className="font-mono">flowControl</code>)
        </label>
        {errorCount > 0 ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
            <AlertOctagon className="w-3 h-3" />
            {errorCount} Error{errorCount > 1 ? 's' : ''}
          </span>
        ) : warnCount > 0 ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
            <AlertTriangle className="w-3 h-3" />
            {warnCount} Warning{warnCount > 1 ? 's' : ''}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
            <CheckCircle2 className="w-3 h-3" />
            Lint OK
          </span>
        )}
      </div>

      {/* Light-Theme Syntax-Highlighted Code Editor */}
      <div
        className={`relative flex rounded-md border bg-white overflow-hidden h-[200px] ${
          errorCount > 0
            ? 'border-rose-400 ring-1 ring-rose-200'
            : 'border-slate-300 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-200'
        }`}
      >
        {/* Line Numbers Gutter */}
        <div
          ref={gutterRef}
          className="w-8 shrink-0 bg-slate-50 border-r border-slate-200 py-2.5 overflow-hidden select-none text-right font-mono text-[11px] leading-5"
        >
          {lines.map((_, idx) => {
            const lineNo = idx + 1;
            const sev = diagByLine.get(lineNo);
            return (
              <div
                key={lineNo}
                className={`px-1.5 ${
                  sev === 'error'
                    ? 'bg-rose-100 text-rose-700 font-semibold'
                    : sev === 'warning'
                    ? 'bg-amber-100 text-amber-700 font-semibold'
                    : 'text-slate-400'
                }`}
              >
                {lineNo}
              </div>
            );
          })}
        </div>

        {/* Highlighted Layer + Transparent Input Layer */}
        <div className="relative flex-1 overflow-hidden bg-white">
          <pre
            ref={preRef}
            aria-hidden="true"
            className="absolute inset-0 m-0 p-2.5 font-mono text-[11px] leading-5 overflow-hidden pointer-events-none whitespace-pre"
          >
            {lines.map((line, i) => (
              <div key={i}>{renderHighlightedLine(line)}</div>
            ))}
          </pre>
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault();
                const el = e.currentTarget;
                const start = el.selectionStart;
                const end = el.selectionEnd;
                const nextVal = `${value.slice(0, start)}  ${value.slice(end)}`;
                onChange(nextVal);
                requestAnimationFrame(() => {
                  el.selectionStart = el.selectionEnd = start + 2;
                });
              }
            }}
            spellCheck={false}
            wrap="off"
            className="relative z-10 w-full h-full p-2.5 font-mono text-[11px] leading-5 bg-transparent text-transparent caret-slate-900 focus:outline-none resize-none overflow-auto whitespace-pre selection:bg-blue-200/50"
          />
        </div>
      </div>

      {/* Quick Snippets for flowControl & DateTime */}
      <div className="flex flex-wrap gap-1">
        {[
          {
            label: 'flowControl.closeWait()',
            code: `flowControl.closeWait(msg.payload.wait_tx_id, 'Closed by function script');`,
          },
          {
            label: 'flowControl.skipNode()',
            code: `flowControl.skipNode(msg.payload.target_tx_id, 'Skipped by script');`,
          },
          {
            label: 'flowControl.terminateProcess()',
            code: `flowControl.terminateProcess(msg.payload.flow_process_id, 'Terminated by script');`,
          },
          {
            label: 'addDays(+3)',
            code: `msg.payload.follow_up_at = addDays(now(), 3);`,
          },
          {
            label: 'throw Error()',
            code: `if (!msg.payload.po_number) throw new Error('PO number is required');`,
          },
        ].map((snip) => (
          <button
            key={snip.label}
            type="button"
            onClick={() => insertSnippet(snip.code)}
            className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded border border-slate-200"
          >
            + {snip.label}
          </button>
        ))}
      </div>

      {/* Real-time Linting Diagnostics Panel */}
      {diagnostics.length > 0 && (
        <div className="space-y-1 max-h-28 overflow-y-auto">
          {diagnostics.map((d, idx) => (
            <div
              key={`${d.line}_${d.rule}_${idx}`}
              className={`px-2 py-1.5 rounded border text-[10px] flex items-start gap-1.5 ${
                d.severity === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {d.severity === 'error' ? (
                <AlertOctagon className="w-3 h-3 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <span className="font-mono font-semibold">Line {d.line}</span>{' '}
                <span className="font-mono text-[9px] opacity-75">[{d.rule}]</span>: {d.message}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="text-[10px] text-slate-500 leading-relaxed">
        Context: <code className="font-mono">env.flow_process_id</code>,{' '}
        <code className="font-mono">env.flow_node_transaction_id</code>,{' '}
        <code className="font-mono">flowControl.closeWait()</code>,{' '}
        <code className="font-mono">flowControl.skipNode()</code>,{' '}
        <code className="font-mono">flowControl.terminateProcess()</code>
      </div>
    </div>
  );
};

// ============================================================================
// Wait Until (DateTime Expression) Node Inspector Section
// ============================================================================

const WaitNodeConfigSection: React.FC<{
  node: FlowNode;
  flow: FlowSchema;
  workspace: CoreGridWorkspace;
  boundCollection?: CoreGridWorkspace['collections'][number];
  setCfg: (patch: Record<string, unknown>) => void;
}> = ({ node, flow, workspace, boundCollection, setCfg }) => {
  const waitUntilExpr = String(node.config.waitUntilExpr ?? 'now() + 5m');
  const records = workspace.records[flow.collectionId] ?? [];
  const [testRecordId, setTestRecordId] = useState<string>(records[0]?.id ?? '__sample__');

  const testMsg: NodeRedMessage = useMemo(() => {
    const picked =
      records.find((r) => r.id === testRecordId) ??
      buildSchemaSamplePayload(workspace, flow.collectionId);
    return {
      _msgid: 'wait_preview_msg',
      topic: `${flow.collectionId}/${flow.triggerEvent}`,
      payload: picked,
      meta: {
        collectionId: flow.collectionId,
        recordId: String(picked.id ?? 'sample'),
        event: flow.triggerEvent,
        actorRole: 'Admin',
        flowId: flow.id,
      },
    };
  }, [records, testRecordId, workspace, flow.collectionId, flow.triggerEvent, flow.id]);

  const staticCheck = useMemo(() => validateDateTimeExpression(waitUntilExpr), [waitUntilExpr]);
  const liveEval = useMemo(
    () => evalDateTimeExpression(waitUntilExpr, testMsg),
    [waitUntilExpr, testMsg]
  );

  const dateFields = (boundCollection?.fields ?? []).filter(
    (f) => f.type === 'date' || f.type === 'datetime' || /date|time|at|due/i.test(f.name)
  );
  const sampleDateField = dateFields[0]?.name ?? 'due_date';

  return (
    <div className="space-y-2.5">
      <LightCodeEditor
        value={waitUntilExpr}
        onChange={(next) => setCfg({ waitUntilExpr: next })}
        language="datetime"
        lintContext={{ knownFields: (boundCollection?.fields ?? []).map((f) => f.name) }}
        label="Wait Until DateTime Expression"
        placeholder={`now() + 5m  or  msg.payload.${sampleDateField} + 3 hari`}
        heightClass="h-[74px]"
        showLineNumbers={false}
        wrapLines
        extraDiagnostics={
          !staticCheck.valid && staticCheck.error
            ? [
                {
                  line: 1,
                  severity: 'error',
                  rule: 'datetime-expr',
                  message: staticCheck.error,
                },
              ]
            : []
        }
      />

      {/* Preset DateTime Expression Chips */}
      <div className="flex flex-wrap gap-1">
        {[
          'now() + 5m',
          'now() + 2h',
          `msg.payload.${sampleDateField} + 3 hari`,
          `msg.payload.${sampleDateField} - 7`,
          "setTime(addDays(today(), 1), '09:00')",
          "'2026-12-31T23:59:00'",
        ].map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setCfg({ waitUntilExpr: preset })}
            className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 hover:bg-amber-50 hover:text-amber-800 text-slate-700 rounded border border-slate-200"
          >
            {preset}
          </button>
        ))}
      </div>

      {!staticCheck.valid && (
        <div className="p-2 rounded-md bg-rose-50 border border-rose-200 text-[11px] text-rose-800 flex items-start gap-1.5">
          <AlertOctagon className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
          <span>{staticCheck.error}</span>
        </div>
      )}

      <label className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={node.config.skipIfPast !== false}
          onChange={(e) => setCfg({ skipIfPast: e.target.checked })}
          className="rounded border-slate-300"
        />
        <span>Auto-continue immediately if resolved DateTime is already in the past</span>
      </label>

      {/* Live DateTime Resolution Preview */}
      <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Live DateTime Preview
          </span>
          <select
            value={testRecordId}
            onChange={(e) => setTestRecordId(e.target.value)}
            className="px-1.5 py-0.5 text-[10px] font-mono border border-slate-300 rounded bg-white max-w-[140px]"
          >
            {records.map((r) => (
              <option key={r.id} value={r.id}>
                {String(
                  (boundCollection ? r[boundCollection.displayField] : undefined) ?? r.id
                )}
              </option>
            ))}
            {records.length === 0 && <option value="__sample__">Schema Sample</option>}
          </select>
        </div>

        {liveEval.ok ? (
          <div className="text-[11px] font-mono space-y-0.5">
            <div className="text-slate-700">
              Target: <strong className="text-slate-900">{liveEval.formatted}</strong>
            </div>
            <div className="text-[10px] text-slate-500 truncate">ISO: {liveEval.iso}</div>
            <div className="text-[10px]">
              {(liveEval.deltaMs ?? 0) > 0 ? (
                <span className="text-amber-700 font-semibold">
                  Pauses workflow (+{Math.round((liveEval.deltaMs ?? 0) / 60000)}m ahead) until
                  target time or early Close/Skip/Terminate.
                </span>
              ) : (
                <span className="text-emerald-700 font-semibold">
                  Target time is in the past{' '}
                  {node.config.skipIfPast !== false ? '(passes immediately)' : '(holds in WAITING)'}.
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="text-[11px] font-mono text-rose-700 bg-rose-50 border border-rose-200 rounded p-1.5">
            {liveEval.error}
          </div>
        )}
      </div>
    </div>
  );
};
