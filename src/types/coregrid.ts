export type FieldType =
  | 'string'
  | 'text'
  | 'number'
  | 'currency'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'email'
  | 'url'
  | 'enum'
  | 'json'
  | 'relation'
  | 'binary';

export interface BinaryObjectRef {
  objectKey: string;
  bucket: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  etag?: string | null;
  uploadedAt: string;
  url: string;
}

export interface CollectionField {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  unique?: boolean;
  options?: string[];
  relationCollectionId?: string;
  relationDisplayField?: string;
  defaultValue?: string | number | boolean;
  placeholder?: string;
  description?: string;
  min?: number;
  max?: number;
  currencyCode?: string;
}

export interface CollectionSchema {
  id: string;
  name: string;
  displayField: string;
  description?: string;
  fields: CollectionField[];
}

export interface CoreGridRecord {
  id: string;
  [key: string]: unknown;
}

export type BlockType = 'kpi' | 'table' | 'form' | 'kanban' | 'widget' | 'reusable';

export type WidgetCategory =
  | 'general'
  | 'layout'
  | 'navigation'
  | 'data_entry'
  | 'data_display'
  | 'feedback'
  | 'enterprise';

export type RuntimeWidgetType =
  // Enterprise Data Blocks
  | 'kpi'
  | 'table'
  | 'form'
  | 'kanban'
  | 'reusable_instance'
  // General (4)
  | 'button'
  | 'float_button'
  | 'icon'
  | 'typography'
  // Layout (7)
  | 'divider'
  | 'flex'
  | 'grid'
  | 'layout'
  | 'masonry'
  | 'space'
  | 'splitter'
  // Navigation (7)
  | 'anchor'
  | 'breadcrumb'
  | 'dropdown'
  | 'menu'
  | 'pagination'
  | 'steps'
  | 'tabs'
  // Data Entry (18)
  | 'autocomplete'
  | 'cascader'
  | 'checkbox'
  | 'color_picker'
  | 'date_picker'
  | 'input'
  | 'input_number'
  | 'mentions'
  | 'radio'
  | 'rate'
  | 'select'
  | 'slider'
  | 'switch'
  | 'time_picker'
  | 'transfer'
  | 'tree_select'
  | 'upload'
  // Data Display (21 + chart & gauge)
  | 'avatar'
  | 'badge'
  | 'calendar'
  | 'card'
  | 'carousel'
  | 'collapse'
  | 'descriptions'
  | 'empty'
  | 'image'
  | 'list'
  | 'popover'
  | 'qrcode'
  | 'segmented'
  | 'statistic'
  | 'tag'
  | 'timeline'
  | 'tooltip'
  | 'tour'
  | 'tree'
  | 'treemap'
  | 'chart'
  | 'gauge'
  // Feedback (11)
  | 'alert'
  | 'drawer'
  | 'message'
  | 'modal'
  | 'notification'
  | 'popconfirm'
  | 'progress'
  | 'result'
  | 'skeleton'
  | 'spin'
  | 'watermark';

export interface KpiBlockConfig {
  aggregation: 'count' | 'sum' | 'avg';
  field?: string;
  filterField?: string;
  filterValue?: string;
  unit?: string;
  format?: 'currency' | 'number';
}

export interface BlockStyleConfig {
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  borderRadius?: string;
  padding?: string;
  margin?: string;
  shadow?: 'none' | 'sm' | 'md' | 'lg';
  textAlign?: 'left' | 'center' | 'right';
  fontSize?: string;
  fontWeight?: string;
  width?: string;
  minHeight?: string;
  className?: string;
}

