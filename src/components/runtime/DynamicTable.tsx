import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  FileDown,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteCollectionRecord,
  filterRecordsByACL,
  getEffectiveACL,
  resolveRelationLabel,
} from '../../engine/coreEngine';
import { downloadAuthenticatedBinary } from '../../lib/authClient';
import {
  ActorContext,
  BinaryObjectRef,
  CoreGridRecord,
  CoreGridWorkspace,
  PageBlock,
  RoleId,
} from '../../types/coregrid';
import { DynamicForm } from './DynamicForm';

interface DynamicTableProps {
  block: PageBlock;
  workspace: CoreGridWorkspace;
  role: RoleId;
  actor?: ActorContext;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
}

function getStatusClasses(value: string): string {
  const v = value.toLowerCase();
  if (v === 'approved' || v === 'true' || v === 'strategic' || v === 'success') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (v === 'pending' || v === 'preferred') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  if (v === 'rejected' || v === 'failed' || v === 'false') {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

export const DynamicTable: React.FC<DynamicTableProps> = ({
  block,
  workspace,
  role,
  actor,
  onUpdateWorkspace,
}) => {
  const collection = workspace.collections.find((c) => c.id === block.collectionId);
  const aclActor = actor ?? role;
  const actorLabel = actor?.employeeName ? `${actor.employeeName} (${role})` : role;
  const acl = getEffectiveACL(workspace, aclActor, block.collectionId);

  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingRecord, setEditingRecord] = useState<CoreGridRecord | null>(null);

  const visibleFields = useMemo(() => {
    if (!collection) return [];
    const base =
      block.visibleFields && block.visibleFields.length > 0
        ? collection.fields.filter((f) => block.visibleFields!.includes(f.name))
        : collection.fields;
    return base.filter((f) => !acl.hiddenFields.includes(f.name));
  }, [collection, block.visibleFields, acl.hiddenFields]);

  const rows = useMemo(() => {
    if (!collection || !acl.canRead) return [];
    let filtered = filterRecordsByACL(workspace, aclActor, collection.id);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((rec) =>
        visibleFields.some((f) => {
          const rawVal = rec[f.name];
          const rendered =
            f.type === 'relation'
              ? resolveRelationLabel(workspace, collection.id, f.name, rawVal)
              : f.type === 'binary' && rawVal && typeof rawVal === 'object' && 'fileName' in rawVal
              ? String((rawVal as BinaryObjectRef).fileName)
              : String(rawVal ?? '');
          return rendered.toLowerCase().includes(q);
        })
      );
    }
    if (sortField) {
      const sortMeta = collection.fields.find((f) => f.name === sortField);
      filtered = [...filtered].sort((a, b) => {
        const va = a[sortField];
        const vb = b[sortField];
        if (
          sortMeta?.type === 'number' ||
          sortMeta?.type === 'currency' ||
          (typeof va === 'number' && typeof vb === 'number')
        ) {
          const na = Number(va) || 0;
          const nb = Number(vb) || 0;
          return sortAsc ? na - nb : nb - na;
        }
        return sortAsc
          ? String(va ?? '').localeCompare(String(vb ?? ''))
          : String(vb ?? '').localeCompare(String(va ?? ''));
      });
    }
    return filtered;
  }, [collection, acl.canRead, workspace, aclActor, search, visibleFields, sortField, sortAsc]);

  if (!collection) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-500">
        Collection <span className="font-mono">{block.collectionId}</span> not found. Configure this
        block in UI Design Mode.
      </div>
    );
  }

  if (!acl.canRead) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{block.title}</h3>
          <p className="text-xs text-slate-500 mt-1">
            Access denied: <strong>{actorLabel}</strong> cannot read{' '}
            <span className="font-mono">{collection.id}</span>.
          </p>
        </div>
        <Lock className="w-5 h-5 text-slate-400" />
      </div>
    );
  }

  const toggleSort = (fieldName: string) => {
    if (sortField === fieldName) {
      setSortAsc((p) => !p);
    } else {
      setSortField(fieldName);
      setSortAsc(true);
    }
  };

  const handleExportCsv = () => {
    const headers = visibleFields.map((f) => f.label);
    const csvRows = [headers.join(',')];
    for (const row of rows) {
      const cells = visibleFields.map((f) => {
        const raw = row[f.name];
        const val =
          f.type === 'relation'
            ? resolveRelationLabel(workspace, collection.id, f.name, raw)
            : f.type === 'binary' && raw && typeof raw === 'object' && 'fileName' in raw
            ? `${(raw as BinaryObjectRef).fileName} (${(raw as BinaryObjectRef).objectKey})`
            : f.type === 'json' && typeof raw === 'object' && raw !== null
            ? JSON.stringify(raw)
            : String(raw ?? '');
        return `"${val.replace(/"/g, '""')}"`;
      });
      csvRows.push(cells.join(','));
    }
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${collection.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Header Toolbar */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h3 className="text-base font-semibold text-slate-900 truncate">{block.title}</h3>
          <span className="text-xs text-slate-500 font-mono bg-slate-100 px-2 py-0.5 rounded border border-slate-200 whitespace-nowrap">
            {collection.id}
          </span>
          {acl.rowFilter !== 'all' && (
            <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded whitespace-nowrap">
              Filter: {acl.rowFilter}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search records..."
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:bg-white focus:border-blue-500 w-44 sm:w-56"
            />
          </div>

          {rows.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              title="Export visible records to CSV"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
          )}

          {block.showCreateButton !== false && acl.canCreate && (
            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setModalMode('create');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              New Record
            </button>
          )}
        </div>
      </div>

      {/* Table Content */}
      {rows.length === 0 ? (
        <div className="py-12 px-6 text-center">
          <p className="text-sm font-medium text-slate-700">No matching records</p>
          <p className="text-xs text-slate-500 mt-1">
            {search
              ? 'Try clearing your search filter.'
              : `Create your first ${collection.name} record to populate this table.`}
          </p>
          {acl.canCreate && !search && (
            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setModalMode('create');
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5" />
              Add First Record
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                {visibleFields.map((field) => (
                  <th
                    key={field.name}
                    className={`py-2.5 px-4 text-xs font-semibold text-slate-600 whitespace-nowrap ${
                      field.type === 'number' || field.type === 'currency'
                        ? 'text-right'
                        : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(field.name)}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>{field.label}</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </button>
                  </th>
                ))}
                {(acl.canUpdate || acl.canDelete) && (
                  <th className="py-2.5 px-4 text-xs font-semibold text-slate-600 text-right whitespace-nowrap">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                  {visibleFields.map((field) => {
                    const raw = row[field.name];
                    if (field.type === 'relation') {
                      const label = resolveRelationLabel(workspace, collection.id, field.name, raw);
                      return (
                        <td
                          key={field.name}
                          className="py-2.5 px-4 text-sm text-slate-800 whitespace-nowrap"
                        >
                          {label}
                        </td>
                      );
                    }
                    if (field.type === 'currency') {
                      const num = Number(raw) || 0;
                      const code = field.currencyCode ?? 'USD';
                      return (
                        <td
                          key={field.name}
                          className="py-2.5 px-4 text-sm text-slate-900 text-right font-mono tabular-nums whitespace-nowrap"
                        >
                          {num.toLocaleString('en-US', {
                            style: 'currency',
                            currency: code,
                            maximumFractionDigits: code === 'JPY' || code === 'IDR' ? 0 : 2,
                          })}
                        </td>
                      );
                    }
                    if (field.type === 'number') {
                      const num = Number(raw) || 0;
                      const isCurrencyLike =
                        field.name.includes('amount') ||
                        field.name.includes('price') ||
                        field.name.includes('total');
                      return (
                        <td
                          key={field.name}
                          className="py-2.5 px-4 text-sm text-slate-900 text-right font-mono tabular-nums whitespace-nowrap"
                        >
                          {isCurrencyLike
                            ? `$${num.toLocaleString('en-US')}`
                            : num.toLocaleString('en-US')}
                        </td>
                      );
                    }
                    if (field.type === 'date') {
                      return (
                        <td
                          key={field.name}
                          className="py-2.5 px-4 text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap"
                        >
                          {raw ? String(raw).slice(0, 10) : '—'}
                        </td>
                      );
                    }
                    if (field.type === 'datetime') {
                      const str = raw ? String(raw) : '';
                      const parsed = str ? new Date(str) : null;
                      const formatted =
                        parsed && !Number.isNaN(parsed.getTime())
                          ? `${parsed.toISOString().slice(0, 10)} ${parsed
                              .toTimeString()
                              .slice(0, 5)}`
                          : str || '—';
                      return (
                        <td
                          key={field.name}
                          className="py-2.5 px-4 text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap"
                        >
                          {formatted}
                        </td>
                      );
                    }
                    if (field.type === 'boolean') {
                      const boolVal = Boolean(raw);
                      return (
                        <td key={field.name} className="py-2.5 px-4 text-xs whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded border font-medium ${getStatusClasses(
                              String(boolVal)
                            )}`}
                          >
                            {boolVal ? 'Yes' : 'No'}
                          </span>
                        </td>
                      );
                    }
                    if (field.type === 'url' && raw) {
                      const href = String(raw);
                      return (
                        <td
                          key={field.name}
                          className="py-2.5 px-4 text-xs text-blue-600 max-w-[220px] truncate"
                        >
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline font-mono"
                          >
                            {href}
                          </a>
                        </td>
                      );
                    }
                    if (field.type === 'email' && raw) {
                      return (
                        <td
                          key={field.name}
                          className="py-2.5 px-4 text-xs font-mono text-slate-700 whitespace-nowrap"
                        >
                          {String(raw)}
                        </td>
                      );
                    }
                    if (field.type === 'binary') {
                      const bin =
                        raw && typeof raw === 'object' && 'objectKey' in (raw as Record<string, unknown>)
                          ? (raw as BinaryObjectRef)
                          : null;
                      return (
                        <td key={field.name} className="py-2.5 px-4 text-xs whitespace-nowrap">
                          {bin ? (
                            <button
                              type="button"
                              onClick={() =>
                                void downloadAuthenticatedBinary(
                                  bin.url || bin.objectKey,
                                  bin.fileName
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-cyan-200 bg-cyan-50 text-cyan-800 hover:bg-cyan-100 font-medium max-w-[200px]"
                              title={`${bin.fileName} (${bin.sizeBytes} bytes)`}
                            >
                              <FileDown className="w-3 h-3 shrink-0" />
                              <span className="truncate">{bin.fileName}</span>
                            </button>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      );
                    }
                    if (field.type === 'json') {
                      const jsonStr =
                        typeof raw === 'object' && raw !== null
                          ? JSON.stringify(raw)
                          : String(raw ?? '—');
                      return (
                        <td
                          key={field.name}
                          className="py-2.5 px-4 text-xs font-mono text-slate-600 max-w-[220px] truncate"
                          title={jsonStr}
                        >
                          {jsonStr}
                        </td>
                      );
                    }
                    if (
                      field.type === 'enum' &&
                      (field.name === 'status' || field.name === 'tier')
                    ) {
                      const strVal = String(raw ?? '');
                      return (
                        <td key={field.name} className="py-2.5 px-4 text-xs whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded border font-medium ${getStatusClasses(
                              strVal
                            )}`}
                          >
                            {strVal}
                          </span>
                        </td>
                      );
                    }
                    return (
                      <td
                        key={field.name}
                        className={`py-2.5 px-4 text-sm text-slate-800 ${
                          field.name === collection.displayField || field.name.includes('id')
                            ? 'font-mono text-xs font-medium text-slate-900 whitespace-nowrap'
                            : 'max-w-xs truncate'
                        }`}
                      >
                        {raw === undefined || raw === null || raw === '' ? '—' : String(raw)}
                      </td>
                    );
                  })}

                  {(acl.canUpdate || acl.canDelete) && (
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {acl.canUpdate && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRecord(row);
                              setModalMode('edit');
                            }}
                            title="Edit record"
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {acl.canDelete && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateWorkspace(
                                deleteCollectionRecord(workspace, collection.id, row.id, role)
                              )
                            }
                            title="Delete record"
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <span className="text-sm font-semibold text-slate-900">
                {modalMode === 'edit' ? `Edit ${collection.name}` : `New ${collection.name}`}
              </span>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4">
              <DynamicForm
                collectionId={collection.id}
                workspace={workspace}
                role={role}
                actor={actor}
                initialRecord={modalMode === 'edit' ? editingRecord : null}
                onUpdateWorkspace={onUpdateWorkspace}
                onSuccess={() => setModalMode(null)}
                onCancel={() => setModalMode(null)}
                titleOverride={
                  modalMode === 'edit'
                    ? `Update ${String(editingRecord?.[collection.displayField] ?? 'Record')}`
                    : `Create ${collection.name} Record`
                }
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
