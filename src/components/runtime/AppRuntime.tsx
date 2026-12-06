import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Bookmark,
  Box,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Hourglass,
  Info,
  Kanban,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Monitor,
  Palette,
  Plus,
  Search,
  SkipForward,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  controlFlowTransaction,
  evaluateActorCanApproveTask,
  executeFlowPipeline,
  resolveApprovalTask,
} from '../../engine/coreEngine';
import {
  ActorContext,
  AppRuntimeTheme,
  CoreGridWorkspace,
  PageBlock,
  PageSchema,
  ReusableBlockDefinition,
  RoleId,
  RuntimeWidgetType,
} from '../../types/coregrid';
import { BlockConfigDrawer } from './BlockConfigDrawer';
import { RuntimeWidgetRenderer } from './RuntimeWidgetRenderer';
import { ThemeCssEditorPanel } from './ThemeCssEditorPanel';
import {
  buildScopedThemeCss,
  cloneBlockTreeWithNewIds,
  createBlockFromWidget,
  DEFAULT_APP_THEME,
  deleteBlockFromTree,
  findBlockInTree,
  insertBlockInTree,
  isContainerBlock,
  moveBlockToTarget,
  moveSiblingBlock,
  resolveBlockWidgetType,
  SCREEN_TEMPLATES,
  STARTER_REUSABLE_BLOCKS,
  updateBlockInTree,
  WIDGET_CATALOG,
  WIDGET_CATEGORY_META,
} from './widgetCatalog';
import { getWidgetIcon, WIDGET_CATEGORY_ICON_BADGE } from './widgetIcons';
import { ToastSeverity, WidgetRuntimeContext } from './widgets/sharedWidgetTypes';

interface AppRuntimeProps {
  workspace: CoreGridWorkspace;
  role: RoleId;
  actor?: ActorContext;
  canDevelop?: boolean;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
  onSwitchToStudio?: () => void;
}

interface ToastItem {
  id: string;
  severity: ToastSeverity;
  content: string;
}

interface NotificationItem {
  id: string;
  severity: ToastSeverity;
  title: string;
  description: string;
}

type PaletteTab = 'widgets' | 'blocks' | 'templates' | 'outline';
type ViewportSize = 'desktop' | 'tablet' | 'mobile';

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

