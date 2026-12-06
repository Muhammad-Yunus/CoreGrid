import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  GitCommitHorizontal,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';
import { CommitDiffItem } from '../../types/coregrid';

interface CommitModalProps {
  isOpen: boolean;
  isAutoPrompt: boolean;
  uncommittedCount: number;
  diffItems: CommitDiffItem[];
  suggestedMessage: string;
  authorLabel: string;
  autoCommitEnabled: boolean;
  promptAfterSeconds?: number;
  onCommit: (message: string) => void;
  onAutoCommitNow: () => void;
  onSnooze: () => void;
  onClose: () => void;
  onOpenVersioningTab?: () => void;
}

export const CommitModal: React.FC<CommitModalProps> = ({
  isOpen,
  isAutoPrompt,
  uncommittedCount,
  diffItems,
  suggestedMessage,
  authorLabel,
  autoCommitEnabled,
  promptAfterSeconds = 30,
  onCommit,
  onAutoCommitNow,
  onSnooze,
  onClose,
  onOpenVersioningTab,
}) => {
  const [message, setMessage] = useState(suggestedMessage);

  useEffect(() => {
    if (isOpen) {
      setMessage(suggestedMessage);
    }
  }, [isOpen, suggestedMessage]);

  if (!isOpen) return null;
  if (isAutoPrompt && (uncommittedCount === 0 || diffItems.length === 0)) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uncommittedCount === 0) {
      onClose();
      return;
    }
    onCommit(message.trim() || suggestedMessage);
  };

  const formatSectionLabel = (section: string) =>
    section.toLowerCase() === 'jabatan' ? 'Position' : section;

  const sectionCounts = diffItems.reduce<Record<string, number>>((acc, item) => {
    const label = formatSectionLabel(item.section);
    acc[label] = (acc[label] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <GitCommitHorizontal className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              {isAutoPrompt ? 'Uncommitted Workspace Changes' : 'Commit Workspace Changes'}
            </h3>
          </div>
          <button
            type="button"
            onClick={isAutoPrompt ? onSnooze : onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {uncommittedCount === 0 ? (
            <div className="p-4 rounded-lg border border-emerald-200 bg-emerald-50/60 flex items-center gap-3 text-emerald-900 text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <div>
                <p className="font-semibold">Working tree clean</p>
                <p className="text-emerald-700 mt-0.5">
                  Semua perubahan workspace sudah di-commit ke snapshot HEAD.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div
                className={`p-3.5 rounded-lg border text-xs flex items-start gap-2.5 ${
                  isAutoPrompt
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-blue-50/70 border-blue-200 text-blue-900'
                }`}
              >
                <AlertCircle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    isAutoPrompt ? 'text-amber-600' : 'text-blue-600'
                  }`}
                />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Kamu memiliki{' '}
                    <span className="font-mono tabular-nums underline">
                      {uncommittedCount}
                    </span>{' '}
                    perubahan (diff) yang belum di-commit
                    {isAutoPrompt ? ` melewati periode ${promptAfterSeconds} detik` : ''}.
                  </p>
                  <p className="opacity-85">
                    Simpan snapshot versi sekarang agar perubahan bisa di-track atau di-rollback kapan saja.
                  </p>
                </div>
              </div>

              {/* Change Breakdown */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="font-medium flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                    Ringkasan Perubahan ({diffItems.length} item)
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    Author: {authorLabel}
                  </span>
                </div>

                <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                  {Object.entries(sectionCounts).map(([section, cnt], idx) => (
                    <React.Fragment key={section}>
                      {idx > 0 && <span aria-hidden="true" className="text-slate-300">·</span>}
                      <span className="font-mono">
                        {section}: <strong className="text-slate-900">{cnt}</strong>
                      </span>
                    </React.Fragment>
                  ))}
                </div>

                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 bg-slate-50/50">
                  {diffItems.map((item, i) => (
                    <div
                      key={`${item.section}_${item.target}_${i}`}
                      className="px-3 py-1.5 text-xs flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`font-mono text-[10px] font-semibold uppercase shrink-0 ${
                            item.action === 'added'
                              ? 'text-emerald-700'
                              : item.action === 'removed'
                              ? 'text-rose-700'
                              : 'text-amber-700'
                          }`}
                        >
                          [{item.action}]
                        </span>
                        <span className="text-slate-500 font-medium shrink-0">
                          {formatSectionLabel(item.section)}:
                        </span>
                        <span className="text-slate-800 truncate">{item.detail}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Commit Message Input */}
              <div>
                <label
                  htmlFor="commit-message-input"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Commit Message
                </label>
                <input
                  id="commit-message-input"
                  type="text"
                  autoFocus
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe what you changed (e.g. Add approval workflow & role ACL)..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-2">
              {onOpenVersioningTab && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenVersioningTab();
                  }}
                  className="text-xs font-medium text-slate-600 hover:text-blue-600 underline-offset-2 hover:underline"
                >
                  Open Versioning History
                </button>
              )}
              {autoCommitEnabled && uncommittedCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <Clock className="w-3 h-3" />
                  Auto-commit ON
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {uncommittedCount > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={isAutoPrompt ? onSnooze : onClose}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                  >
                    {isAutoPrompt ? 'Nanti Saja' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={onAutoCommitNow}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md hover:bg-indigo-100 whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Auto-Commit
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap"
                  >
                    <GitCommitHorizontal className="w-3.5 h-3.5" />
                    Commit Sekarang
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
