import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Box,
  Building2,
  ClipboardCheck,
  Cpu,
  Database,
  FolderKanban,
  GraduationCap,
  HeartPulse,
  Hotel,
  Layers,
  LayoutGrid,
  Palette,
  Plus,
  Search,
  Settings2,
  Shield,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Trash2,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import {
  WORKSPACE_TEMPLATES,
  WorkspaceTemplateId,
} from '../../data/workspaceTemplates';
import { resolveEmployeeWorkspaceRole } from '../../engine/coreEngine';
import {
  CoreGridWorkspace,
  GlobalOrgDirectory,
  PlatformUser,
} from '../../types/coregrid';

interface AppLauncherPageProps {
  workspaces: CoreGridWorkspace[];
  activeWorkspaceId: string;
  activePlatformUser: PlatformUser;
  isItUser: boolean;
  globalOrgDirectory: GlobalOrgDirectory;
  onLaunchApp: (workspaceId: string, targetMode?: 'runtime' | 'studio') => void;
  onCreateFromTemplate?: (templateId: WorkspaceTemplateId) => void;
  onRequestDeleteWorkspace?: (workspace: CoreGridWorkspace) => void;
}

const APP_ACCENTS = [
  '#2563eb',
  '#0f766e',
  '#4f46e5',
  '#0284c7',
  '#7c3aed',
  '#d97706',
];

function pickAppAccent(ws: CoreGridWorkspace, index: number): string {
  return ws.appTheme?.primaryColor || APP_ACCENTS[index % APP_ACCENTS.length];
}

function getAppTileIcon(ws: CoreGridWorkspace) {
  const lower = ws.name.toLowerCase();
  if (lower.includes('style guide') || lower.includes('design system')) {
    return Palette;
  }
  if (lower.includes('hotel') || lower.includes('hospitality') || lower.includes('meridian')) {
    return Hotel;
  }
  if (lower.includes('university') || lower.includes('lms') || lower.includes('academic')) {
    return GraduationCap;
  }
  if (lower.includes('insurance') || lower.includes('claims') || lower.includes('underwriting')) {
    return ShieldAlert;
  }
  if (lower.includes('clinic') || lower.includes('patient') || lower.includes('health')) {
    return HeartPulse;
  }
  if (lower.includes('commerce') || lower.includes('oms') || lower.includes('store')) {
    return ShoppingBag;
  }
  if (lower.includes('pmo') || lower.includes('sprint') || lower.includes('project')) {
    return FolderKanban;
  }
  if (lower.includes('iot') || lower.includes('fleet') || lower.includes('telemetry')) {
    return Cpu;
  }
  if (lower.includes('recruit') || lower.includes('hiring') || lower.includes('candidate')) {
    return Users;
  }
  if (lower.includes('asset') || lower.includes('opname') || lower.includes('audit')) {
    return ClipboardCheck;
  }
  if (lower.includes('procure') || lower.includes('vendor') || lower.includes('order')) {
    return Building2;
  }
  if (lower.includes('flow')) {
    return Workflow;
  }
  if (lower.includes('data') || lower.includes('inventory') || lower.includes('erp')) {
    return Database;
  }
  if (ws.collections.length === 0) {
    return Box;
  }
  return Layers;
}

function getTemplateIcon(id: WorkspaceTemplateId) {
  switch (id) {
    case 'iot_fleet':
      return Cpu;
    case 'recruitment':
      return Users;
    case 'asset_opname':
      return ClipboardCheck;
    case 'clinic_care':
      return HeartPulse;
    case 'ecommerce_oms':
      return ShoppingBag;
    case 'project_pmo':
      return FolderKanban;
    case 'hotel_ops':
      return Hotel;
    case 'edu_lms':
      return GraduationCap;
    case 'insurance_claims':
      return ShieldAlert;
    case 'style_guide':
      return Palette;
    case 'procurement':
      return Building2;
    default:
      return Box;
  }
}