export const AppRuntime: React.FC<AppRuntimeProps> = ({
  workspace,
  role,
  actor,
  canDevelop = true,
  onUpdateWorkspace,
  onSwitchToStudio,
}) => {
  const effectiveActor: ActorContext = actor ?? { roleId: role };
  const actorDisplay = effectiveActor.employeeName
    ? `${effectiveActor.employeeName} (${role})`
    : role;

  const [activePageId, setActivePageId] = useState<string>(workspace.pages[0]?.id ?? '');
  const [uiDesignMode, setUiDesignMode] = useState<boolean>(false);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [paletteTab, setPaletteTab] = useState<PaletteTab>('widgets');
  const [paletteSearch, setPaletteSearch] = useState('');
  const [templateCategory, setTemplateCategory] = useState<string>('All');
  const [templateSearch, setTemplateSearch] = useState('');
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});
  const [viewport, setViewport] = useState<ViewportSize>('desktop');
  const [showThemePanel, setShowThemePanel] = useState(false);
  const [showAddPageModal, setShowAddPageModal] = useState(false);
  const [showApprovalsPanel, setShowApprovalsPanel] = useState(false);
  const [rootDragOver, setRootDragOver] = useState(false);

  // Quick-place modal target (for clicking "+ Place Widget Here" inside a container slot)
  const [quickAddTarget, setQuickAddTarget] = useState<{
    parentId: string;
    slotKey?: string;
  } | null>(null);

  // Save-as-Reusable modal
  const [reusableDraftBlock, setReusableDraftBlock] = useState<PageBlock | null>(null);
  const [reusableName, setReusableName] = useState('');
  const [reusableDesc, setReusableDesc] = useState('');

  // Add Page modal state
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageIcon, setNewPageIcon] = useState('Box');

  // Runtime Toast & Notification queues
  const [messages, setMessages] = useState<ToastItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!workspace.pages.some((p) => p.id === activePageId)) {
      setActivePageId(workspace.pages[0]?.id ?? '');
    }
  }, [workspace.id, workspace.pages, activePageId]);

  useEffect(() => {
    if (!canDevelop && uiDesignMode) {
      setUiDesignMode(false);
      setSelectedBlockId(null);
      setShowThemePanel(false);
    }
  }, [canDevelop, uiDesignMode]);

  const activePage = workspace.pages.find((p) => p.id === activePageId) ?? workspace.pages[0];
  const appTheme: AppRuntimeTheme = workspace.appTheme ?? DEFAULT_APP_THEME;

  const allReusableBlocks = useMemo(() => {
    const custom = workspace.reusableBlocks ?? [];
    const customIds = new Set(custom.map((c) => c.id));
    return [...custom, ...STARTER_REUSABLE_BLOCKS.filter((s) => !customIds.has(s.id))];
  }, [workspace.reusableBlocks]);

  const selectedBlock = useMemo(
    () => (activePage && selectedBlockId ? findBlockInTree(activePage.blocks, selectedBlockId) : null),
    [activePage, selectedBlockId]
  );

  const scopedThemeCss = useMemo(
    () => buildScopedThemeCss(appTheme, activePage?.blocks ?? []),
    [appTheme, activePage?.blocks]
  );

  const pushMessage = (severity: ToastSeverity, content: string) => {
    const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setMessages((prev) => [...prev.slice(-3), { id, severity, content }]);
    setTimeout(() => {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }, 3200);
  };

  const pushNotification = (severity: ToastSeverity, title: string, description: string) => {
    const id = `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setNotifications((prev) => [...prev.slice(-3), { id, severity, title, description }]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 4800);
  };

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
    setSelectedBlockId(null);
    setNewPageTitle('');
    setShowAddPageModal(false);
  };

  const handleDeletePage = (pageId: string) => {
    if (workspace.pages.length <= 1) return;
    const remaining = workspace.pages.filter((p) => p.id !== pageId);
    onUpdateWorkspace({ ...workspace, pages: remaining });
    if (activePageId === pageId) {
      setActivePageId(remaining[0].id);
      setSelectedBlockId(null);
    }
  };

  const placeWidget = (
    widgetType: RuntimeWidgetType,
    targetParentId?: string,
    targetSlot?: string
  ) => {
    if (!activePage) return;
    const defaultColId =
      widgetType === 'kpi' || widgetType === 'table' || widgetType === 'form' || widgetType === 'kanban'
        ? workspace.collections[0]?.id ?? ''
        : '';
    const newBlk = createBlockFromWidget(widgetType, defaultColId);

    // Smart target: if caller didn't pass parentId, place inside selected container if one is selected
    let parentId = targetParentId;
    let slotKey = targetSlot;
    if (!parentId && selectedBlock && isContainerBlock(selectedBlock)) {
      parentId = selectedBlock.id;
      if (selectedBlock.slots) {
        const firstSlot = Object.keys(selectedBlock.slots)[0];
        slotKey = firstSlot;
      }
    }

    const nextBlocks = insertBlockInTree(activePage.blocks, newBlk, parentId, slotKey);
    updatePage({ ...activePage, blocks: nextBlocks });
    setSelectedBlockId(newBlk.id);
    pushMessage('success', `Added ${widgetType} element`);
  };

  const placeReusableBlock = (
    def: ReusableBlockDefinition,
    targetParentId?: string,
    targetSlot?: string
  ) => {
    if (!activePage) return;
    // Ensure definition exists in workspace.reusableBlocks if it came from starter snippets
    const existingCustom = workspace.reusableBlocks ?? [];
    const needsPersist = !existingCustom.some((r) => r.id === def.id);
    const nextWorkspace = needsPersist
      ? { ...workspace, reusableBlocks: [...existingCustom, def] }
      : workspace;

    const instanceBlock = createBlockFromWidget('reusable_instance', def.rootBlock.collectionId ?? '', {
      title: def.name,
      reusableBlockId: def.id,
      span24: def.rootBlock.span24 ?? 12,
      colSpan: def.rootBlock.colSpan ?? 2,
    });

    const nextBlocks = insertBlockInTree(
      activePage.blocks,
      instanceBlock,
      targetParentId,
      targetSlot
    );
    onUpdateWorkspace({
      ...nextWorkspace,
      pages: nextWorkspace.pages.map((p) =>
        p.id === activePage.id ? { ...p, blocks: nextBlocks } : p
      ),
    });
    setSelectedBlockId(instanceBlock.id);
    pushMessage('success', `Inserted reusable block "${def.name}"`);
  };

  const applyTemplateToCurrentPage = (templateId: string, createNewPage = false) => {
    const tpl = SCREEN_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const built = tpl.buildBlocks(workspace);
    if (createNewPage || !activePage) {
      const pg: PageSchema = {
        id: `page_${Date.now()}`,
        title: tpl.name,
        icon: 'LayoutDashboard',
        blocks: built,
      };
      onUpdateWorkspace({ ...workspace, pages: [...workspace.pages, pg] });
      setActivePageId(pg.id);
      setSelectedBlockId(null);
      pushNotification('success', 'Page Created from Template', `${tpl.name} is ready to edit.`);
    } else {
      updatePage({ ...activePage, blocks: built });
      setSelectedBlockId(null);
      pushNotification('success', 'Template Applied', `${tpl.name} applied to "${activePage.title}".`);
    }
  };

  const handleConfirmSaveReusable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reusableDraftBlock || !reusableName.trim()) return;
    const now = new Date().toISOString();
    const newDef: ReusableBlockDefinition = {
      id: `rb_${Date.now().toString(36)}`,
      name: reusableName.trim(),
      description: reusableDesc.trim() || 'User-composed reusable block',
      category: 'Custom',
      rootBlock: cloneBlockTreeWithNewIds(reusableDraftBlock),
      createdAt: now,
      updatedAt: now,
    };
    onUpdateWorkspace({
      ...workspace,
      reusableBlocks: [...(workspace.reusableBlocks ?? []), newDef],
    });
    setReusableDraftBlock(null);
    setReusableName('');
    setReusableDesc('');
    setPaletteTab('blocks');
    pushNotification('success', 'Reusable Block Saved', `"${newDef.name}" is now in Blocks palette.`);
  };

  const handleDropPayload = (
    targetParentId: string | undefined,
    targetSlot: string | undefined,
    payload:
      | { kind: 'new_widget'; widgetType: RuntimeWidgetType }
      | { kind: 'move_block'; blockId: string }
      | { kind: 'reusable'; reusableId: string }
  ) => {
    if (!activePage) return;
    if (payload.kind === 'new_widget') {
      placeWidget(payload.widgetType, targetParentId, targetSlot);
    } else if (payload.kind === 'reusable') {
      const def = allReusableBlocks.find((r) => r.id === payload.reusableId);
      if (def) placeReusableBlock(def, targetParentId, targetSlot);
    } else if (payload.kind === 'move_block') {
      const nextBlocks = moveBlockToTarget(
        activePage.blocks,
        payload.blockId,
        targetParentId,
        targetSlot
      );
      updatePage({ ...activePage, blocks: nextBlocks });
      setSelectedBlockId(payload.blockId);
    }
  };

  const handleRenderSlotBlocks = (
    blocks: PageBlock[],
    parentId: string,
    _slotKey?: string,
    layoutHint: 'grid24' | 'flex' | 'masonry' | 'vertical' | 'horizontal' = 'vertical'
  ): React.ReactNode => {
    const parentBlock = activePage ? findBlockInTree(activePage.blocks, parentId) : null;
    const pp = parentBlock?.props ?? {};

    const wrapClass =
      layoutHint === 'grid24'
        ? 'cg-grid-24 gap-3 items-stretch'
        : layoutHint === 'masonry'
        ? `gap-4 ${
            Number(pp.columns ?? 3) === 2
              ? 'columns-1 md:columns-2'
              : Number(pp.columns ?? 3) === 4
              ? 'columns-1 sm:columns-2 lg:columns-4'
              : 'columns-1 md:columns-2 lg:columns-3'
          }`
        : layoutHint === 'flex'
        ? `flex ${pp.wrap !== false ? 'flex-wrap' : ''} ${
            pp.justify === 'center'
              ? 'justify-center'
              : pp.justify === 'end'
              ? 'justify-end'
              : pp.justify === 'start'
              ? 'justify-start'
              : 'justify-between'
          } items-center gap-3`
        : layoutHint === 'horizontal'
        ? 'flex flex-wrap items-center gap-2.5'
        : 'cg-grid-24 gap-3';

    return (
      <div className={wrapClass}>
        {blocks.map((child, idx) => (
          <RuntimeWidgetRenderer
            key={child.id}
            block={child}
            index={idx}
            siblingCount={blocks.length}
            ctx={widgetCtx}
            insideMasonry={layoutHint === 'masonry'}
            insideFlexOrSpace={layoutHint === 'flex' || layoutHint === 'horizontal'}
            onMoveSibling={(id, delta) => {
              if (!activePage) return;
              updatePage({
                ...activePage,
                blocks: moveSiblingBlock(activePage.blocks, id, delta),
              });
            }}
            onConfigure={(blk) => setSelectedBlockId(blk.id)}
            onDuplicate={(blk) => {
              if (!activePage) return;
              const copy = cloneBlockTreeWithNewIds(blk);
              updatePage({
                ...activePage,
                blocks: insertBlockInTree(activePage.blocks, copy, parentId, _slotKey, idx + 1),
              });
              setSelectedBlockId(copy.id);
            }}
            onSaveAsReusable={(blk) => {
              setReusableDraftBlock(blk);
              setReusableName(`${blk.title || resolveBlockWidgetType(blk)} Block`);
            }}
            onDelete={(id) => {
              if (!activePage) return;
              updatePage({
                ...activePage,
                blocks: deleteBlockFromTree(activePage.blocks, id),
              });
              if (selectedBlockId === id) setSelectedBlockId(null);
            }}
          />
        ))}
      </div>
    );
  };

  const widgetCtx: WidgetRuntimeContext = {
    workspace,
    role,
    actor: effectiveActor,
    uiDesignMode,
    selectedBlockId,
    onUpdateWorkspace,
    onUpdateBlock: (updated) => {
      if (!activePage) return;
      updatePage({
        ...activePage,
        blocks: updateBlockInTree(activePage.blocks, updated),
      });
    },
    onSelectBlock: (id) => setSelectedBlockId(id),
    onDropIntoSlot: (targetParentId, targetSlot, payload) =>
      handleDropPayload(targetParentId, targetSlot, payload),
    renderSlotBlocks: handleRenderSlotBlocks,
    actions: {
      onShowMessage: pushMessage,
      onShowNotification: pushNotification,
      onNavigatePage: (pid) => {
        if (workspace.pages.some((p) => p.id === pid)) {
          setActivePageId(pid);
        } else {
          pushMessage('warning', 'Target page not found');
        }
      },
      onTriggerFlow: (flowId, label) => {
        const flow = workspace.flows.find((f) => f.id === flowId);
        if (!flow) {
          pushMessage('warning', 'Selected flow not found');
          return;
        }
        const syntheticRecord = {
          id: `manual_${Date.now()}`,
          triggeredBy: label ?? 'Runtime Button',
        };
        const res = executeFlowPipeline(
          workspace,
          flow,
          syntheticRecord,
          'manual',
          role,
          { triggeredBy: label ?? 'Runtime Button' }
        );
        onUpdateWorkspace({
          ...workspace,
          executionLogs: [res.runLog, ...workspace.executionLogs].slice(0, 100),
          pendingApprovals: [
            ...(workspace.pendingApprovals ?? []),
            ...res.pendingApprovals,
          ],
          waitingTasks: [...(workspace.waitingTasks ?? []), ...res.waitingTasks],
          debugLogs: [...res.debugEntries, ...(workspace.debugLogs ?? [])].slice(0, 200),
        });
        pushNotification(
          res.runLog.status === 'FAILED' ? 'error' : 'success',
          `Flow: ${flow.name}`,
          `Executed (${res.runLog.status})`
        );
      },
      onOpenQuickAdd: (parentId, slotKey) => setQuickAddTarget({ parentId, slotKey }),
    },
  };

  const filteredCatalog = useMemo(() => {
    const q = paletteSearch.trim().toLowerCase();
    if (!q) return WIDGET_CATALOG;
    return WIDGET_CATALOG.filter(
      (w) =>
        w.label.toLowerCase().includes(q) ||
        w.type.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q)
    );
  }, [paletteSearch]);

  const themeWrapperStyle: React.CSSProperties & Record<string, string | undefined> = {
    backgroundColor: appTheme.canvasBg,
    color: appTheme.textColor,
    fontFamily:
      appTheme.fontFamily === 'mono'
        ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
        : appTheme.fontFamily === 'serif'
        ? 'Georgia, Cambria, serif'
        : undefined,
    '--cg-primary': appTheme.primaryColor,
    '--cg-accent': appTheme.accentColor,
    '--cg-surface': appTheme.surfaceBg,
    '--cg-border': appTheme.borderColor,
    '--cg-radius': `${appTheme.borderRadiusPx}px`,
  };

  const renderOutlineNode = (blk: PageBlock, depth = 0): React.ReactNode => {
    const wt = resolveBlockWidgetType(blk);
    const WidgetIcon = getWidgetIcon(wt);
    const isSel = selectedBlockId === blk.id;
    const slotChildren = blk.slots ? Object.entries(blk.slots) : [];
    return (
      <div key={blk.id}>
        <button
          type="button"
          onClick={() => setSelectedBlockId(blk.id)}
          style={{ paddingLeft: `${8 + depth * 12}px` }}
          className={`w-full flex items-center justify-between gap-2 py-1.5 pr-2 rounded text-left text-xs transition-colors ${
            isSel
              ? 'bg-blue-50 text-blue-700 font-semibold'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <span className="flex items-center gap-1.5 min-w-0">
            <WidgetIcon className={`w-3.5 h-3.5 shrink-0 ${isSel ? 'text-blue-600' : 'text-slate-400'}`} />
            <span className="truncate">{blk.title || wt}</span>
          </span>
          <span className="text-[10px] font-mono text-slate-400 shrink-0">{wt}</span>
        </button>
        {blk.children?.map((c) => renderOutlineNode(c, depth + 1))}
        {slotChildren.map(([slotName, list]) =>
          list.map((c) => (
            <div key={c.id}>
              <div
                style={{ paddingLeft: `${16 + depth * 12}px` }}
                className="text-[9px] font-mono uppercase text-slate-400 pt-1"
              >
                slot:{slotName}
              </div>
              {renderOutlineNode(c, depth + 1)}
            </div>
          ))
        )}
      </div>
    );
  };

  return (
    <div className="relative flex flex-1 min-h-0 bg-slate-50">
      {/* Scoped Theme & Element CSS */}
      {scopedThemeCss.trim() && <style>{scopedThemeCss}</style>}

      {/* Global Message Toast Host */}
      {messages.length > 0 && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 space-y-1.5 pointer-events-none">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-lg border shadow-lg text-xs font-medium bg-white ${
                m.severity === 'error'
                  ? 'border-rose-300 text-rose-800'
                  : m.severity === 'warning'
                  ? 'border-amber-300 text-amber-800'
                  : m.severity === 'info'
                  ? 'border-blue-300 text-blue-800'
                  : 'border-emerald-300 text-emerald-800'
              }`}
            >
              {m.severity === 'success' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : m.severity === 'error' ? (
                <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              ) : (
                <Info className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              )}
              <span>{m.content}</span>
            </div>
          ))}
        </div>
      )}

      {/* Global Corner Notification Host */}
      {notifications.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 w-80 space-y-2 pointer-events-none">
          {notifications.map((n) => (
            <div
              key={n.id}
              className="pointer-events-auto bg-white border border-slate-200 rounded-xl shadow-xl p-3.5 flex items-start justify-between gap-2"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertCircle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    n.severity === 'error'
                      ? 'text-rose-600'
                      : n.severity === 'warning'
                      ? 'text-amber-500'
                      : 'text-blue-600'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900">{n.title}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{n.description}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNotifications((prev) => prev.filter((x) => x.id !== n.id))}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Left Sidebar: Pages Navigation OR OutSystems Widget/Block/Template Studio */}
      {!uiDesignMode ? (
        <aside className="w-60 shrink-0 bg-white border-r border-slate-200 flex flex-col">
          <div className="px-4 py-3.5 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-500">Pages</span>
          </div>

          <nav className="flex-1 overflow-y-auto p-2.5 space-y-1">
            {workspace.pages.map((page) => {
              const Icon = getPageIcon(page.icon);
              const isActive = activePage?.id === page.id;
              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => {
                    setActivePageId(page.id);
                    setSelectedBlockId(null);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-md transition-colors text-left truncate ${
                    isActive
                      ? 'bg-slate-100 text-slate-900 font-medium'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                  <span className="truncate">{page.title}</span>
                </button>
              );
            })}
          </nav>
        </aside>
      ) : (
        <aside className="w-72 shrink-0 bg-white border-r border-slate-200 flex flex-col min-h-0">
          {/* Page Switcher Compact Bar in Design Mode */}
          <div className="p-2.5 border-b border-slate-200 bg-slate-50 space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Screen
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowAddPageModal(true)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-blue-600 bg-white border border-slate-200 rounded hover:bg-blue-50"
                >
                  <Plus className="w-3 h-3" />
                  Page
                </button>
                {workspace.pages.length > 1 && activePage && (
                  <button
                    type="button"
                    onClick={() => handleDeletePage(activePage.id)}
                    title="Delete current page"
                    className="p-1 text-slate-400 hover:text-rose-600 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            <select
              value={activePage?.id ?? ''}
              onChange={(e) => {
                setActivePageId(e.target.value);
                setSelectedBlockId(null);
              }}
              className="w-full px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white"
            >
              {workspace.pages.map((pg) => (
                <option key={pg.id} value={pg.id}>
                  {pg.title} ({pg.blocks.length} blocks)
                </option>
              ))}
            </select>
          </div>

          {/* Palette Sub-Tabs */}
          <div className="grid grid-cols-4 border-b border-slate-200 bg-white shrink-0">
            {(
              [
                { id: 'widgets', label: 'Widgets', icon: Sparkles },
                { id: 'blocks', label: 'Blocks', icon: Bookmark },
                { id: 'templates', label: 'Screens', icon: LayoutTemplate },
                { id: 'outline', label: 'Tree', icon: Layers },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = paletteTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPaletteTab(tab.id)}
                  className={`py-2 flex flex-col items-center gap-0.5 text-[10px] font-medium border-b-2 transition-colors ${
                    active
                      ? 'border-blue-600 text-blue-700 bg-blue-50/30'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Palette Content */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
            {paletteTab === 'widgets' && (
              <>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={paletteSearch}
                    onChange={(e) => setPaletteSearch(e.target.value)}
                    placeholder={`Search ${WIDGET_CATALOG.length} widgets...`}
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </div>

                {selectedBlock && isContainerBlock(selectedBlock) && (
                  <div className="px-2.5 py-1.5 rounded bg-blue-50 border border-blue-200 text-[11px] text-blue-800 flex items-center justify-between gap-1">
                    <span className="truncate">
                      Inserting into: <strong>{selectedBlock.title}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedBlockId(null)}
                      className="text-blue-600 hover:underline shrink-0"
                    >
                      Root
                    </button>
                  </div>
                )}

                {WIDGET_CATEGORY_META.map((cat) => {
                  const items = filteredCatalog.filter((w) => w.category === cat.id);
                  if (items.length === 0) return null;
                  const isCollapsed = Boolean(collapsedCats[cat.id]) && !paletteSearch.trim();
                  return (
                    <div key={cat.id} className="border border-slate-200 rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedCats((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))
                        }
                        className="w-full px-2.5 py-2 bg-slate-50 flex items-center justify-between text-left hover:bg-slate-100"
                      >
                        <span className="text-[11px] font-semibold text-slate-800">
                          {cat.label} ({items.length})
                        </span>
                        {isCollapsed ? (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                      {!isCollapsed && (
                        <div className="p-1.5 grid grid-cols-2 gap-1.5 bg-white">
                          {items.map((item) => {
                            const WidgetIcon = getWidgetIcon(item.type);
                            const badgeTone = WIDGET_CATEGORY_ICON_BADGE[item.category];
                            return (
                              <button
                                key={item.type}
                                type="button"
                                draggable
                                onDragStart={(e) => {
                                  e.dataTransfer.setData(
                                    'application/coregrid-widget',
                                    JSON.stringify({ kind: 'new_widget', widgetType: item.type })
                                  );
                                }}
                                onClick={() => placeWidget(item.type)}
                                title={`${item.description} (Drag or Click to place)`}
                                className="group p-2 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 text-left transition-all cursor-grab active:cursor-grabbing flex items-center gap-2"
                              >
                                <span
                                  className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${badgeTone}`}
                                >
                                  <WidgetIcon className="w-3.5 h-3.5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="text-[11px] font-semibold text-slate-800 truncate leading-tight">
                                    {item.label}
                                  </div>
                                  <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5 leading-tight">
                                    {item.isContainer ? 'Container' : `${item.defaultSpan24}/24`}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            )}

            {paletteTab === 'blocks' && (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-500">
                  Drag or click a Reusable Block to instantiate it across pages, or click the
                  bookmark icon on any placed block to save your own.
                </p>
                {allReusableBlocks.map((rb) => (
                  <div
                    key={rb.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        'application/coregrid-widget',
                        JSON.stringify({ kind: 'reusable', reusableId: rb.id })
                      );
                    }}
                    className="p-2.5 border border-slate-200 rounded-lg bg-white hover:border-indigo-400 space-y-1.5 cursor-grab"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {rb.name}
                      </span>
                      <span className="text-[10px] font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded shrink-0">
                        {rb.category ?? 'Block'}
                      </span>
                    </div>
                    {rb.description && (
                      <p className="text-[11px] text-slate-500">{rb.description}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => placeReusableBlock(rb)}
                      className="w-full py-1 text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded hover:bg-indigo-100"
                    >
                      + Place Reusable Block
                    </button>
                  </div>
                ))}
              </div>
            )}

            {paletteTab === 'templates' && (
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    placeholder={`Search ${SCREEN_TEMPLATES.length} screen templates...`}
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {['All', 'IoT', 'Dashboard', 'Operations', 'Analytics', 'Workspace', 'Forms'].map(
                    (cat) => {
                      const active = templateCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setTemplateCategory(cat)}
                          className={`px-2 py-0.5 text-[10px] font-medium rounded border transition-colors ${
                            active
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    }
                  )}
                </div>
                {SCREEN_TEMPLATES.filter((tpl) => {
                  const catOk = templateCategory === 'All' || tpl.category === templateCategory;
                  const q = templateSearch.trim().toLowerCase();
                  const qOk =
                    !q ||
                    tpl.name.toLowerCase().includes(q) ||
                    tpl.description.toLowerCase().includes(q) ||
                    tpl.category.toLowerCase().includes(q);
                  return catOk && qOk;
                }).map((tpl) => (
                  <div
                    key={tpl.id}
                    className="p-3 border border-slate-200 rounded-lg bg-white space-y-2"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold text-slate-900">{tpl.name}</span>
                      <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                        {tpl.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">{tpl.description}</p>
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => applyTemplateToCurrentPage(tpl.id, false)}
                        className="py-1.5 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                      >
                        Apply Here
                      </button>
                      <button
                        type="button"
                        onClick={() => applyTemplateToCurrentPage(tpl.id, true)}
                        className="py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
                      >
                        + New Page
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {paletteTab === 'outline' && (
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-slate-500 uppercase px-1 pb-1">
                  Page Element Tree
                </div>
                {activePage && activePage.blocks.length > 0 ? (
                  activePage.blocks.map((b) => renderOutlineNode(b, 0))
                ) : (
                  <p className="text-xs text-slate-400 px-1 py-4 text-center">
                    No elements on this page yet.
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Main Dynamic Canvas */}
      <main
        data-coregrid-runtime="true"
        style={themeWrapperStyle}
        className="flex-1 overflow-y-auto p-5 min-w-0"
      >
        {activePage ? (
          <div
            className={`mx-auto transition-all ${
              viewport === 'mobile'
                ? 'cg-viewport-mobile max-w-[390px] border-x border-slate-200 px-3'
                : viewport === 'tablet'
                ? 'max-w-[768px] border-x border-slate-200 px-4'
                : 'max-w-7xl'
            }`}
          >
            {/* Page Header & Designer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3 min-w-0">
                <h1 className="text-2xl font-semibold tracking-tight font-display truncate">
                  {activePage.title}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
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

                {canDevelop && uiDesignMode && (
                  <>
                    <div className="inline-flex items-center rounded-md border border-slate-200 bg-white p-0.5">
                      {(
                        [
                          { id: 'desktop', icon: Monitor, title: 'Desktop' },
                          { id: 'tablet', icon: Tablet, title: 'Tablet (768px)' },
                          { id: 'mobile', icon: Smartphone, title: 'Mobile (390px)' },
                        ] as const
                      ).map((vp) => {
                        const Icon = vp.icon;
                        return (
                          <button
                            key={vp.id}
                            type="button"
                            onClick={() => setViewport(vp.id)}
                            title={vp.title}
                            className={`p-1.5 rounded transition-colors ${
                              viewport === vp.id
                                ? 'bg-blue-50 text-blue-600'
                                : 'text-slate-500 hover:text-slate-900'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowThemePanel(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <Palette className="w-3.5 h-3.5 text-blue-600" />
                      Theme &amp; CSS
                    </button>
                  </>
                )}

                {canDevelop && (
                  <button
                    type="button"
                    onClick={() => {
                      setUiDesignMode((p) => !p);
                      setSelectedBlockId(null);
                    }}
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
                )}
              </div>
            </div>

            {/* Workflow Queue Banner (Human Approvals + Wait Until Gates) */}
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
                                  <p className="text-xs text-slate-700 pt-1">{task.instructions}</p>
                                </div>
                                <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-200/60">
                                  <span className="text-[10px] font-mono text-slate-500">
                                    Or update {task.watchField} → {task.approveStatusValue} /{' '}
                                    {task.rejectStatusValue}
                                  </span>
                                  {canAct ? (
                                    <div className="flex items-center gap-1.5 shrink-0">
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

            {/* Dynamic Composed Canvas (24-column responsive OutSystems Grid) */}
            <div
              onDragOver={(e) => {
                if (!uiDesignMode) return;
                e.preventDefault();
                setRootDragOver(true);
              }}
              onDragLeave={() => setRootDragOver(false)}
              onDrop={(e) => {
                if (!uiDesignMode) return;
                e.preventDefault();
                setRootDragOver(false);
                const raw = e.dataTransfer.getData('application/coregrid-widget');
                if (!raw) return;
                try {
                  handleDropPayload(undefined, undefined, JSON.parse(raw));
                } catch {
                  // ignore invalid drag payload
                }
              }}
              className={`rounded-xl transition-colors ${
                uiDesignMode && rootDragOver ? 'ring-2 ring-blue-500 bg-blue-50/30 p-2' : ''
              }`}
            >
              {activePage.blocks.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-xl p-12 text-center">
                  <p className="text-sm font-semibold text-slate-800">
                    {canDevelop ? `Start composing "${activePage.title}"` : activePage.title}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    {canDevelop
                      ? 'Enable UI Design Mode to drag or click widgets from 6 categories (General, Layout, Navigation, Data Entry, Data Display/Charts/Gauge, Feedback), insert Reusable Blocks, or apply an OutSystems Screen Template.'
                      : 'No components have been published to this page yet. Contact an IT Users developer to compose screens.'}
                  </p>
                  {canDevelop && (
                    <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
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
                          setPaletteTab('templates');
                        }}
                        className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                      >
                        {uiDesignMode ? 'Browse Screen Templates' : 'Open Visual Composer'}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className={`cg-grid-24 items-stretch ${
                    appTheme.density === 'compact'
                      ? 'gap-2.5'
                      : appTheme.density === 'spacious'
                      ? 'gap-6'
                      : 'gap-4'
                  }`}
                >
                  {activePage.blocks.map((block, index) => (
                    <RuntimeWidgetRenderer
                      key={block.id}
                      block={block}
                      index={index}
                      siblingCount={activePage.blocks.length}
                      ctx={widgetCtx}
                      onMoveSibling={(id, delta) => {
                        updatePage({
                          ...activePage,
                          blocks: moveSiblingBlock(activePage.blocks, id, delta),
                        });
                      }}
                      onConfigure={(blk) => setSelectedBlockId(blk.id)}
                      onDuplicate={(blk) => {
                        const copy = cloneBlockTreeWithNewIds(blk);
                        updatePage({
                          ...activePage,
                          blocks: insertBlockInTree(activePage.blocks, copy, undefined, undefined, index + 1),
                        });
                        setSelectedBlockId(copy.id);
                      }}
                      onSaveAsReusable={(blk) => {
                        setReusableDraftBlock(blk);
                        setReusableName(`${blk.title || resolveBlockWidgetType(blk)} Block`);
                      }}
                      onDelete={(id) => {
                        updatePage({
                          ...activePage,
                          blocks: deleteBlockFromTree(activePage.blocks, id),
                        });
                        if (selectedBlockId === id) setSelectedBlockId(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {uiDesignMode && activePage.blocks.length > 0 && (
                <div className="mt-4 py-3 border border-dashed border-slate-300 rounded-lg text-center text-[11px] text-slate-400">
                  Drag any widget or reusable block here to append to page root
                </div>
              )}
            </div>
          </div>
        ) : null}
      </main>

      {/* Right Element-Level Inspector (OutSystems Properties & Style/CSS Pane) */}
      {uiDesignMode && selectedBlock && activePage && (
        <aside className="w-80 shrink-0 border-l border-slate-200 bg-white overflow-hidden flex flex-col">
          <BlockConfigDrawer
            embedded
            block={selectedBlock}
            workspace={workspace}
            onSave={(updated) => {
              updatePage({
                ...activePage,
                blocks: updateBlockInTree(activePage.blocks, updated),
              });
            }}
            onSaveAsReusable={(blk) => {
              setReusableDraftBlock(blk);
              setReusableName(`${blk.title || resolveBlockWidgetType(blk)} Block`);
            }}
            onClose={() => setSelectedBlockId(null)}
          />
        </aside>
      )}

      {/* Theme & Scoped CSS Studio Drawer */}
      {showThemePanel && (
        <ThemeCssEditorPanel
          theme={appTheme}
          onChangeTheme={(nextTheme) =>
            onUpdateWorkspace({
              ...workspace,
              appTheme: nextTheme,
            })
          }
          onClose={() => setShowThemePanel(false)}
        />
      )}

      {/* Quick-Place Widget Modal (for empty container slots) */}
      {quickAddTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-semibold text-slate-900">
                Place Widget into Container Slot
              </h3>
              <button
                type="button"
                onClick={() => setQuickAddTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2">
              {WIDGET_CATALOG.map((item) => {
                const WidgetIcon = getWidgetIcon(item.type);
                const badgeTone = WIDGET_CATEGORY_ICON_BADGE[item.category];
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => {
                      placeWidget(item.type, quickAddTarget.parentId, quickAddTarget.slotKey);
                      setQuickAddTarget(null);
                    }}
                    className="group p-2.5 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 text-left flex items-center gap-2.5 transition-colors"
                  >
                    <span
                      className={`w-8 h-8 rounded-md border flex items-center justify-center shrink-0 ${badgeTone}`}
                    >
                      <WidgetIcon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-800 truncate">{item.label}</div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        {item.isContainer ? 'Container' : `${item.defaultSpan24}/24`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Save as Reusable Block Modal */}
      {reusableDraftBlock && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-semibold text-slate-900">Save as Reusable Block</h3>
              <button
                type="button"
                onClick={() => setReusableDraftBlock(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmSaveReusable} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Block Name</label>
                <input
                  type="text"
                  required
                  value={reusableName}
                  onChange={(e) => setReusableName(e.target.value)}
                  placeholder="e.g. Executive Summary Header"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  rows={2}
                  value={reusableDesc}
                  onChange={(e) => setReusableDesc(e.target.value)}
                  placeholder="Describe where this reusable block is used..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReusableDraftBlock(null)}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                >
                  Save Reusable Block
                </button>
              </div>
            </form>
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
