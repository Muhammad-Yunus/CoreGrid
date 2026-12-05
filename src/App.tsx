import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  GitCommitHorizontal,
  Grid2x2,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { CommitModal } from './components/common/CommitModal';
import { AppRuntime } from './components/runtime/AppRuntime';
import { PlatformStudio, StudioTab } from './components/studio/PlatformStudio';
import { getGroupPathLabel, getWorkspaceRoles } from './engine/coreEngine';
import { useCoreGridStore } from './hooks/useCoreGridStore';
import { RoleId } from './types/coregrid';

type PlatformMode = 'runtime' | 'studio';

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
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId,
    activeRole,
    setActiveRole,
    activeMemberId,
    selectOrgMember,
    activeActor,
    actorLabel,
    updateActiveWorkspace,
    applyImportedSchema,
    createNewBlankWorkspace,
    resetDemo,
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
  const orgMembers = activeWorkspace.orgMembers ?? [];
  const positions = activeWorkspace.positions ?? [];

  const [mode, setMode] = useState<PlatformMode>('runtime');
  const [studioTab, setStudioTab] = useState<StudioTab>('data_modeler');
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const wsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wsMenuRef.current && !wsMenuRef.current.contains(e.target as Node)) {
        setWsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <CoreGridErrorBoundary onReset={resetDemo}>
      <div className="min-h-screen h-screen flex flex-col bg-slate-50 text-slate-900 overflow-hidden">
        {/* Top Global Platform Bar */}
        <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-5 flex items-center justify-between gap-4 z-30">
          {/* Left: Brand + Workspace Switcher */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
              <div className="w-7 h-7 rounded-md bg-slate-900 text-white flex items-center justify-center">
                <Grid2x2 className="w-4 h-4" />
              </div>
              <span className="text-base font-bold tracking-tight text-slate-900 font-display">
                CoreGrid
              </span>
            </div>

            <div className="h-5 w-px bg-slate-200 hidden sm:block" />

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
                  <div className="px-3 py-1 text-[11px] font-semibold text-slate-400">
                    Workspaces
                  </div>
                  {workspaces.map((ws) => (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => {
                        setActiveWorkspaceId(ws.id);
                        setWsMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 ${
                        ws.id === activeWorkspace.id
                          ? 'font-semibold text-blue-600 bg-blue-50/40'
                          : 'text-slate-700'
                      }`}
                    >
                      <span className="truncate">{ws.name}</span>
                      <span className="font-mono text-[10px] text-slate-400 ml-2">
                        {ws.collections.length} col
                      </span>
                    </button>
                  ))}

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    onClick={() => {
                      createNewBlankWorkspace();
                      setWsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Plus className="w-3.5 h-3.5 text-blue-600" />
                    <span>+ Blank Workspace</span>
                  </button>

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
                </div>
              )}
            </div>
          </div>

          {/* Center: Primary Mode Switch + Commit Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setMode('runtime')}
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
                onClick={() => setMode('studio')}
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

          {/* Right: Dynamic Role & Org Actor Simulator Dropdowns */}
          <div className="flex items-center gap-2 shrink-0">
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

            {orgMembers.length > 0 && (
              <>
                <label htmlFor="actor-sim" className="text-xs text-slate-500 hidden xl:inline">
                  Actor:
                </label>
                <select
                  id="actor-sim"
                  value={activeMemberId}
                  onChange={(e) => selectOrgMember(e.target.value)}
                  title="Simulate employee with Org Group + Position/Jabatan"
                  className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-500 max-w-[200px] truncate"
                >
                  <option value="">Role Default (No Group)</option>
                  {orgMembers.map((m) => {
                    const pos = positions.find((p) => p.id === m.positionId)?.title;
                    const grp = getGroupPathLabel(activeWorkspace, m.groupId);
                    return (
                      <option key={m.id} value={m.id}>
                        {m.employeeName} · {pos || m.roleId}
                        {grp ? ` (${grp})` : ''}
                      </option>
                    );
                  })}
                </select>
              </>
            )}
          </div>
        </header>

        {/* Main Dual-Layer Body */}
        <div className="flex flex-1 min-h-0">
          {mode === 'runtime' ? (
            <AppRuntime
              workspace={activeWorkspace}
              role={activeRole}
              actor={activeActor}
              onUpdateWorkspace={updateActiveWorkspace}
              onSwitchToStudio={() => {
                setMode('studio');
                setStudioTab('data_modeler');
              }}
            />
          ) : (
            <PlatformStudio
              workspace={activeWorkspace}
              role={activeRole}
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
            />
          )}
        </div>

        {/* Commit & Uncommitted Changes Prompt Modal */}
        <CommitModal
          isOpen={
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
            setMode('studio');
            setStudioTab('versioning');
          }}
        />

        {/* Auto-commit Checkpoint Toast */}
        {lastAutoCommitNotice && (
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
                  setMode('studio');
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
      </div>
    </CoreGridErrorBoundary>
  );
}