export const AppLauncherPage: React.FC<AppLauncherPageProps> = ({
  workspaces,
  activeWorkspaceId,
  activePlatformUser,
  isItUser,
  globalOrgDirectory,
  onLaunchApp,
  onCreateFromTemplate,
  onRequestDeleteWorkspace,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [templateModalOpen, setTemplateModalOpen] = useState(false);

  const employeeProfile = useMemo(() => {
    if (isItUser) return undefined;
    return globalOrgDirectory.employees.find(
      (e) =>
        e.userId === activePlatformUser.id ||
        (Boolean(e.email) &&
          e.email.toLowerCase() === activePlatformUser.email.toLowerCase())
    );
  }, [isItUser, globalOrgDirectory.employees, activePlatformUser]);

  const filteredWorkspaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return workspaces;
    return workspaces.filter((ws) => ws.name.toLowerCase().includes(q));
  }, [workspaces, searchQuery]);

  const missingStarterTemplates = useMemo(() => {
    if (!isItUser) return [];
    const existingIds = new Set(workspaces.map((w) => w.id));
    const q = searchQuery.trim().toLowerCase();
    return WORKSPACE_TEMPLATES.filter((tpl) => {
      if (!tpl.canonicalWorkspaceId || existingIds.has(tpl.canonicalWorkspaceId)) {
        return false;
      }
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q)
      );
    });
  }, [isItUser, workspaces, searchQuery]);

  const handleSelectTemplate = (templateId: WorkspaceTemplateId) => {
    setTemplateModalOpen(false);
    onCreateFromTemplate?.(templateId);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        {/* Header & Search Toolbar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700">
              <LayoutGrid className="w-4 h-4" />
              <span>App Launcher</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-display">
              Workspace Applications
            </h1>
            <p className="text-xs text-slate-500">
              {isItUser
                ? 'Select an application to open in App Runtime or manage in Platform Studio.'
                : 'Select an application workspace to open.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search apps by name..."
                aria-label="Search apps by name"
                className="w-full pl-9 pr-8 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear app search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {isItUser && onCreateFromTemplate && (
              <button
                type="button"
                onClick={() => setTemplateModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                New App
              </button>
            )}
          </div>
        </div>

        {/* Summary Line */}
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{filteredWorkspaces.length}</strong> of{' '}
            <strong className="text-slate-800">{workspaces.length}</strong> app(s)
          </span>
        </div>

        {/* Apps Grid */}
        {filteredWorkspaces.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-xl p-12 text-center space-y-3">
            <Search className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-sm font-semibold text-slate-800">
              No apps found for &ldquo;{searchQuery}&rdquo;
            </div>
            <p className="text-xs text-slate-500">
              Try a different application name or clear the search filter.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredWorkspaces.map((ws, index) => {
              const accent = pickAppAccent(ws, index);
              const AppIcon = getAppTileIcon(ws);
              const isLastActive = ws.id === activeWorkspaceId;
              const resolvedRole = !isItUser
                ? resolveEmployeeWorkspaceRole(
                    ws,
                    activePlatformUser,
                    employeeProfile,
                    globalOrgDirectory.orgGroups
                  )
                : null;

              return (
                <div
                  key={ws.id}
                  onClick={() => onLaunchApp(ws.id, 'runtime')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onLaunchApp(ws.id, 'runtime');
                    }
                  }}
                  className="group bg-white border border-slate-200 rounded-xl hover:border-blue-500 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between overflow-hidden text-left focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                >
                  <div>
                    <div className="h-1.5 w-full" style={{ backgroundColor: accent }} />
                    <div className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs transition-transform group-hover:scale-105"
                          style={{ backgroundColor: accent }}
                        >
                          <AppIcon className="w-5 h-5" />
                        </div>
                        {isLastActive && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                            Recent
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        <h2 className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1">
                          {ws.name}
                        </h2>
                        <p className="text-xs text-slate-500 line-clamp-2 min-h-[2rem] leading-relaxed">
                          {ws.description || 'Custom workspace application.'}
                        </p>
                      </div>

                      {isItUser && (
                        <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                          <span>{ws.pages.length} Pages</span>
                          <span>·</span>
                          <span>{ws.collections.length} Collections</span>
                          <span>·</span>
                          <span>{ws.flows.length} Flows</span>
                        </div>
                      )}

                      {!isItUser && resolvedRole && (
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                          <Shield className="w-3 h-3" />
                          <span>Role: {resolvedRole.roleId}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 group-hover:text-blue-700">
                      <span>Open App</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>

                    {isItUser && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onLaunchApp(ws.id, 'studio');
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-blue-700 bg-white border border-slate-200 hover:border-blue-300 rounded transition-colors"
                        >
                          <Settings2 className="w-3 h-3" />
                          <span>Studio</span>
                        </button>

                        {onRequestDeleteWorkspace && workspaces.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRequestDeleteWorkspace(ws);
                            }}
                            title={`Delete ${ws.name}`}
                            aria-label={`Delete ${ws.name}`}
                            className="inline-flex items-center justify-center p-1 text-slate-400 hover:text-rose-600 bg-white border border-slate-200 hover:border-rose-300 hover:bg-rose-50/50 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Starter App Templates Shelf (IT Users, for uninstantiated starter templates) */}
        {isItUser && onCreateFromTemplate && missingStarterTemplates.length > 0 && (
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Starter App Templates
                </h2>
                <span className="text-[11px] text-slate-500">
                  Pre-configured applications ready to add to your platform
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {missingStarterTemplates.map((tpl) => {
                const TplIcon = getTemplateIcon(tpl.id);
                return (
                  <div
                    key={tpl.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-blue-400 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: tpl.accentColor }}
                        >
                          <TplIcon className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                          {tpl.category}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">{tpl.name}</h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">
                          {tpl.description}
                        </p>
                      </div>

                      <div className="text-[11px] text-slate-500">
                        {tpl.collectionsSummary}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        {tpl.pagesCount} Pages · {tpl.collectionsCount} Collections · {tpl.flowsCount} Flows
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectTemplate(tpl.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Use Template</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Create Application from Template Modal */}
      {isItUser && templateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 font-display">
                  Create Application from Template
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose an industry starter blueprint with pre-built data models, decision rules, flows, and UI screens.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTemplateModalOpen(false)}
                aria-label="Close template selector"
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {WORKSPACE_TEMPLATES.map((tpl) => {
                const TplIcon = getTemplateIcon(tpl.id);
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className="group text-left bg-white border border-slate-200 hover:border-blue-500 hover:shadow-sm rounded-xl p-4 flex flex-col justify-between gap-3 transition-all"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: tpl.accentColor }}
                        >
                          <TplIcon className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                          {tpl.category}
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                          {tpl.name}
                        </div>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          {tpl.description}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 truncate pr-2">
                        {tpl.collectionsSummary}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-blue-600 shrink-0">
                        <span>Create</span>
                        <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
