import React, { useEffect, useMemo, useRef, useState } from 'react';
import { dump as yamlDump, load as yamlLoad } from 'js-yaml';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileCode2,
  FileUp,
  GitCommitHorizontal,
  History,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { validateAndNormalizeWorkspace } from '../../engine/coreEngine';
import {
  CommitDiffItem,
  CoreGridWorkspace,
  VersioningSettings,
  WorkspaceCommit,
} from '../../types/coregrid';
import { LightCodeEditor } from '../common/LightCodeEditor';

interface VersioningTabProps {
  workspace: CoreGridWorkspace;
  commits: WorkspaceCommit[];
  headCommit: WorkspaceCommit | null;
  workingDiff: { changeCount: number; items: CommitDiffItem[] };
  suggestedCommitMessage: string;
  versionSettings: VersioningSettings;
  onUpdateSettings: (next: VersioningSettings) => void;
  onCommit: (message?: string, type?: 'manual' | 'autocommit') => void;
  onRollback: (commitId: string) => boolean;
  onApplyImportedSchema: (next: CoreGridWorkspace, commitMsg?: string) => void;
}

type VersioningSubTab = 'history' | 'gitops_yaml';

function formatCommitTypeLabel(type: WorkspaceCommit['type']): string {
  switch (type) {
    case 'init':
      return 'baseline';
    case 'autocommit':
      return 'auto-commit';
    case 'rollback':
      return 'rollback';
    case 'import':
      return 'gitops-import';
    default:
      return 'manual';
  }
}