export interface PageBlock {
  id: string;
  type: BlockType;
  widgetType?: RuntimeWidgetType;
  title: string;
  collectionId: string;
  /** Legacy 1..4 span used by 4-column grid; newer layouts use span24 (1..24) */
  colSpan?: 1 | 2 | 3 | 4;
  /** 24-column grid span (1..24) for OutSystems/Grid responsive layouts */
  span24?: number;
  visibleFields?: string[];
  kpiConfig?: KpiBlockConfig;
  kanbanGroupField?: string;
  showCreateButton?: boolean;
  /** Arbitrary widget configuration (labels, options, chart series, action triggers, etc.) */
  props?: Record<string, unknown>;
  /** Nested child blocks for container widgets (Flex, Grid, Card, Space, Masonry, Form, Modal, Drawer, Watermark) */
  children?: PageBlock[];
  /** Named child slots for multi-slot widgets (Layout: header/sider/content/footer, Splitter: pane1/pane2, Tabs: tab_<key>, Collapse: panel_<key>) */
  slots?: Record<string, PageBlock[]>;
  /** Element-level visual styling */
  styleConfig?: BlockStyleConfig;
  /** Scoped CSS declarations for this element */
  customCss?: string;
  /** Reference ID when type === 'reusable' or widgetType === 'reusable_instance' */
  reusableBlockId?: string;
}

export interface ReusableBlockDefinition {
  id: string;
  name: string;
  description?: string;
  category?: string;
  rootBlock: PageBlock;
  createdAt: string;
  updatedAt: string;
}

export interface AppRuntimeTheme {
  presetId: string;
  name: string;
  primaryColor: string;
  accentColor: string;
  canvasBg: string;
  surfaceBg: string;
  borderColor: string;
  textColor: string;
  mutedTextColor: string;
  borderRadiusPx: number;
  density: 'compact' | 'comfortable' | 'spacious';
  fontFamily: 'inter' | 'system' | 'mono' | 'serif';
  customCss: string;
}

export interface PageSchema {
  id: string;
  title: string;
  icon: string;
  description?: string;
  blocks: PageBlock[];
}

export type RuleOperator =
  | '<='
  | '<'
  | '>'
  | '>='
  | '=='
  | '!='
  | 'in'
  | 'not_in'
  | 'between'
  | 'contains'
  | 'is_empty'
  | 'is_not_empty';

export type AggregateKind = 'lookup' | 'count' | 'sum' | 'avg' | 'min' | 'max';

export type AggregateFilterOperator = '==' | '!=' | '>' | '<' | '>=' | '<=' | 'in' | 'contains';

export interface RuleAggregateFilter {
  id: string;
  field: string;
  operator: AggregateFilterOperator;
  valueSource: 'static' | 'record_field';
  value: string;
}

export interface RuleAggregateSource {
  id: string;
  alias: string;
  kind: AggregateKind;
  sourceCollectionId: string;
  targetField?: string;
  filters: RuleAggregateFilter[];
}

export interface DecisionCondition {
  id: string;
  field: string;
  operator: RuleOperator;
  compareToType?: 'static' | 'variable';
  value: string;
}

export interface DecisionOutput {
  field: string;
  value: string;
}

export type RuleActionType =
  | 'set_field'
  | 'mutate_record'
  | 'trigger_flow'
  | 'control_flow'
  | 'reject_save';

export type FlowControlAction = 'skip' | 'close' | 'terminate';

export interface RuleAction {
  id: string;
  type: RuleActionType;
  field?: string;
  value?: string;
  targetCollectionId?: string;
  operation?: 'create' | 'update';
  matchField?: string;
  matchValueExpr?: string;
  targetField?: string;
  flowId?: string;
  flowPayloadTemplate?: string;
  controlAction?: FlowControlAction;
  controlTargetMode?: 'bound_record' | 'process_id' | 'node_transaction_id';
  controlTargetExpr?: string;
  controlFlowId?: string;
  controlNote?: string;
  rejectMessage?: string;
}

export interface DecisionRuleRow {
  id: string;
  name: string;
  enabled?: boolean;
  conditions: DecisionCondition[];
  outputs: DecisionOutput[];
  actions?: RuleAction[];
}

