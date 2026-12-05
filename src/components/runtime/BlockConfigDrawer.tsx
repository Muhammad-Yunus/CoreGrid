import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BlockType, CoreGridWorkspace, PageBlock } from '../../types/coregrid';

interface BlockConfigDrawerProps {
  block: PageBlock;
  workspace: CoreGridWorkspace;
  onSave: (updated: PageBlock) => void;
  onClose: () => void;
}

const BLOCK_TYPE_LABELS: Record<BlockType, string> = {
  kpi: 'KPI Metric',
  table: 'Dynamic Data Table',
  form: 'Dynamic Form',
  kanban: 'Kanban Board',
};

export const BlockConfigDrawer: React.FC<BlockConfigDrawerProps> = ({
  block,
  workspace,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<PageBlock>(block);

  useEffect(() => {
    setDraft(block);
  }, [block]);

  const boundCollection = workspace.collections.find((c) => c.id === draft.collectionId);
  const numericFields =
    boundCollection?.fields.filter((f) => f.type === 'number' || f.type === 'currency') ?? [];
  const enumFields = boundCollection?.fields.filter((f) => f.type === 'enum') ?? [];

  const handleCollectionChange = (newCollectionId: string) => {
    const col = workspace.collections.find((c) => c.id === newCollectionId);
    const defaultFields = col?.fields.map((f) => f.name) ?? [];
    const firstEnum = col?.fields.find((f) => f.type === 'enum')?.name;
    const firstNum = col?.fields.find(
      (f) => f.type === 'number' || f.type === 'currency'
    )?.name;
    setDraft((prev) => ({
      ...prev,
      collectionId: newCollectionId,
      visibleFields: defaultFields,
      kanbanGroupField: firstEnum,
      kpiConfig:
        prev.type === 'kpi'
          ? {
              aggregation: prev.kpiConfig?.aggregation ?? 'count',
              field: firstNum,
              format: prev.kpiConfig?.format ?? 'number',
            }
          : prev.kpiConfig,
    }));
  };

  const toggleVisibleField = (fieldName: string) => {
    const current =
      draft.visibleFields && draft.visibleFields.length > 0
        ? draft.visibleFields
        : boundCollection?.fields.map((f) => f.name) ?? [];
    const exists = current.includes(fieldName);
    const next = exists ? current.filter((n) => n !== fieldName) : [...current, fieldName];
    setDraft((prev) => ({ ...prev, visibleFields: next }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/30 flex justify-end">
      <div className="bg-white w-full max-w-md h-full border-l border-slate-200 shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Configure Block</h3>
            <p className="text-xs text-slate-500 mt-0.5">{BLOCK_TYPE_LABELS[draft.type]}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Block Title</label>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Bound Collection
            </label>
            <select
              value={draft.collectionId}
              onChange={(e) => handleCollectionChange(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600"
            >
              <option value="">Select collection...</option>
              {workspace.collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Grid Width (Columns)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 4] as const).map((span) => (
                <button
                  key={span}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, colSpan: span }))}
                  className={`py-2 text-xs font-medium rounded-md border transition-colors ${
                    (draft.colSpan ?? 4) === span
                      ? 'bg-blue-50 border-blue-600 text-blue-700'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {span === 1 ? '1/4 Width' : span === 2 ? '1/2 Width' : 'Full Width'}
                </button>
              ))}
            </div>
          </div>

          {draft.type === 'kpi' && boundCollection && (
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-semibold text-slate-800">KPI Aggregation</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Operation
                  </label>
                  <select
                    value={draft.kpiConfig?.aggregation ?? 'count'}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        kpiConfig: {
                          ...p.kpiConfig,
                          aggregation: e.target.value as 'count' | 'sum' | 'avg',
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="count">COUNT</option>
                    <option value="sum">SUM</option>
                    <option value="avg">AVG</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Format</label>
                  <select
                    value={draft.kpiConfig?.format ?? 'number'}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        kpiConfig: {
                          aggregation: p.kpiConfig?.aggregation ?? 'count',
                          ...p.kpiConfig,
                          format: e.target.value as 'number' | 'currency',
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="number">Number</option>
                    <option value="currency">Currency ($)</option>
                  </select>
                </div>
              </div>

              {(draft.kpiConfig?.aggregation === 'sum' ||
                draft.kpiConfig?.aggregation === 'avg') && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Numeric Target Field
                  </label>
                  <select
                    value={draft.kpiConfig?.field ?? ''}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        kpiConfig: {
                          aggregation: p.kpiConfig?.aggregation ?? 'sum',
                          ...p.kpiConfig,
                          field: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="">Select numeric field...</option>
                    {numericFields.map((nf) => (
                      <option key={nf.name} value={nf.name}>
                        {nf.label} ({nf.name})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Filter Field (Optional)
                  </label>
                  <select
                    value={draft.kpiConfig?.filterField ?? ''}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        kpiConfig: {
                          aggregation: p.kpiConfig?.aggregation ?? 'count',
                          ...p.kpiConfig,
                          filterField: e.target.value || undefined,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="">None</option>
                    {boundCollection.fields.map((f) => (
                      <option key={f.name} value={f.name}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Filter Value
                  </label>
                  <input
                    type="text"
                    value={draft.kpiConfig?.filterValue ?? ''}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        kpiConfig: {
                          aggregation: p.kpiConfig?.aggregation ?? 'count',
                          ...p.kpiConfig,
                          filterValue: e.target.value,
                        },
                      }))
                    }
                    placeholder="e.g. Pending"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </div>
          )}

          {draft.type === 'kanban' && boundCollection && (
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Group Columns By (Enum Field)
              </label>
              <select
                value={draft.kanbanGroupField ?? ''}
                onChange={(e) => setDraft((p) => ({ ...p, kanbanGroupField: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                {enumFields.length === 0 && <option value="">No enum fields available</option>}
                {enumFields.map((ef) => (
                  <option key={ef.name} value={ef.name}>
                    {ef.label} ({ef.name})
                  </option>
                ))}
              </select>
            </div>
          )}

          {draft.type !== 'kpi' && boundCollection && (
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Visible Fields
              </label>
              <div className="space-y-1.5 max-h-48 overflow-y-auto border border-slate-200 rounded-md p-2.5 bg-slate-50">
                {boundCollection.fields.map((field) => {
                  const activeList =
                    draft.visibleFields && draft.visibleFields.length > 0
                      ? draft.visibleFields
                      : boundCollection.fields.map((f) => f.name);
                  const checked = activeList.includes(field.name);
                  return (
                    <label
                      key={field.name}
                      className="flex items-center justify-between text-xs py-1 px-1.5 rounded hover:bg-white cursor-pointer"
                    >
                      <span className="flex items-center gap-2 text-slate-700">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleVisibleField(field.name)}
                          className="rounded border-slate-300 text-blue-600"
                        />
                        <span>{field.label}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{field.type}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
          >
            Apply Configuration
          </button>
        </div>
      </div>
    </div>
  );
};