export const VersioningTab: React.FC<VersioningTabProps> = ({
  workspace,
  commits,
  headCommit,
  workingDiff,
  suggestedCommitMessage,
  versionSettings,
  onUpdateSettings,
  onCommit,
  onRollback,
  onApplyImportedSchema,
}) => {
  const [subTab, setSubTab] = useState<VersioningSubTab>('history');
  const [selectedCommitId, setSelectedCommitId] = useState<string>(headCommit?.id ?? '');
  const [quickMessage, setQuickMessage] = useState('');
  const [rollbackConfirmId, setRollbackConfirmId] = useState<string | null>(null);
  const [rollbackNotice, setRollbackNotice] = useState<string | null>(null);

  // GitOps YAML / JSON state
  const [schemaFormat, setSchemaFormat] = useState<'yaml' | 'json'>('yaml');
  const [gitopsSourceId, setGitopsSourceId] = useState<'working' | string>('working');
  const [schemaText, setSchemaText] = useState<string>('');
  const [isDirty, setIsDirty] = useState(false);
  const [schemaMessage, setSchemaMessage] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commits.length > 0 && !commits.some((c) => c.id === selectedCommitId)) {
      setSelectedCommitId(headCommit?.id ?? commits[0].id);
    }
  }, [commits, selectedCommitId, headCommit]);

  const selectedCommit = useMemo(
    () => commits.find((c) => c.id === selectedCommitId) ?? headCommit ?? commits[0] ?? null,
    [commits, selectedCommitId, headCommit]
  );

  const serializeWorkspace = (ws: CoreGridWorkspace, fmt: 'yaml' | 'json') => {
    try {
      return fmt === 'yaml'
        ? yamlDump(ws, { indent: 2, lineWidth: 100 })
        : JSON.stringify(ws, null, 2);
    } catch {
      return JSON.stringify(ws, null, 2);
    }
  };

  useEffect(() => {
    const targetWs =
      gitopsSourceId === 'working'
        ? workspace
        : commits.find((c) => c.id === gitopsSourceId)?.snapshot ?? workspace;
    setSchemaText(serializeWorkspace(targetWs, schemaFormat));
    setIsDirty(false);
  }, [workspace, commits, gitopsSourceId, schemaFormat]);

  const handleQuickCommit = (e: React.FormEvent) => {
    e.preventDefault();
    if (workingDiff.changeCount === 0) return;
    onCommit(quickMessage.trim() || suggestedCommitMessage, 'manual');
    setQuickMessage('');
  };

  const handleConfirmRollback = (commit: WorkspaceCommit) => {
    const ok = onRollback(commit.id);
    setRollbackConfirmId(null);
    if (ok) {
      setRollbackNotice(
        `Workspace rolled back to snapshot ${commit.id} ("${commit.message}").`
      );
      setTimeout(() => setRollbackNotice(null), 5000);
    }
  };

  // GitOps YAML / JSON Handlers
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(schemaText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownload = () => {
    const ext = schemaFormat === 'yaml' ? 'yaml' : 'json';
    const blob = new Blob([schemaText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workspace.id}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const isJsonFile = file.name.toLowerCase().endsWith('.json');
      setGitopsSourceId('working');
      setSchemaFormat(isJsonFile ? 'json' : 'yaml');
      setSchemaText(content);
      setIsDirty(true);
      setSchemaMessage({
        kind: 'ok',
        text: `Loaded "${file.name}". Review lint status and click "Apply & Commit Schema".`,
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplySchema = () => {
    try {
      const rawParsed =
        schemaFormat === 'yaml' ? yamlLoad(schemaText) : JSON.parse(schemaText);
      const validation = validateAndNormalizeWorkspace(rawParsed, workspace.id);
      if (!validation.valid) {
        setSchemaMessage({ kind: 'err', text: validation.error });
        return;
      }

      onApplyImportedSchema(
        validation.workspace,
        `GitOps ${schemaFormat.toUpperCase()} import applied`
      );
      setGitopsSourceId('working');
      setIsDirty(false);
      setSchemaMessage({
        kind: 'ok',
        text: `Applied & committed ${schemaFormat.toUpperCase()} workspace schema cleanly.`,
      });
    } catch (err) {
      setSchemaMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to parse workspace schema.',
      });
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Sub-Navigation Bar */}
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('history')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'history'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Commit History &amp; Rollback ({commits.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('gitops_yaml')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'gitops_yaml'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>GitOps YAML / JSON</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            {headCommit && (
              <span className="font-mono tabular-nums">
                HEAD <strong className="text-slate-900">{headCommit.id}</strong>
              </span>
            )}
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="tabular-nums">
              {workingDiff.changeCount === 0 ? (
                <span className="text-emerald-700 font-medium">Working tree clean</span>
              ) : (
                <span className="text-amber-700 font-semibold">
                  {workingDiff.changeCount} uncommitted change(s)
                </span>
              )}
            </span>
          </div>
        </div>

        {rollbackNotice && (
          <div className="px-4 py-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{rollbackNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setRollbackNotice(null)}
              className="text-[11px] font-medium underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* SUB-TAB 1: Commit History & Rollback */}
        {subTab === 'history' && (
          <div className="space-y-5">
            {/* Working Tree + Auto-Commit Settings */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <GitCommitHorizontal className="w-4 h-4 text-blue-600" />
                    Working Tree &amp; Auto-Commit Policy
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Every workspace modification is tracked against HEAD. Commit manually, enable automatic checkpoint commits, or roll back to any snapshot below.
                  </p>
                </div>

                {/* Auto-commit configuration */}
                <div className="flex flex-wrap items-center gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={versionSettings.autoCommitEnabled}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...versionSettings,
                          autoCommitEnabled: e.target.checked,
                        })
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>Auto-Commit</span>
                  </label>

                  <span aria-hidden="true" className="text-slate-300">|</span>

                  <label className="inline-flex items-center gap-1.5 text-slate-600 whitespace-nowrap">
                    <span>Prompt after</span>
                    <input
                      type="number"
                      min={5}
                      max={3600}
                      value={versionSettings.promptAfterSeconds}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...versionSettings,
                          promptAfterSeconds: Math.max(5, Number(e.target.value) || 30),
                        })
                      }
                      className="w-14 px-1.5 py-0.5 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white text-center"
                    />
                    <span>s pending (min</span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={versionSettings.promptAfterChanges}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...versionSettings,
                          promptAfterChanges: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-12 px-1.5 py-0.5 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white text-center"
                    />
                    <span>diff)</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 text-slate-600 whitespace-nowrap">
                    <span>Auto after</span>
                    <input
                      type="number"
                      min={2}
                      max={100}
                      disabled={!versionSettings.autoCommitEnabled}
                      value={versionSettings.autoCommitAfterChanges}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...versionSettings,
                          autoCommitAfterChanges: Math.max(2, Number(e.target.value) || 12),
                        })
                      }
                      className="w-12 px-1.5 py-0.5 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white text-center disabled:bg-slate-100"
                    />
                    <span>changes /</span>
                    <input
                      type="number"
                      min={5}
                      max={600}
                      disabled={!versionSettings.autoCommitEnabled}
                      value={versionSettings.autoCommitIdleSeconds}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...versionSettings,
                          autoCommitIdleSeconds: Math.max(5, Number(e.target.value) || 45),
                        })
                      }
                      className="w-14 px-1.5 py-0.5 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white text-center disabled:bg-slate-100"
                    />
                    <span>s idle</span>
                  </label>
                </div>
              </div>

              {workingDiff.changeCount === 0 ? (
                <div className="px-4 py-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Tidak ada perubahan yang belum di-commit. Semua perubahan sudah tersimpan di{' '}
                    <span className="font-mono font-semibold text-slate-800">
                      {headCommit?.id}
                    </span>
                    .
                  </span>
                </div>
              ) : (
                <form
                  onSubmit={handleQuickCommit}
                  className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/50 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-amber-900">
                      {workingDiff.changeCount} uncommitted change(s) pending across{' '}
                      {workingDiff.items.length} item(s)
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-amber-800 font-mono">
                      {workingDiff.items.slice(0, 4).map((d, i) => (
                        <span key={i}>
                          [{d.action}] {d.section.toLowerCase() === 'jabatan' ? 'Position' : d.section}: {d.target}
                        </span>
                      ))}
                      {workingDiff.items.length > 4 && (
                        <span>+{workingDiff.items.length - 4} more</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={quickMessage}
                      onChange={(e) => setQuickMessage(e.target.value)}
                      placeholder={suggestedCommitMessage}
                      className="flex-1 min-w-[260px] px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => onCommit(undefined, 'autocommit')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-white border border-indigo-200 rounded-md hover:bg-indigo-50 whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Auto-Commit
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap shrink-0"
                    >
                      <GitCommitHorizontal className="w-3.5 h-3.5" />
                      Commit Changes
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Commit Timeline & Snapshot Inspector */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* Left 7 cols: Commit List */}
              <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Commit Timeline ({commits.length})
                  </h3>
                  <span className="text-xs text-slate-500">
                    Click a commit to inspect changes or rollback
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {commits.map((commit, index) => {
                    const isHead = headCommit?.id === commit.id;
                    const isSelected = selectedCommit?.id === commit.id;
                    return (
                      <div
                        key={commit.id}
                        onClick={() => setSelectedCommitId(commit.id)}
                        className={`px-5 py-3.5 cursor-pointer transition-colors flex flex-wrap items-center justify-between gap-3 ${
                          isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                              {commit.id}
                            </span>
                            {isHead && (
                              <span className="text-[10px] font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                HEAD
                              </span>
                            )}
                            <span className="text-sm font-medium text-slate-900 truncate">
                              {commit.message}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono">{formatCommitTypeLabel(commit.type)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{commit.author}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {new Date(commit.timestamp).toLocaleString()}
                            </span>
                            {commit.changeCount > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums text-slate-700">
                                  {commit.changeCount} change(s)
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-2 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {!(isHead && workingDiff.changeCount === 0) && (
                            <>
                              {rollbackConfirmId === commit.id ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleConfirmRollback(commit)}
                                    className="px-2.5 py-1 text-xs font-medium text-white bg-rose-600 rounded hover:bg-rose-700 whitespace-nowrap"
                                  >
                                    Confirm Rollback
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRollbackConfirmId(null)}
                                    className="px-2 py-1 text-xs text-slate-600 bg-white border border-slate-300 rounded hover:bg-slate-50"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setRollbackConfirmId(commit.id)}
                                  title={
                                    index === 0
                                      ? 'Discard uncommitted changes and reset to HEAD'
                                      : `Rollback workspace to commit ${commit.id}`
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 whitespace-nowrap"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  {isHead ? 'Reset Uncommitted' : 'Rollback'}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right 5 cols: Selected Commit Inspector */}
              <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                {selectedCommit ? (
                  <>
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                          <span className="font-semibold text-blue-700">{selectedCommit.id}</span>
                          {selectedCommit.parentId && (
                            <>
                              <span>parent</span>
                              <span>{selectedCommit.parentId}</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {selectedCommit.message}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {selectedCommit.author} ·{' '}
                          <span className="font-mono tabular-nums">
                            {new Date(selectedCommit.timestamp).toLocaleString()}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Snapshot Inventory */}
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                        <div className="text-slate-500">Collections</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                          {selectedCommit.snapshot.collections.length}
                        </div>
                      </div>
                      <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                        <div className="text-slate-500">Rules / Flows</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                          {selectedCommit.snapshot.decisionTables.length} /{' '}
                          {selectedCommit.snapshot.flows.length}
                        </div>
                      </div>
                      <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                        <div className="text-slate-500">Roles / ACL</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                          {(selectedCommit.snapshot.roles ?? []).length} /{' '}
                          {(selectedCommit.snapshot.aclPolicies ?? []).length}
                        </div>
                      </div>
                    </div>

                    {/* Diff list */}
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-700">
                        Tracked Changes in Commit ({selectedCommit.diffSummary.length})
                      </div>
                      {selectedCommit.diffSummary.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">
                          Baseline snapshot commit (no parent diff).
                        </p>
                      ) : (
                        <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                          {selectedCommit.diffSummary.map((d, idx) => (
                            <div
                              key={idx}
                              className="px-3 py-2 text-xs flex items-start gap-2 bg-white"
                            >
                              <span
                                className={`font-mono text-[10px] font-semibold uppercase shrink-0 mt-0.5 ${
                                  d.action === 'added'
                                    ? 'text-emerald-700'
                                    : d.action === 'removed'
                                    ? 'text-rose-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {d.action}
                              </span>
                              <div className="min-w-0">
                                <span className="font-medium text-slate-700">
                                  {d.section.toLowerCase() === 'jabatan' ? 'Position' : d.section}
                                </span>
                                <span className="text-slate-400 mx-1">/</span>
                                <span className="text-slate-900">{d.detail}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setGitopsSourceId(selectedCommit.id);
                          setSubTab('gitops_yaml');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                      >
                        <FileCode2 className="w-3.5 h-3.5" />
                        Inspect Snapshot YAML/JSON
                      </button>

                      {!(headCommit?.id === selectedCommit.id && workingDiff.changeCount === 0) && (
                        <button
                          type="button"
                          onClick={() => handleConfirmRollback(selectedCommit)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Rollback to {selectedCommit.id}
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">Select a commit to inspect.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: GitOps YAML / JSON */}
        {subTab === 'gitops_yaml' && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  GitOps Workspace Schema (Light Syntax-Highlighted &amp; Linted Editor)
                </h3>
                <p className="text-xs text-slate-500">
                  Inspect, export, or import full workspace schemas in YAML or JSON. Applying an edited schema automatically records a tracked commit.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={gitopsSourceId}
                  onChange={(e) => setGitopsSourceId(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md bg-white text-slate-800"
                  title="Select snapshot source"
                >
                  <option value="working">Working Tree (Live)</option>
                  {commits.map((c) => (
                    <option key={c.id} value={c.id}>
                      Commit {c.id} · {c.message.slice(0, 32)}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                  {(['yaml', 'json'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setSchemaFormat(fmt)}
                      className={`px-2.5 py-1 text-xs font-mono font-medium rounded uppercase ${
                        schemaFormat === fmt
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".yaml,.yml,.json"
                  onChange={handleFileImport}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  Load File
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </button>

                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .{schemaFormat}
                </button>

                {isDirty && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetWs =
                        gitopsSourceId === 'working'
                          ? workspace
                          : commits.find((c) => c.id === gitopsSourceId)?.snapshot ?? workspace;
                      setSchemaText(serializeWorkspace(targetWs, schemaFormat));
                      setIsDirty(false);
                      setSchemaMessage(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200 whitespace-nowrap"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Discard
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleApplySchema}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Apply &amp; Commit Schema
                </button>
              </div>
            </div>

            {schemaMessage && (
              <div
                className={`px-5 py-2.5 text-xs border-b ${
                  schemaMessage.kind === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {schemaMessage.text}
              </div>
            )}

            <div className="p-4 bg-white">
              <LightCodeEditor
                value={schemaText}
                onChange={(next) => {
                  setSchemaText(next);
                  setIsDirty(true);
                }}
                language={schemaFormat}
                label={`Declarative Workspace Blueprint (${schemaFormat.toUpperCase()})`}
                heightClass="h-[460px]"
                lintContext={{
                  validateWorkspaceFn: (parsed) =>
                    validateAndNormalizeWorkspace(parsed, workspace.id),
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