export interface DecisionTableSchema {
  id: string;
  name: string;
  collectionId: string;
  hookEvent: 'beforeSave' | 'onCreate' | 'onUpdate' | 'onDelete';
  hitPolicy?: 'first_match' | 'all_matches';
  description?: string;
  aggregates?: RuleAggregateSource[];
  rules: DecisionRuleRow[];
}

export type FlowNodeType =
  | 'trigger'
  | 'http_request'
  | 'http_response'
  | 'mqtt_in'
  | 'catch_error'
  | 'rule_eval'
  | 'condition'
  | 'function'
  | 'transform'
  | 'split'
  | 'batch'
  | 'delay'
  | 'wait'
  | 'subflow'
  | 'approval_wait'
  | 'webhook'
  | 'mqtt_out'
  | 'telegram'
  | 'email'
  | 'notification'
  | 'record_mutate'
  | 'audit_log'
  | 'debug';

export interface FlowNode {
  id: string;
  stepNumber: number;
  type: FlowNodeType;
  label: string;
  position: { x: number; y: number };
  config: Record<string, unknown>;
}

export type FlowBranchLabel =
  | 'True'
  | 'False'
  | 'Approved'
  | 'Rejected'
  | 'Default'
  | (string & {});

export type SwitchCaseOperator =
  | '=='
  | '!='
  | '>'
  | '>='
  | '<'
  | '<='
  | 'contains'
  | 'in'
  | 'expr';

export interface SwitchCaseRule {
  id: string;
  label: string;
  operator: SwitchCaseOperator;
  value: string;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  branchLabel?: FlowBranchLabel;
}

export type FlowTriggerEvent =
  | 'onCreate'
  | 'onUpdate'
  | 'onDelete'
  | 'onRuleMatch'
  | 'http_in'
  | 'webhook_in'
  | 'mqtt_in'
  | 'manual';

