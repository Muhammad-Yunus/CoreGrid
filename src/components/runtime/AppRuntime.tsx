import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Ban,
  BarChart3,
  Box,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Hourglass,
  Kanban,
  LayoutDashboard,
  Plus,
  Settings,
  SkipForward,
  Table2,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  controlFlowTransaction,
  evaluateActorCanApproveTask,
  getGroupPathLabel,
  resolveApprovalTask,
} from '../../engine/coreEngine';
import {
  ActorContext,
  BlockType,
  CoreGridWorkspace,
  PageBlock,
  PageSchema,
  RoleId,
} from '../../types/coregrid';
import { BlockConfigDrawer } from './BlockConfigDrawer';
import { DynamicForm } from './DynamicForm';
import { DynamicKPI } from './DynamicKPI';
import { DynamicKanban } from './DynamicKanban';
import { DynamicTable } from './DynamicTable';

interface AppRuntimeProps {
  workspace: CoreGridWorkspace;
  role: RoleId;
  actor?: ActorContext;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
  onSwitchToStudio?: () => void;
}

function getPageIcon(iconName: string) {
  switch (iconName) {
    case 'LayoutDashboard':
      return LayoutDashboard;
    case 'FileText':
      return FileText;
    case 'Building2':
      return Building2;
    case 'Kanban':
      return Kanban;
    default:
      return Box;
  }
}

function colSpanClass(colSpan?: 1 | 2 | 3 | 4): string {
  switch (colSpan) {
    case 1:
      return 'col-span-1';
    case 2:
      return 'col-span-1 md:col-span-2';
    case 3:
      return 'col-span-1 md:col-span-2 lg:col-span-3';
    default:
      return 'col-span-1 md:col-span-2 lg:col-span-4';
  }
}

