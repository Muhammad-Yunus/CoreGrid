import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  Crown,
  GitCommitHorizontal,
  Grid2x2,
  LayoutGrid,
  LogOut,
  Plus,
  RotateCcw,
  Shield,
  Trash2,
  User,
  UserCog,
  X,
} from 'lucide-react';
import { AuthScreen } from './components/auth/AuthScreen';
import { CommitModal } from './components/common/CommitModal';
import { AppLauncherPage } from './components/platform/AppLauncherPage';
import {
  CentralConfigSubMenu,
  CentralizePlatformConfigPage,
} from './components/platform/CentralizePlatformConfigPage';
import { AppRuntime } from './components/runtime/AppRuntime';
import { PlatformStudio, StudioTab } from './components/studio/PlatformStudio';
import { getGroupPath, getWorkspaceRoles } from './engine/coreEngine';
import { useCoreGridStore } from './hooks/useCoreGridStore';
import { CoreGridWorkspace, OrgGroupLevel, RoleId } from './types/coregrid';

type PlatformMode = 'launcher' | 'runtime' | 'studio' | 'central_config';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class CoreGridErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset: () => void },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; onReset: () => void }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md w-full text-center space-y-4">
            <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
            <h1 className="text-lg font-semibold text-slate-900">Workspace Recovery</h1>
            <p className="text-xs text-slate-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.props.onReset();
                this.setState({ hasError: false, message: '' });
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const {
    authStatus,
    isAuthenticated,
    loginWithPassword,
    registerWithPassword,
    logout,
    refreshAuthStatus,
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId,
    activeRole,
    setActiveRole,
    activeActor,
    actorLabel,
    updateActiveWorkspace,
    applyImportedSchema,
    createWorkspaceFromTemplate,
    createNewBlankWorkspace,
    deleteWorkspace,
    resetDemo,
    globalConfigs,
    updateGlobalConfigs,
    globalOrgDirectory,
    updateGlobalOrgDirectory,
    platformUsers,
    activePlatformUser,
    isItUser,
    isPlatformAdmin,
    registerPlatformUser,
    assignPlatformRole,
    removePlatformUser,
    commits,
    headCommit,
    workingDiff,
    uncommittedCount,
    suggestedCommitMessage,
    versionSettings,
    setVersionSettings,
    commitWorkspaceChanges,
    rollbackToCommit,
    commitModalOpen,
    openCommitModal,
    closeCommitModal,
    commitPromptTriggered,
    snoozeCommitPrompt,
    lastAutoCommitNotice,
    dismissAutoCommitNotice,
  } = useCoreGridStore();

  const workspaceRoles = getWorkspaceRoles(activeWorkspace);
  const positions = activeWorkspace.positions ?? [];

  const [mode, setMode] = useState<PlatformMode>('launcher');
  const [lastReturnMode, setLastReturnMode] = useState<'launcher' | 'runtime' | 'studio'>('launcher');
  const [centralConfigSubMenu, setCentralConfigSubMenu] =
    useState<CentralConfigSubMenu>('configuration');
  const [studioTab, setStudioTab] = useState<StudioTab>('data_modeler');
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [pendingDeleteWs, setPendingDeleteWs] = useState<CoreGridWorkspace | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const wsMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const prevAuthUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const currUserId = isAuthenticated && activePlatformUser ? activePlatformUser.id : null;
    if (currUserId !== prevAuthUserIdRef.current) {
      prevAuthUserIdRef.current = currUserId;
      setMode('launcher');
      setLastReturnMode('launcher');
      setWsMenuOpen(false);
      setUserMenuOpen(false);
    }
  }, [isAuthenticated, activePlatformUser]);

  useEffect(() => {
    if (!isItUser && mode !== 'runtime' && mode !== 'launcher') {
      setMode('launcher');
    }
  }, [isItUser, mode]);

  const switchWorkspaceMode = (next: 'runtime' | 'studio') => {
    setLastReturnMode(next);
    setMode(next);
  };

  const openAppLauncher = () => {
    setLastReturnMode('launcher');
    setMode('launcher');
    setWsMenuOpen(false);
    setUserMenuOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wsMenuRef.current && !wsMenuRef.current.contains(e.target as Node)) {
        setWsMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentPosition = activeActor.positionId
    ? positions.find((p) => p.id === activeActor.positionId)
    : undefined;
  const currentGroupChain = getGroupPath(activeWorkspace, activeActor.groupId);
  const currentRoleDef = workspaceRoles.find((r) => r.id === activeActor.roleId);
  const groupLevelLabels: Record<OrgGroupLevel, string> = {
    entity: 'Entity',
    division: 'Division',
    department: 'Department',
    team: 'Team',
    unit: 'Unit',
  };

  if (!isAuthenticated || !activePlatformUser) {
    return (
      <CoreGridErrorBoundary onReset={resetDemo}>
        <AuthScreen
          checking={authStatus.checking}
          databaseConfigured={authStatus.databaseConfigured}
          databaseReady={authStatus.databaseReady}
          dbError={authStatus.error}
          hasUsers={authStatus.hasUsers}
          hasAdmin={authStatus.hasAdmin}
          onLogin={loginWithPassword}
          onRegister={registerWithPassword}
          onRetryStatus={() => void refreshAuthStatus()}
        />
      </CoreGridErrorBoundary>
    );
  }

  return (
    <CoreGridErrorBoundary onReset={resetDemo}>
      <div className="min-h-screen h-screen flex flex-col bg-slate-50 text-slate-900 overflow-hidden">
        {/* Top Global Platform Bar */}
        <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-5 flex items-center justify-between gap-4 z-30">
          {/* Left: Brand + App Launcher / Workspace Switcher */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={openAppLauncher}
              title="Go to App Launcher"
              className="flex items-center gap-2 whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity"
            >
              <div className="w-7 h-7 rounded-md bg-slate-900 text-white flex items-center justify-center">
                <Grid2x2 className="w-4 h-4" />
              </div>
              <span className="text-base font-bold tracking-tight text-slate-900 font-display">
                CoreGrid
              </span>
            </button>

            <div className="h-5 w-px bg-slate-200 hidden sm:block" />

            {mode === 'launcher' ? (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <LayoutGrid className="w-3.5 h-3.5 text-blue-600" />
                <span>App Launcher</span>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={openAppLauncher}
                  title="App Launcher (All Apps)"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-md transition-colors shrink-0"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Apps</span>
                </button>

                {/* Workspace Switcher Dropdown */}
                <div className="relative" ref={wsMenuRef}>
                  <button
                    type="button"
                    onClick={() => setWsMenuOpen((p) => !p)}
                    className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors max-w-[230px]"
                  >
                    <span className="truncate">{activeWorkspace.name}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>

                  {wsMenuOpen && (
                    <div className="absolute left-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-50">
                      <button
                        type="button"
                        onClick={openAppLauncher}
                        className="w-full text-left px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 flex items-center gap-2"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span>All Apps (App Launcher)</span>
                      </button>

                      <div className="my-1 border-t border-slate-100" />

                      <div className="px-3 py-1 text-[11px] font-semibold text-slate-400">
                        Workspaces
                      </div>
                      {workspaces.map((ws) => (
                        <div
                          key={ws.id}
                          className={`flex items-center justify-between hover:bg-slate-50 ${
                            ws.id === activeWorkspace.id ? 'bg-blue-50/40' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveWorkspaceId(ws.id);
                              setWsMenuOpen(false);
                              if (mode === 'central_config') {
                                switchWorkspaceMode('runtime');
                              }
                            }}
                            className={`flex-1 min-w-0 text-left px-3 py-2 text-xs flex items-center justify-between ${
                              ws.id === activeWorkspace.id
                                ? 'font-semibold text-blue-600'
                                : 'text-slate-700'
                            }`}
                          >
                            <span className="truncate">{ws.name}</span>
                            <span className="font-mono text-[10px] text-slate-400 ml-2 shrink-0">
                              {ws.collections.length} col
                            </span>
                          </button>
                          {isItUser && workspaces.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setWsMenuOpen(false);
                                setDeleteError(null);
                                setPendingDeleteWs(ws);
                              }}
                              title={`Delete ${ws.name}`}
                              aria-label={`Delete ${ws.name}`}
                              className="mr-2 p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}

                      {isItUser && (
                        <>
                          <div className="my-1 border-t border-slate-100" />
                          <div className="px-3 py-1 text-[11px] font-semibold text-slate-400">
                            New from Template
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (createWorkspaceFromTemplate('style_guide')) {
                                switchWorkspaceMode('runtime');
                              }
                              setWsMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Plus className="w-3.5 h-3.5 text-blue-600" />
                            <span>Style Guide (All 72 Widgets)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (createWorkspaceFromTemplate('iot_fleet')) {
                                switchWorkspaceMode('runtime');
                              }
                              setWsMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Plus className="w-3.5 h-3.5 text-teal-600" />
                            <span>IoT Fleet Management</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (createWorkspaceFromTemplate('recruitment')) {
                                switchWorkspaceMode('runtime');
                              }
                              setWsMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Plus className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Recruitment Management</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (createWorkspaceFromTemplate('asset_opname')) {
                                switchWorkspaceMode('runtime');
                              }
                              setWsMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Plus className="w-3.5 h-3.5 text-sky-600" />
                            <span>Asset Opname</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (createWorkspaceFromTemplate('clinic_care')) {
                                switchWorkspaceMode('runtime');
                              }
                              setWsMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Plus className="w-3.5 h-3.5 text-cyan-600" />
                            <span>Clinic & Patient Care</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (createWorkspaceFromTemplate('ecommerce_oms')) {
                                switchWorkspaceMode('runtime');
                              }
                              setWsMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Plus className="w-3.5 h-3.5 text-orange-600" />
                            <span>E-Commerce & OMS</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (createWorkspaceFromTemplate('project_pmo')) {
                                switchWorkspaceMode('runtime');
                              }
                              setWsMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Plus className="w-3.5 h-3.5 text-violet-600" />
                            <span>Project PMO & Sprint Hub</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (createWorkspaceFromTemplate('hotel_ops')) {
                                switchWorkspaceMode('runtime');
                              }
                              setWsMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Plus className="w-3.5 h-3.5 text-amber-700" />
                            <span>Hospitality & Hotel Ops</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (createWorkspaceFromTemplate('edu_lms')) {
                                switchWorkspaceMode('runtime');
                              }
                              setWsMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Plus className="w-3.5 h-3.5 text-blue-700" />
                            <span>University LMS Portal</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (createWorkspaceFromTemplate('insurance_claims')) {
                                switchWorkspaceMode('runtime');
                              }
                              setWsMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Plus className="w-3.5 h-3.5 text-rose-600" />
                            <span>Insurance Claims & Underwriting</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (createNewBlankWorkspace()) {
                                switchWorkspaceMode('studio');
                              }
                              setWsMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Plus className="w-3.5 h-3.5 text-blue-600" />
                            <span>Blank Workspace</span>
                          </button>

                          <div className="my-1 border-t border-slate-100" />

                          <button
                            type="button"
                            onClick={() => {
                              resetDemo();
                              setWsMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                            <span>Reset Demo</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Center: Primary Mode Switch + Commit Button (IT Users only, inside a workspace) */}
          {isItUser && mode !== 'launcher' && (
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => switchWorkspaceMode('runtime')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'runtime'
                      ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  App Runtime
                </button>
                <button
                  type="button"
                  onClick={() => switchWorkspaceMode('studio')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'studio'
                      ? 'bg-white text-blue-700 shadow-xs border border-blue-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Platform Studio
                </button>
              </div>

              <button
                type="button"
                onClick={openCommitModal}
                title={
                  uncommittedCount > 0
                    ? `${uncommittedCount} uncommitted change(s) — click to commit`
                    : 'Working tree clean — click to view commit status'
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  uncommittedCount > 0
                    ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <GitCommitHorizontal className="w-3.5 h-3.5" />
                <span>Commit</span>
                {uncommittedCount > 0 && (
                  <span className="font-mono tabular-nums font-semibold">
                    · {uncommittedCount}
                  </span>
                )}
              </button>
            </div>
          )}

          {/* Right Section */}
          {isItUser ? (
            <div className="flex items-center gap-2 shrink-0">
              <div
                title={`${activePlatformUser.email} (IT Users)`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border rounded-md max-w-[220px] bg-blue-50/70 border-blue-200 text-blue-900"
              >
                {isPlatformAdmin && <Crown className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                <span className="truncate font-semibold">{activePlatformUser.name}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                  IT Users
                </span>
              </div>

              {mode !== 'launcher' && (
                <>
                  <label htmlFor="role-sim" className="text-xs text-slate-500 hidden md:inline">
                    Role:
                  </label>
                  <select
                    id="role-sim"
                    value={activeRole}
                    onChange={(e) => setActiveRole(e.target.value as RoleId)}
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-500 whitespace-nowrap"
                  >
                    {workspaceRoles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>

                  <div className="h-5 w-px bg-slate-200 mx-0.5" />
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setCentralConfigSubMenu('configuration');
                  if (mode === 'central_config') {
                    setMode(lastReturnMode);
                  } else {
                    setLastReturnMode(mode === 'studio' ? 'studio' : mode === 'runtime' ? 'runtime' : 'launcher');
                    setMode('central_config');
                  }
                }}
                title="Centralize Platform Configuration (Configuration, Users & App User Directory)"
                aria-label="Centralize Platform Configuration"
                className={`p-2 rounded-md border transition-colors shrink-0 ${
                  mode === 'central_config'
                    ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/40'
                }`}
              >
                <UserCog className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => void logout()}
                title="Sign Out"
                aria-label="Sign Out"
                className="p-2 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50/40 transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 shrink-0">
              {/* Staff / App User Profile Tag + Details Popover */}
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="true"
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-full text-slate-800 transition-colors max-w-[240px]"
                >
                  <User className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate font-semibold">{activePlatformUser.name}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                      userMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-4 z-50 space-y-3">
                    <div className="flex items-start gap-2.5 pb-3 border-b border-slate-100">
                      <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {activePlatformUser.name}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 truncate">
                          {activePlatformUser.email}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-start gap-2.5">
                        <Briefcase className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            Position
                          </div>
                          <div className="font-medium text-slate-800 mt-0.5">
                            {currentPosition
                              ? `${currentPosition.title} (L${currentPosition.levelRank})`
                              : 'Unassigned'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Building2 className="w-3.5 h-3.5 text-indigo-600 mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            Organization
                          </div>
                          {currentGroupChain.length > 0 ? (
                            <div className="mt-1 space-y-1">
                              <div className="font-medium text-slate-800">
                                {currentGroupChain.map((g) => g.name).join(' › ')}
                              </div>
                              <div className="space-y-0.5 pt-0.5">
                                {currentGroupChain.map((g) => (
                                  <div
                                    key={g.id}
                                    className="flex items-center justify-between text-[11px] text-slate-500"
                                  >
                                    <span>{groupLevelLabels[g.level]}</span>
                                    <span className="font-medium text-slate-700">{g.name}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="font-medium text-slate-500 mt-0.5">Unassigned</div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Shield className="w-3.5 h-3.5 text-blue-600 mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            App Role
                          </div>
                          {mode === 'launcher' ? (
                            <div className="font-medium text-slate-500 mt-0.5">
                              Assigned per workspace app
                            </div>
                          ) : (
                            <div className="font-medium text-slate-800 mt-0.5">
                              {currentRoleDef?.name ?? activeActor.roleId}
                              {currentRoleDef?.description ? (
                                <span className="block text-[11px] font-normal text-slate-500 mt-0.5">
                                  {currentRoleDef.description}
                                </span>
                              ) : null}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => void logout()}
                title="Sign Out"
                aria-label="Sign Out"
                className="p-2 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50/40 transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </header>

        {/* Main Dual-Layer Body */}
        <div className="flex flex-1 min-h-0">
          {mode === 'launcher' ? (
            <AppLauncherPage
              workspaces={workspaces}
              activeWorkspaceId={activeWorkspace.id}
              activePlatformUser={activePlatformUser}
              isItUser={isItUser}
              globalOrgDirectory={globalOrgDirectory}
              onLaunchApp={(workspaceId, targetMode) => {
                setActiveWorkspaceId(workspaceId);
                switchWorkspaceMode(targetMode === 'studio' && isItUser ? 'studio' : 'runtime');
              }}
              onCreateFromTemplate={
                isItUser
                  ? (templateId) => {
                      if (createWorkspaceFromTemplate(templateId)) {
                        switchWorkspaceMode(templateId === 'blank' ? 'studio' : 'runtime');
                      }
                    }
                  : undefined
              }
              onRequestDeleteWorkspace={
                isItUser
                  ? (ws) => {
                      setDeleteError(null);
                      setPendingDeleteWs(ws);
                    }
                  : undefined
              }
            />
          ) : mode === 'central_config' && isItUser ? (
            <CentralizePlatformConfigPage
              globalConfigs={globalConfigs}
              onUpdateGlobalConfigs={updateGlobalConfigs}
              globalOrgDirectory={globalOrgDirectory}
              onUpdateGlobalOrgDirectory={updateGlobalOrgDirectory}
              platformUsers={platformUsers}
              activePlatformUser={activePlatformUser}
              isPlatformAdmin={isPlatformAdmin}
              onRegisterPlatformUser={registerPlatformUser}
              onAssignPlatformRole={assignPlatformRole}
              onRemovePlatformUser={removePlatformUser}
              initialSubMenu={centralConfigSubMenu}
              onBack={() => setMode(lastReturnMode)}
            />
          ) : mode === 'runtime' || !isItUser ? (
            <AppRuntime
              workspace={activeWorkspace}
              role={activeRole}
              actor={activeActor}
              canDevelop={isItUser}
              onUpdateWorkspace={updateActiveWorkspace}
              onSwitchToStudio={
                isItUser
                  ? () => {
                      switchWorkspaceMode('studio');
                      setStudioTab('data_modeler');
                    }
                  : undefined
              }
            />
          ) : (
            <PlatformStudio
              workspace={activeWorkspace}
              role={activeRole}
              platformUsers={platformUsers}
              activeTab={studioTab}
              onChangeTab={setStudioTab}
              onUpdateWorkspace={updateActiveWorkspace}
              commits={commits}
              headCommit={headCommit}
              workingDiff={workingDiff}
              suggestedCommitMessage={suggestedCommitMessage}
              versionSettings={versionSettings}
              onUpdateVersionSettings={setVersionSettings}
              onCommit={(msg, type) => commitWorkspaceChanges(msg, type)}
              onRollback={rollbackToCommit}
              onApplyImportedSchema={applyImportedSchema}
              onOpenAppUserDirectory={() => {
                setCentralConfigSubMenu('app_user_directory');
                setMode('central_config');
              }}
            />
          )}
        </div>

        {/* Commit & Uncommitted Changes Prompt Modal (IT Users only) */}
        <CommitModal
          isOpen={
            isItUser &&
            mode !== 'launcher' &&
            commitModalOpen &&
            (!commitPromptTriggered || (uncommittedCount > 0 && workingDiff.items.length > 0))
          }
          isAutoPrompt={commitPromptTriggered}
          uncommittedCount={uncommittedCount}
          diffItems={workingDiff.items}
          suggestedMessage={suggestedCommitMessage}
          authorLabel={actorLabel}
          autoCommitEnabled={versionSettings.autoCommitEnabled}
          promptAfterSeconds={versionSettings.promptAfterSeconds}
          onCommit={(msg) => commitWorkspaceChanges(msg, 'manual')}
          onAutoCommitNow={() => commitWorkspaceChanges(undefined, 'autocommit')}
          onSnooze={snoozeCommitPrompt}
          onClose={closeCommitModal}
          onOpenVersioningTab={() => {
            switchWorkspaceMode('studio');
            setStudioTab('versioning');
          }}
        />

        {/* Auto-commit Checkpoint Toast */}
        {isItUser && lastAutoCommitNotice && (
          <div className="fixed bottom-4 right-4 z-40 bg-white border border-slate-200 rounded-lg shadow-lg px-4 py-3 max-w-sm flex items-start gap-2.5 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-slate-900">
                Auto-commit saved ({lastAutoCommitNotice.commitId})
              </div>
              <div className="text-slate-600 truncate mt-0.5">
                {lastAutoCommitNotice.message}
              </div>
              <button
                type="button"
                onClick={() => {
                  dismissAutoCommitNotice();
                  switchWorkspaceMode('studio');
                  setStudioTab('versioning');
                }}
                className="text-blue-600 hover:underline font-medium mt-1"
              >
                View in Versioning
              </button>
            </div>
            <button
              type="button"
              onClick={dismissAutoCommitNotice}
              className="p-0.5 text-slate-400 hover:text-slate-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {/* Delete Workspace Confirmation Modal (IT Users only) */}
        {isItUser && pendingDeleteWs && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2 text-rose-600">
                  <AlertTriangle className="w-4 h-4" />
                  <h2 className="text-sm font-bold text-slate-900">Delete Workspace</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingDeleteWs(null);
                    setDeleteError(null);
                  }}
                  aria-label="Close delete dialog"
                  className="p-1 text-slate-400 hover:text-slate-700 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3 text-xs">
                <p className="text-slate-600 leading-relaxed">
                  Are you sure you want to delete{' '}
                  <strong className="text-slate-900">{pendingDeleteWs.name}</strong>? This will
                  permanently remove its{' '}
                  <strong className="text-slate-800">
                    {pendingDeleteWs.collections.length} collections
                  </strong>
                  ,{' '}
                  <strong className="text-slate-800">{pendingDeleteWs.pages.length} pages</strong>,{' '}
                  <strong className="text-slate-800">{pendingDeleteWs.flows.length} flows</strong>,
                  records, and commit history.
                </p>

                {deleteError && (
                  <div className="px-3 py-2 rounded-md bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                    {deleteError}
                  </div>
                )}
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPendingDeleteWs(null);
                    setDeleteError(null);
                  }}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const result = deleteWorkspace(pendingDeleteWs.id);
                    if (!result.ok) {
                      setDeleteError(result.error || 'Failed to delete workspace.');
                      return;
                    }
                    setPendingDeleteWs(null);
                    setDeleteError(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Workspace</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </CoreGridErrorBoundary>
  );
}