export interface FlowSchema {
  id: string;
  name: string;
  collectionId: string;
  triggerEvent: FlowTriggerEvent;
  triggerRuleTableId?: string;
  triggerRuleId?: string;
  enabled: boolean;
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export type StepStatus = 'SUCCESS' | 'FAILED' | 'SKIPPED' | 'WAITING';

export interface NodeRedMessage {
  _msgid: string;
  topic: string;
  payload: unknown;
  headers?: Record<string, string>;
  query?: Record<string, unknown>;
  params?: Record<string, string>;
  statusCode?: number;
  error?: {
    message: string;
    statusCode?: number;
    source?: {
      id: string;
      type: string;
      name: string;
    };
    timestamp?: string;
    nodeTransactionId?: string;
  };
  httpMeta?: {
    method?: string;
    path?: string;
    receivedAt?: string;
    authenticatedAs?: string;
    headers?: Record<string, string>;
    query?: Record<string, unknown>;
    params?: Record<string, string>;
  };
  meta?: {
    collectionId?: string;
    recordId?: string;
    event?: string;
    actorRole?: RoleId;
    transactionId?: string;
    flowId?: string;
    flow_process_id?: string;
    flow_node_transaction_id?: string;
  };
  _parts?: {
    id: string;
    index: number;
    count: number;
  };
  [key: string]: unknown;
}

export interface DebugMessageEntry {
  id: string;
  timestamp: string;
  flowId: string;
  flowName: string;
  nodeId: string;
  nodeLabel: string;
  level: 'info' | 'warn' | 'error';
  topic: string;
  propertyPath: string;
  data: unknown;
}

export interface PendingApprovalTask {
  id: string;
  runLogId: string;
  flow_process_id?: string;
  flow_node_transaction_id?: string;
  flowId: string;
  flowName: string;
  nodeId: string;
  nodeLabel: string;
  collectionId: string;
  recordId: string;
  recordSummary: string;
  assigneeRole: RoleId | 'Any';
  assigneeGroupId?: string;
  assigneeGroupName?: string;
  cascadeChildGroups?: boolean;
  assigneePositionId?: string;
  assigneePositionTitle?: string;
  aclAligned?: boolean;
  aclAlignmentNote?: string;
  waitMode: 'manual_or_status' | 'manual_only' | 'status_only';
  watchField: string;
  approveStatusValue: string;
  rejectStatusValue: string;
  instructions: string;
  pausedMsg: NodeRedMessage;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SKIPPED' | 'CLOSED' | 'TERMINATED';
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNote?: string;
}

export interface WaitingNodeTask {
  id: string;
  runLogId: string;
  flow_process_id: string;
  flow_node_transaction_id: string;
  flowId: string;
  flowName: string;
  nodeId: string;
  nodeLabel: string;
  collectionId: string;
  recordId: string;
  recordSummary: string;
  waitUntilExpr: string;
  waitUntilIso: string;
  pausedMsg: NodeRedMessage;
  status: 'WAITING' | 'COMPLETED' | 'SKIPPED' | 'CLOSED' | 'TERMINATED';
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionAction?: FlowControlAction | 'timer_elapsed';
  resolutionNote?: string;
}

export interface StepExecutionLog {
  nodeId: string;
  nodeLabel: string;
  nodeType: FlowNodeType;
  flow_node_transaction_id?: string;
  status: StepStatus;
  startedAt: string;
  durationMs: number;
  inputJson: Record<string, unknown>;
  outputJson: Record<string, unknown>;
}

export interface FlowRunLog {
  id: string;
  flow_process_id?: string;
  flowId: string;
  flowName: string;
  recordId: string;
  triggerEvent: FlowTriggerEvent;
  triggeredBy?: string;
  transactionId?: string;
  idempotencyKey?: string;
  deduplicatedTriggers?: string[];
  status: 'SUCCESS' | 'FAILED' | 'WAITING_APPROVAL' | 'WAITING' | 'TERMINATED';
  startedAt: string;
  completedAt: string;
  steps: StepExecutionLog[];
  httpResponse?: {
    statusCode: number;
    headers: Record<string, string>;
    body: unknown;
    path?: string;
    method?: string;
  };
  caughtException?: {
    nodeId: string;
    nodeLabel: string;
    message: string;
    statusCode?: number;
  };
}

export type RoleId = string;

export interface RoleDefinition {
  id: string;
  name: string;
  description?: string;
  rank: number;
  isSystem?: boolean;
}

export type OrgGroupLevel = 'entity' | 'division' | 'department' | 'team' | 'unit';

export interface OrgGroup {
  id: string;
  code: string;
  name: string;
  level: OrgGroupLevel;
  parentGroupId: string | null;
  description?: string;
}

export interface OrgPosition {
  id: string;
  code: string;
  title: string;
  levelRank: number;
  groupId?: string;
  defaultRoleId?: string;
  description?: string;
}

export interface OrgMember {
  id: string;
  employeeName: string;
  email?: string;
  roleId: RoleId;
  groupId: string;
  positionId: string;
  extraGroupIds?: string[];
}

export interface GlobalEmployeeProfile {
  userId: string;
  employeeName: string;
  email: string;
  groupId: string;
  positionId: string;
  extraGroupIds?: string[];
}

export interface GlobalOrgDirectory {
  orgGroups: OrgGroup[];
  positions: OrgPosition[];
  employees: GlobalEmployeeProfile[];
}

export type RoleMappingTargetType = 'user' | 'position' | 'group';

export interface RoleAssignmentRule {
  id: string;
  roleId: RoleId;
  targetType: RoleMappingTargetType;
  targetId: string;
  cascadeChildGroups?: boolean;
}

export interface ActorContext {
  roleId: RoleId;
  memberId?: string;
  employeeName?: string;
  groupId?: string;
  positionId?: string;
}

export interface CollectionACL {
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  rowFilter: string;
  hiddenFields: string[];
  readOnlyFields: string[];
}

export interface ScopedACLRule {
  id: string;
  name: string;
  enabled: boolean;
  priority: number;
  collectionId: string;
  roleIds: string[];
  groupIds: string[];
  cascadeChildGroups: boolean;
  positionIds: string[];
  effect: 'allow' | 'restrict';
  canRead?: boolean;
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  rowFilter: string;
  hiddenFields: string[];
  readOnlyFields: string[];
}

export type RoleACLMap = Record<string, Record<string, CollectionACL>>;

export type IntegrationKind =
  | 'telegram'
  | 'email'
  | 'webhook'
  | 'mqtt_out'
  | 'mqtt_in'
  | 'notification';

export interface EncryptedSecretEnvelope {
  alg: 'AES-GCM-256';
  iv: string;
  ciphertext: string;
  maskedPreview: string;
  keyFingerprint: string;
  updatedAt: string;
}

export interface IntegrationConfig {
  id: string;
  kind: IntegrationKind;
  name: string;
  description?: string;
  enabled: boolean;
  /** Non-sensitive connection metadata (hosts, ports, chat IDs, channels, endpoints, auth mode) */
  settings: Record<string, string | number | boolean>;
  /** AES-256-GCM encrypted credentials keyed by secret field name (e.g., botToken, password, apiKey, webhookUrl) */
  encryptedSecrets: Record<string, EncryptedSecretEnvelope>;
  createdAt: string;
  updatedAt: string;
}

export interface CoreGridWorkspace {
  id: string;
  name: string;
  description: string;
  collections: CollectionSchema[];
  records: Record<string, CoreGridRecord[]>;
  pages: PageSchema[];
  decisionTables: DecisionTableSchema[];
  flows: FlowSchema[];
  executionLogs: FlowRunLog[];
  pendingApprovals?: PendingApprovalTask[];
  waitingTasks?: WaitingNodeTask[];
  debugLogs?: DebugMessageEntry[];
  roles?: RoleDefinition[];
  orgGroups?: OrgGroup[];
  positions?: OrgPosition[];
  orgMembers?: OrgMember[];
  roleMappings?: RoleAssignmentRule[];
  aclPolicies?: ScopedACLRule[];
  integrationConfigs?: IntegrationConfig[];
  appTheme?: AppRuntimeTheme;
  reusableBlocks?: ReusableBlockDefinition[];
  acl: RoleACLMap;
}

export type CommitType = 'init' | 'manual' | 'autocommit' | 'rollback' | 'import';

export interface CommitDiffItem {
  section:
    | 'Workspace'
    | 'Collections'
    | 'Pages'
    | 'Blocks'
    | 'Theme'
    | 'Rules'
    | 'Flows'
    | 'Roles'
    | 'Org Groups'
    | 'Position'
    | 'Members'
    | 'ACL'
    | 'Integrations'
    | 'Records';
  action: 'added' | 'modified' | 'removed';
  target: string;
  detail: string;
}

export interface WorkspaceCommit {
  id: string;
  parentId: string | null;
  message: string;
  author: string;
  timestamp: string;
  type: CommitType;
  changeCount: number;
  diffSummary: CommitDiffItem[];
  snapshot: CoreGridWorkspace;
}

export interface VersioningSettings {
  autoCommitEnabled: boolean;
  promptAfterChanges: number;
  promptAfterSeconds: number;
  autoCommitAfterChanges: number;
  autoCommitIdleSeconds: number;
}

export type PlatformRoleId = 'IT_USERS' | 'APP_USERS';

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  platformRole: PlatformRoleId;
  /** True only for the first registered user (Platform Administrator) */
  isPlatformAdmin: boolean;
  /** 1-based registration order (#1 = Platform Administrator) */
  registrationOrder: number;
  registeredAt: string;
  linkedMemberId?: string;
}


