import React, { useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, Lock } from 'lucide-react';
import {
  filterRecordsByACL,
  getEffectiveACL,
  resolveRelationLabel,
  updateCollectionRecordSafe,
} from '../../engine/coreEngine';
import {
  ActorContext,
  BinaryObjectRef,
  CoreGridWorkspace,
  PageBlock,
  RoleId,
} from '../../types/coregrid';

interface DynamicKanbanProps {
  block: PageBlock;
  workspace: CoreGridWorkspace;
  role: RoleId;
  actor?: ActorContext;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
}

export const DynamicKanban: React.FC<DynamicKanbanProps> = ({
  block,
  workspace,
  role,
  actor,
  onUpdateWorkspace,
}) => {
  const [moveError, setMoveError] = useState<string | null>(null);
  const collection = workspace.collections.find((c) => c.id === block.collectionId);
  const aclActor = actor ?? role;
  const actorLabel = actor?.employeeName ? `${actor.employeeName} (${role})` : role;
  const acl = getEffectiveACL(workspace, aclActor, block.collectionId);

  if (!collection) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-5 text-sm text-slate-500">
        Bind a collection to render this Kanban board.
      </div>
    );
  }

  if (!acl.canRead) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex items-center justify-between">
        <span className="text-sm text-slate-500">
          {block.title} — Restricted for {actorLabel}
        </span>
        <Lock className="w-4 h-4 text-slate-400" />
      </div>
    );
  }

  const groupField =
    collection.fields.find((f) => f.name === block.kanbanGroupField && f.type === 'enum') ??
    collection.fields.find((f) => f.type === 'enum');

  if (!groupField || !groupField.options?.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-5 text-sm text-slate-500">
        Collection <span className="font-mono">{collection.id}</span> needs at least one{' '}
        <span className="font-mono">enum</span> field for Kanban columns.
      </div>
    );
  }

  const columns = groupField.options;
  const records = filterRecordsByACL(workspace, aclActor, collection.id);
  const canMove = acl.canUpdate && !acl.readOnlyFields.includes(groupField.name);

  const previewFields = collection.fields
    .filter(
      (f) =>
        f.name !== groupField.name &&
        f.name !== collection.displayField &&
        !acl.hiddenFields.includes(f.name) &&
        (!block.visibleFields?.length || block.visibleFields.includes(f.name))
    )
    .slice(0, 3);

  const moveRecord = (recordId: string, nextOption: string) => {
    if (!canMove) return;
    const res = updateCollectionRecordSafe(
      workspace,
      collection.id,
      recordId,
      { [groupField.name]: nextOption },
      role
    );
    if (res.aborted && res.error) {
      setMoveError(res.error);
      return;
    }
    setMoveError(null);
    onUpdateWorkspace(res.workspace);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{block.title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Grouped by <span className="font-mono text-slate-700">{groupField.name}</span> ·{' '}
            {records.length} records
          </p>
        </div>
      </div>
      {moveError && (
        <div className="mb-3 px-3 py-2 rounded-md border bg-rose-50 border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{moveError}</span>
          </div>
          <button
            type="button"
            onClick={() => setMoveError(null)}
            className="text-[11px] font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {columns.map((colValue, colIdx) => {
          const colRecords = records.filter(
            (r) => String(r[groupField.name] ?? '') === colValue
          );
          return (
            <div
              key={colValue}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const recordId = e.dataTransfer.getData('text/plain');
                if (recordId) moveRecord(recordId, colValue);
              }}
              className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col min-h-[200px]"
            >
              <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-slate-200/80">
                <span className="text-xs font-semibold text-slate-800">{colValue}</span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {colRecords.length}
                </span>
              </div>

              <div className="space-y-2 flex-1">
                {colRecords.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No items</p>
                ) : (
                  colRecords.map((rec) => (
                    <div
                      key={rec.id}
                      draggable={canMove}
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', rec.id)}
                      className={`bg-white border border-slate-200 rounded-md p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] ${
                        canMove ? 'cursor-grab active:cursor-grabbing' : ''
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900 font-mono truncate">
                        {String(rec[collection.displayField] ?? rec.id)}
                      </div>
                      <div className="mt-1.5 space-y-1">
                        {previewFields.map((pf) => {
                          const raw = rec[pf.name];
                          const valStr =
                            pf.type === 'relation'
                              ? resolveRelationLabel(workspace, collection.id, pf.name, raw)
                              : pf.type === 'currency'
                              ? (Number(raw) || 0).toLocaleString('en-US', {
                                  style: 'currency',
                                  currency: pf.currencyCode ?? 'USD',
                                })
                              : pf.type === 'number'
                              ? `$${(Number(raw) || 0).toLocaleString('en-US')}`
                              : pf.type === 'date'
                              ? String(raw ?? '—').slice(0, 10)
                              : pf.type === 'datetime'
                              ? String(raw ?? '—').replace('T', ' ').slice(0, 16)
                              : pf.type === 'binary' && raw && typeof raw === 'object' && 'fileName' in raw
                              ? (raw as BinaryObjectRef).fileName
                              : pf.type === 'boolean'
                              ? Boolean(raw)
                                ? 'Yes'
                                : 'No'
                              : String(raw ?? '—');
                          return (
                            <div
                              key={pf.name}
                              className="flex items-center justify-between text-xs gap-2"
                            >
                              <span className="text-slate-500 truncate">{pf.label}</span>
                              <span className="text-slate-800 font-medium tabular-nums truncate">
                                {valStr}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {canMove && (
                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                          <button
                            type="button"
                            disabled={colIdx === 0}
                            onClick={() => moveRecord(rec.id, columns[colIdx - 1])}
                            className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30 rounded"
                            title="Move left"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={colIdx === columns.length - 1}
                            onClick={() => moveRecord(rec.id, columns[colIdx + 1])}
                            className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30 rounded"
                            title="Move right"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