export const AppRuntime: React.FC<AppRuntimeProps> = ({
  workspace,
  role,
  actor,
  onUpdateWorkspace,
  onSwitchToStudio,
}) => {
  const effectiveActor: ActorContext = actor ?? { roleId: role };
  const actorDisplay = effectiveActor.employeeName
    ? `${effectiveActor.employeeName} (${role})`
    : role;
  const actorGroupLabel = effectiveActor.groupId
    ? getGroupPathLabel(workspace, effectiveActor.groupId)
    : '';
  const [activePageId, setActivePageId] = useState<string>(workspace.pages[0]?.id ?? '');
  const [uiDesignMode, setUiDesignMode] = useState<boolean>(false);
  const [editingBlock, setEditingBlock] = useState<PageBlock | null>(null);
  const [showAddBlockModal, setShowAddBlockModal] = useState(false);
  const [showAddPageModal, setShowAddPageModal] = useState(false);
  const [showApprovalsPanel, setShowApprovalsPanel] = useState(false);

  // Add Page modal state
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageIcon, setNewPageIcon] = useState('Box');

  // Add Block modal state
  const [newBlockType, setNewBlockType] = useState<BlockType>('table');
  const [newBlockTitle, setNewBlockTitle] = useState('');
  const [newBlockCollectionId, setNewBlockCollectionId] = useState<string>(
    workspace.collections[0]?.id ?? ''
  );

  useEffect(() => {
    if (!workspace.pages.some((p) => p.id === activePageId)) {
      setActivePageId(workspace.pages[0]?.id ?? '');
    }
  }, [workspace.id, workspace.pages, activePageId]);

  useEffect(() => {
    if (
      !workspace.collections.some((c) => c.id === newBlockCollectionId) &&
      workspace.collections.length > 0
    ) {
      setNewBlockCollectionId(workspace.collections[0].id);
    }
  }, [workspace.collections, newBlockCollectionId]);

  const activePage = workspace.pages.find((p) => p.id === activePageId) ?? workspace.pages[0];

  const updatePage = (updatedPage: PageSchema) => {
    onUpdateWorkspace({
      ...workspace,
      pages: workspace.pages.map((p) => (p.id === updatedPage.id ? updatedPage : p)),
    });
  };

  const handleAddPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPageTitle.trim()) return;
    const newPage: PageSchema = {
      id: `page_${Date.now()}`,
      title: newPageTitle.trim(),
      icon: newPageIcon,
      blocks: [],
    };
    onUpdateWorkspace({
      ...workspace,
      pages: [...workspace.pages, newPage],
    });
    setActivePageId(newPage.id);
    setNewPageTitle('');
    setShowAddPageModal(false);
  };

  const handleDeletePage = (pageId: string) => {
    if (workspace.pages.length <= 1) return;
    const remaining = workspace.pages.filter((p) => p.id !== pageId);
    onUpdateWorkspace({ ...workspace, pages: remaining });
    if (activePageId === pageId) {
      setActivePageId(remaining[0].id);
    }
  };

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePage || !newBlockCollectionId) return;
    const col = workspace.collections.find((c) => c.id === newBlockCollectionId);
    const defaultTitle =
      newBlockTitle.trim() ||
      (newBlockType === 'kpi'
        ? `${col?.name ?? 'Collection'} Count`
        : newBlockType === 'table'
        ? `${col?.name ?? 'Collection'} Records`
        : newBlockType === 'form'
        ? `Create ${col?.name ?? 'Record'}`
        : `${col?.name ?? 'Collection'} Board`);

    const firstNum = col?.fields.find((f) => f.type === 'number')?.name;
    const firstEnum = col?.fields.find((f) => f.type === 'enum')?.name;

    const newBlock: PageBlock = {
      id: `blk_${Date.now()}`,
      type: newBlockType,
      title: defaultTitle,
      collectionId: newBlockCollectionId,
      colSpan: newBlockType === 'kpi' ? 1 : 4,
      showCreateButton: newBlockType === 'table' ? true : undefined,
      kpiConfig:
        newBlockType === 'kpi'
          ? {
              aggregation: firstNum ? 'sum' : 'count',
              field: firstNum,
              format: 'number',
            }
          : undefined,
      kanbanGroupField: newBlockType === 'kanban' ? firstEnum : undefined,
    };

    updatePage({
      ...activePage,
      blocks: [...activePage.blocks, newBlock],
    });
    setNewBlockTitle('');
    setShowAddBlockModal(false);
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    if (!activePage) return;
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= activePage.blocks.length) return;
    const copy = [...activePage.blocks];
    const [removed] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, removed);
    updatePage({ ...activePage, blocks: copy });
  };

  const deleteBlock = (blockId: string) => {
    if (!activePage) return;
    updatePage({
      ...activePage,
      blocks: activePage.blocks.filter((b) => b.id !== blockId),
    });
  };

  return (
    <div className="flex flex-1 min-h-0 bg-slate-50">
      {/* Left Navigation Sidebar */}
      <aside className="w-60 shrink-0 bg-white border-r border-slate-200 flex flex-col">
        <div className="px-4 py-3.5 border-b border-slate-100">
          <span className="text-xs font-semibold text-slate-500">Pages</span>
        </div>

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {workspace.pages.map((page) => {
            const Icon = getPageIcon(page.icon);
            const isActive = activePage?.id === page.id;
            return (
              <div key={page.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActivePageId(page.id)}
                  className={`flex-1 flex items-center gap-2.5 px-3 py-2 text-sm rounded-md transition-colors text-left truncate ${
                    isActive
                      ? 'bg-slate-100 text-slate-900 font-medium'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                  <span className="truncate">{page.title}</span>
                </button>
                {uiDesignMode && workspace.pages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeletePage(page.id)}
                    title="Delete page"
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}

          {uiDesignMode && (
            <button
              type="button"
              onClick={() => setShowAddPageModal(true)}
              className="w-full mt-2 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 border border-dashed border-slate-300 rounded-md hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/40 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Page
            </button>
          )}
        </nav>

        <div className="p-3 border-t border-slate-100 text-xs text-slate-500">
          <div className="flex items-center justify-between">
            <span>Collections</span>
            <span className="font-mono tabular-nums font-medium text-slate-700">
              {workspace.collections.length}
            </span>
          </div>
          <div className="flex items-center justify-between mt-1">
            <span>Active Role</span>
            <span className="font-medium text-slate-700">{role}</span>
          </div>
          {effectiveActor.employeeName && (
            <div className="flex items-center justify-between mt-1 gap-2">
              <span className="shrink-0">Actor</span>
              <span className="font-medium text-slate-700 truncate" title={effectiveActor.employeeName}>
                {effectiveActor.employeeName}
              </span>
            </div>
          )}
          {actorGroupLabel && (
            <div className="mt-1 text-[11px] text-slate-400 truncate" title={actorGroupLabel}>
              {actorGroupLabel}
            </div>
          )}
        </div>
      </aside>

      {/* Main Dynamic Canvas */}
      <main className="flex-1 overflow-y-auto p-6">
        {activePage ? (
          <div className="max-w-7xl mx-auto">
            {/* Page Header & UI Design Mode Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-semibold text-slate-900 tracking-tight font-display">
                  {activePage.title}
                </h1>
              </div>

              <div className="flex items-center gap-3">
                {((workspace.pendingApprovals ?? []).some((t) => t.status === 'PENDING') ||
                  (workspace.waitingTasks ?? []).some((w) => w.status === 'WAITING')) && (
                  <button
                    type="button"
                    onClick={() => setShowApprovalsPanel((p) => !p)}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 whitespace-nowrap"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Workflow Queue (
                    {
                      (workspace.pendingApprovals ?? []).filter((t) => {
                        if (t.status !== 'PENDING') return false;
                        const rec = (workspace.records[t.collectionId] ?? []).find(
                          (r) => r.id === t.recordId
                        );
                        return evaluateActorCanApproveTask(workspace, effectiveActor, t, rec)
                          .allowed;
                      }).length +
                      (workspace.waitingTasks ?? []).filter((w) => w.status === 'WAITING').length
                    }
                    )
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setUiDesignMode((p) => !p)}
                  className={`inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    uiDesignMode
                      ? 'bg-orange-50 border-orange-300 text-orange-800'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>UI Design Mode: {uiDesignMode ? 'ON' : 'OFF'}</span>
                  <span
                    className={`w-7 h-4 rounded-full relative transition-colors ${
                      uiDesignMode ? 'bg-orange-500' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
                        uiDesignMode ? 'left-3.5' : 'left-0.5'
                      }`}
                    />
                  </span>
                </button>

                {uiDesignMode && (
                  <button
                    type="button"
                    onClick={() => setShowAddBlockModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Block
                  </button>
                )}
              </div>
            </div>

            {showApprovalsPanel &&
              ((workspace.pendingApprovals ?? []).some((t) => t.status === 'PENDING') ||
                (workspace.waitingTasks ?? []).some((w) => w.status === 'WAITING')) && (
                <div className="mb-6 bg-white border border-amber-300 rounded-xl p-4 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-600" />
                      <h3 className="text-sm font-semibold text-slate-900">
                        Active Workflow Approvals &amp; Wait Gates
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowApprovalsPanel(false)}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {(workspace.waitingTasks ?? []).some((w) => w.status === 'WAITING') && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                        <Hourglass className="w-3.5 h-3.5 text-amber-600" />
                        <span>
                          Wait Until Gates (
                          {(workspace.waitingTasks ?? []).filter((w) => w.status === 'WAITING').length}
                          )
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {(workspace.waitingTasks ?? [])
                          .filter((w) => w.status === 'WAITING')
                          .map((wt) => (
                            <div
                              key={wt.id}
                              className="border border-amber-200 rounded-lg p-3.5 bg-amber-50/40 flex flex-col justify-between gap-2.5"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-mono font-semibold text-slate-900 truncate">
                                    {wt.recordSummary} ({wt.collectionId})
                                  </span>
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                                    WAITING
                                  </span>
                                </div>
                                <div className="text-[11px] font-mono text-slate-600">
                                  Flow: {wt.flowName} · Gate: {wt.nodeLabel}
                                </div>
                                <div className="text-[10px] font-mono bg-white border border-amber-200 rounded px-2 py-1 space-y-0.5 text-slate-700">
                                  <div className="truncate">
                                    <span className="text-slate-400">until:</span>{' '}
                                    {new Date(wt.waitUntilIso).toLocaleString()} ({wt.waitUntilExpr})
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
                              </div>
                              <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-amber-200/60">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateWorkspace(
                                      controlFlowTransaction(workspace, {
                                        action: 'skip',
                                        targetMode: 'node_transaction_id',
                                        targetId: wt.flow_node_transaction_id,
                                        actorRole: role,
                                        reason: `Wait skipped in App Runtime by ${actorDisplay}`,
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
                                        reason: `Wait closed early in App Runtime by ${actorDisplay}`,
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
                                        reason: `Process terminated in App Runtime by ${actorDisplay}`,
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
                    </div>
                  )}

                  {(workspace.pendingApprovals ?? []).some((t) => t.status === 'PENDING') && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-800">
                        Human-in-the-Loop Approvals (
                        {(workspace.pendingApprovals ?? []).filter((t) => t.status === 'PENDING').length}
                        )
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {(workspace.pendingApprovals ?? [])
                          .filter((t) => t.status === 'PENDING')
                          .map((task) => {
                            const taskRecord = (workspace.records[task.collectionId] ?? []).find(
                              (r) => r.id === task.recordId
                            );
                            const approvalAccess = evaluateActorCanApproveTask(
                              workspace,
                              effectiveActor,
                              task,
                              taskRecord
                            );
                            const canAct = approvalAccess.allowed;
                            return (
                              <div
                                key={task.id}
                                className="border border-slate-200 rounded-lg p-3.5 bg-amber-50/40 flex flex-col justify-between gap-3"
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <span className="text-xs font-mono font-semibold text-slate-900">
                                      {task.recordSummary} ({task.collectionId})
                                    </span>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                                        Role: {task.assigneeRole}
                                      </span>
                                      {task.assigneeGroupName && (
                                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                          {task.assigneeGroupName}
                                          {task.cascadeChildGroups !== false ? ' (+sub)' : ''}
                                        </span>
                                      )}
                                      {task.assigneePositionTitle && (
                                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                          {task.assigneePositionTitle}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-500">
                                    Flow: {task.flowName} · Gate: {task.nodeLabel}
                                  </div>
                                  {task.aclAligned === false && task.aclAlignmentNote && (
                                    <div className="text-[10px] px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                                      {task.aclAlignmentNote}
                                    </div>
                                  )}
                                  {(task.flow_process_id || task.flow_node_transaction_id) && (
                                    <div className="text-[10px] font-mono text-slate-500 flex flex-wrap gap-2">
                                      {task.flow_process_id && (
                                        <span className="text-blue-700">proc: {task.flow_process_id}</span>
                                      )}
                                      {task.flow_node_transaction_id && (
                                        <span className="text-indigo-700">
                                          ntx: {task.flow_node_transaction_id}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                  <p className="text-xs text-slate-700 pt-1">{task.instructions}</p>
                                </div>
                                <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-200/60">
                                  <span className="text-[10px] font-mono text-slate-500">
                                    Or update {task.watchField} → {task.approveStatusValue} /{' '}
                                    {task.rejectStatusValue}
                                  </span>
                                  {canAct ? (
                                    <div className="flex items-center gap-1.5 shrink-0">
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
                                                reason: `Approval skipped in App Runtime by ${actorDisplay}`,
                                              })
                                            )
                                          }
                                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
                                        >
                                          <SkipForward className="w-3 h-3" />
                                          Skip
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateWorkspace(
                                            resolveApprovalTask(
                                              workspace,
                                              task.id,
                                              'REJECTED',
                                              actorDisplay,
                                              `Rejected by ${actorDisplay} in App Runtime`
                                            )
                                          )
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-700 bg-white border border-rose-300 rounded hover:bg-rose-50"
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
                                              actorDisplay,
                                              `Approved by ${actorDisplay} in App Runtime`
                                            )
                                          )
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-emerald-600 rounded hover:bg-emerald-700"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Approve
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-amber-800 italic text-right">
                                      {approvalAccess.reason ?? `Switch role to ${task.assigneeRole} to act`}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>
              )}

            {/* Dynamic Blocks Grid */}
            {activePage.blocks.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-xl p-12 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  This page has no blocks yet
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  {workspace.collections.length === 0
                    ? 'Create your first collection in Platform Studio -> Data Modeler, then enable UI Design Mode to drop blocks here.'
                    : 'Enable UI Design Mode and click "+ Add Block" to bind KPIs, tables, forms, or Kanban boards to any collection.'}
                </p>
                <div className="mt-5 flex items-center justify-center gap-3">
                  {workspace.collections.length === 0 && onSwitchToStudio && (
                    <button
                      type="button"
                      onClick={onSwitchToStudio}
                      className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                    >
                      Open Data Modeler
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setUiDesignMode(true);
                      if (workspace.collections.length > 0) {
                        setShowAddBlockModal(true);
                      }
                    }}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                  >
                    {uiDesignMode ? 'Add Block' : 'Enable UI Design Mode'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
                {activePage.blocks.map((block, index) => (
                  <div
                    key={block.id}
                    className={`${colSpanClass(block.colSpan)} ${
                      uiDesignMode
                        ? 'relative border-2 border-dashed border-blue-400 rounded-lg p-1.5 pt-7 bg-blue-50/20'
                        : ''
                    }`}
                  >
                    {uiDesignMode && (
                      <div className="absolute top-1 left-2 right-2 flex items-center justify-between gap-2 z-10">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium bg-blue-600 text-white rounded">
                          {block.type.toUpperCase()} · {block.collectionId || 'unbound'}
                        </span>
                        <div className="inline-flex items-center gap-0.5 bg-white border border-slate-200 rounded px-1 py-0.5 shadow-xs">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => moveBlock(index, -1)}
                            title="Move earlier"
                            className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={index === activePage.blocks.length - 1}
                            onClick={() => moveBlock(index, 1)}
                            title="Move later"
                            className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingBlock(block)}
                            title="Configure block"
                            className="p-1 text-slate-500 hover:text-blue-600"
                          >
                            <Settings className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteBlock(block.id)}
                            title="Delete block"
                            className="p-1 text-slate-500 hover:text-rose-600"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )}

                    {block.type === 'kpi' && (
                      <DynamicKPI
                        block={block}
                        workspace={workspace}
                        role={role}
                        actor={effectiveActor}
                      />
                    )}
                    {block.type === 'table' && (
                      <DynamicTable
                        block={block}
                        workspace={workspace}
                        role={role}
                        actor={effectiveActor}
                        onUpdateWorkspace={onUpdateWorkspace}
                      />
                    )}
                    {block.type === 'form' && (
                      <DynamicForm
                        block={block}
                        collectionId={block.collectionId}
                        workspace={workspace}
                        role={role}
                        actor={effectiveActor}
                        onUpdateWorkspace={onUpdateWorkspace}
                      />
                    )}
                    {block.type === 'kanban' && (
                      <DynamicKanban
                        block={block}
                        workspace={workspace}
                        role={role}
                        actor={effectiveActor}
                        onUpdateWorkspace={onUpdateWorkspace}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </main>

      {/* Block Configuration Drawer */}
      {editingBlock && activePage && (
        <BlockConfigDrawer
          block={editingBlock}
          workspace={workspace}
          onSave={(updated) => {
            updatePage({
              ...activePage,
              blocks: activePage.blocks.map((b) => (b.id === updated.id ? updated : b)),
            });
          }}
          onClose={() => setEditingBlock(null)}
        />
      )}

      {/* Add Block Modal */}
      {showAddBlockModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-semibold text-slate-900">Add Dynamic Block</h3>
              <button
                type="button"
                onClick={() => setShowAddBlockModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {workspace.collections.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm font-medium text-slate-800">No Collections Available</p>
                <p className="text-xs text-slate-500 mt-1">
                  Create a collection in Data Modeler before adding data-bound blocks.
                </p>
                {onSwitchToStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddBlockModal(false);
                      onSwitchToStudio();
                    }}
                    className="mt-4 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    Go to Data Modeler
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleAddBlock} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-2">
                    Block Type
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        { id: 'kpi', label: 'KPI Metric', icon: BarChart3 },
                        { id: 'table', label: 'Dynamic Data Table', icon: Table2 },
                        { id: 'form', label: 'Dynamic Form', icon: ClipboardList },
                        { id: 'kanban', label: 'Kanban Board', icon: Kanban },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = newBlockType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setNewBlockType(opt.id)}
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md border text-xs font-medium text-left transition-colors ${
                            active
                              ? 'bg-blue-50 border-blue-600 text-blue-700'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Bind to Collection
                  </label>
                  <select
                    value={newBlockCollectionId}
                    onChange={(e) => setNewBlockCollectionId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    {workspace.collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Block Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={newBlockTitle}
                    onChange={(e) => setNewBlockTitle(e.target.value)}
                    placeholder="Auto-generated from collection name if blank"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowAddBlockModal(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    Add Block to Page
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Add Page Modal */}
      {showAddPageModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-semibold text-slate-900">Create Runtime Page</h3>
              <button
                type="button"
                onClick={() => setShowAddPageModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddPage} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Page Name
                </label>
                <input
                  type="text"
                  required
                  value={newPageTitle}
                  onChange={(e) => setNewPageTitle(e.target.value)}
                  placeholder="e.g. Equipment Assets"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Icon</label>
                <select
                  value={newPageIcon}
                  onChange={(e) => setNewPageIcon(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="Box">Package / Asset</option>
                  <option value="LayoutDashboard">Dashboard</option>
                  <option value="FileText">Document / Orders</option>
                  <option value="Building2">Organization / Directory</option>
                  <option value="Kanban">Board</option>
                </select>
              </div>
              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddPageModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Create Page
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
