import React, { useEffect, useState } from 'react';
import { BookmarkPlus, Plus, Trash2, X } from 'lucide-react';
import {
  BlockStyleConfig,
  CoreGridWorkspace,
  PageBlock,
} from '../../types/coregrid';
import { LightCodeEditor } from '../common/LightCodeEditor';
import {
  getWidgetMeta,
  resolveBlockWidgetType,
} from './widgetCatalog';
import { resolveBlockSpan24 } from './RuntimeWidgetRenderer';
import { AVAILABLE_ICON_NAMES } from './widgets/sharedWidgetTypes';

interface BlockConfigDrawerProps {
  block: PageBlock;
  workspace: CoreGridWorkspace;
  onSave: (updated: PageBlock) => void;
  onSaveAsReusable?: (block: PageBlock) => void;
  onClose: () => void;
  embedded?: boolean;
}

type InspectorTab = 'props' | 'data' | 'style';

export const BlockConfigDrawer: React.FC<BlockConfigDrawerProps> = ({
  block,
  workspace,
  onSave,
  onSaveAsReusable,
  onClose,
  embedded = false,
}) => {
  const [draft, setDraft] = useState<PageBlock>(block);
  const [activeTab, setActiveTab] = useState<InspectorTab>('props');

  useEffect(() => {
    setDraft(block);
  }, [block]);

  const widgetType = resolveBlockWidgetType(draft);
  const meta = getWidgetMeta(widgetType);
  const boundCollection = workspace.collections.find((c) => c.id === draft.collectionId);
  const numericFields =
    boundCollection?.fields.filter((f) => f.type === 'number' || f.type === 'currency') ?? [];
  const enumFields = boundCollection?.fields.filter((f) => f.type === 'enum') ?? [];

  const updateAndEmit = (updater: (prev: PageBlock) => PageBlock) => {
    setDraft((prev) => {
      const next = updater(prev);
      if (embedded) {
        onSave(next);
      }
      return next;
    });
  };

  const setProp = (key: string, val: unknown) => {
    updateAndEmit((prev) => ({
      ...prev,
      props: {
        ...(prev.props ?? {}),
        [key]: val,
      },
    }));
  };

  const setStyle = (patch: Partial<BlockStyleConfig>) => {
    updateAndEmit((prev) => ({
      ...prev,
      styleConfig: {
        ...(prev.styleConfig ?? {}),
        ...patch,
      },
    }));
  };

  const handleCollectionChange = (newCollectionId: string) => {
    const col = workspace.collections.find((c) => c.id === newCollectionId);
    const defaultFields = col?.fields.map((f) => f.name) ?? [];
    const firstEnum = col?.fields.find((f) => f.type === 'enum')?.name;
    const firstNum = col?.fields.find(
      (f) => f.type === 'number' || f.type === 'currency'
    )?.name;
    updateAndEmit((prev) => ({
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
    updateAndEmit((prev) => ({ ...prev, visibleFields: next }));
  };

  const p = draft.props ?? {};
  const sc = draft.styleConfig ?? {};
  const span24 = resolveBlockSpan24(draft);

  // Generic helper for comma/newline options lists
  const optionsArray = Array.isArray(p.options) ? (p.options as unknown[]) : [];
  const isStringOptions =
    optionsArray.length > 0 && typeof optionsArray[0] === 'string';

  const body = (
    <div className="flex flex-col h-full bg-white">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50 shrink-0">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-slate-900 truncate">
            {meta?.label ?? widgetType.toUpperCase()} Inspector
          </h3>
          <p className="text-[11px] font-mono text-slate-500 truncate">{draft.id}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onSaveAsReusable && (
            <button
              type="button"
              onClick={() => onSaveAsReusable(draft)}
              title="Save as Reusable Block"
              className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded"
            >
              <BookmarkPlus className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inspector Tabs */}
      <div className="flex border-b border-slate-200 px-3 bg-white shrink-0">
        {(
          [
            { id: 'props', label: 'Element' },
            { id: 'data', label: 'Data & Action' },
            { id: 'style', label: 'Style & CSS' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
              activeTab === t.id
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'props' && (
          <>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Element Title / Name
              </label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => updateAndEmit((prev) => ({ ...prev, title: e.target.value }))}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
            </div>

            {/* Widget-Specific Editors */}
            {widgetType === 'typography' && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Variant</label>
                  <select
                    value={String(p.variant ?? 'h3')}
                    onChange={(e) => setProp('variant', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="h1">Heading 1</option>
                    <option value="h2">Heading 2</option>
                    <option value="h3">Heading 3</option>
                    <option value="h4">Heading 4</option>
                    <option value="body">Paragraph / Body</option>
                    <option value="caption">Caption</option>
                    <option value="code">Code Block</option>
                    <option value="link">Hyperlink</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Main Text</label>
                  <textarea
                    rows={2}
                    value={String(p.text ?? '')}
                    onChange={(e) => setProp('text', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Subtext</label>
                  <input
                    type="text"
                    value={String(p.subText ?? '')}
                    onChange={(e) => setProp('subText', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(p.copyable)}
                      onChange={(e) => setProp('copyable', e.target.checked)}
                    />
                    <span>Copyable</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(p.editable)}
                      onChange={(e) => setProp('editable', e.target.checked)}
                    />
                    <span>Editable</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(p.ellipsis)}
                      onChange={(e) => setProp('ellipsis', e.target.checked)}
                    />
                    <span>Ellipsis</span>
                  </label>
                </div>
              </div>
            )}

            {(widgetType === 'button' || widgetType === 'float_button') && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {widgetType === 'float_button' ? 'Tooltip Label' : 'Button Label'}
                  </label>
                  <input
                    type="text"
                    value={String(
                      widgetType === 'float_button' ? p.tooltip ?? '' : p.text ?? ''
                    )}
                    onChange={(e) =>
                      setProp(widgetType === 'float_button' ? 'tooltip' : 'text', e.target.value)
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Variant</label>
                    <select
                      value={String(p.variant ?? 'primary')}
                      onChange={(e) => setProp('variant', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      <option value="primary">Primary</option>
                      <option value="default">Default</option>
                      <option value="dashed">Dashed</option>
                      <option value="text">Text / Ghost</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Icon</label>
                    <select
                      value={String(p.iconName ?? 'Zap')}
                      onChange={(e) => setProp('iconName', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      {AVAILABLE_ICON_NAMES.map((ic) => (
                        <option key={ic} value={ic}>
                          {ic}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {widgetType === 'icon' && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Icon</label>
                    <select
                      value={String(p.iconName ?? 'ShieldCheck')}
                      onChange={(e) => setProp('iconName', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      {AVAILABLE_ICON_NAMES.map((ic) => (
                        <option key={ic} value={ic}>
                          {ic}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Size ({Number(p.size ?? 28)}px)
                    </label>
                    <input
                      type="range"
                      min={14}
                      max={64}
                      value={Number(p.size ?? 28)}
                      onChange={(e) => setProp('size', Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Color</label>
                    <input
                      type="color"
                      value={String(p.color ?? '#2563eb')}
                      onChange={(e) => setProp('color', e.target.value)}
                      className="w-full h-8 rounded border border-slate-200 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Label</label>
                    <input
                      type="text"
                      value={String(p.label ?? '')}
                      onChange={(e) => setProp('label', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              </div>
            )}

            {widgetType === 'chart' && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Chart Type
                  </label>
                  <select
                    value={String(p.chartType ?? 'bar')}
                    onChange={(e) => setProp('chartType', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="bar">Bar Chart</option>
                    <option value="line">Line Chart</option>
                    <option value="area">Area Chart</option>
                    <option value="pie">Pie Chart</option>
                    <option value="donut">Donut Chart</option>
                  </select>
                </div>
                {boundCollection && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Group By Field
                      </label>
                      <select
                        value={String(p.groupField ?? '')}
                        onChange={(e) => setProp('groupField', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      >
                        <option value="">Demo Series</option>
                        {boundCollection.fields.map((f) => (
                          <option key={f.name} value={f.name}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Value Field (Optional)
                      </label>
                      <select
                        value={String(p.valueField ?? '')}
                        onChange={(e) => setProp('valueField', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      >
                        <option value="">Count Records</option>
                        {numericFields.map((nf) => (
                          <option key={nf.name} value={nf.name}>
                            Sum {nf.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            )}

            {widgetType === 'gauge' && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Value</label>
                    <input
                      type="number"
                      value={Number(p.value ?? 78)}
                      onChange={(e) => setProp('value', Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Min</label>
                    <input
                      type="number"
                      value={Number(p.min ?? 0)}
                      onChange={(e) => setProp('min', Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Max</label>
                    <input
                      type="number"
                      value={Number(p.max ?? 100)}
                      onChange={(e) => setProp('max', Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Unit</label>
                    <input
                      type="text"
                      value={String(p.unit ?? '%')}
                      onChange={(e) => setProp('unit', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Caption</label>
                    <input
                      type="text"
                      value={String(p.label ?? '')}
                      onChange={(e) => setProp('label', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              </div>
            )}

            {widgetType === 'tabs' && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Tabs</label>
                  <button
                    type="button"
                    onClick={() => {
                      const current = Array.isArray(p.tabs)
                        ? (p.tabs as { key: string; label: string }[])
                        : [];
                      const key = `tab_${Date.now().toString(36)}`;
                      setProp('tabs', [...current, { key, label: `Tab ${current.length + 1}` }]);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:underline"
                  >
                    <Plus className="w-3 h-3" />
                    Add Tab
                  </button>
                </div>
                {(Array.isArray(p.tabs) ? (p.tabs as { key: string; label: string }[]) : []).map(
                  (tab, idx, arr) => (
                    <div key={tab.key} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={tab.label}
                        onChange={(e) => {
                          const next = arr.map((t, i) =>
                            i === idx ? { ...t, label: e.target.value } : t
                          );
                          setProp('tabs', next);
                        }}
                        className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded"
                      />
                      {arr.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setProp('tabs', arr.filter((_, i) => i !== idx))}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )
                )}
              </div>
            )}

            {widgetType === 'flex' && (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Direction</label>
                  <select
                    value={String(p.direction ?? 'row')}
                    onChange={(e) => setProp('direction', e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="row">Row (Horizontal)</option>
                    <option value="column">Column (Vertical)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Justify</label>
                  <select
                    value={String(p.justify ?? 'between')}
                    onChange={(e) => setProp('justify', e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="start">Start</option>
                    <option value="center">Center</option>
                    <option value="between">Space Between</option>
                    <option value="end">End</option>
                  </select>
                </div>
              </div>
            )}

            {widgetType === 'masonry' && (
              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Columns ({Number(p.columns ?? 3)})
                </label>
                <input
                  type="range"
                  min={2}
                  max={4}
                  value={Number(p.columns ?? 3)}
                  onChange={(e) => setProp('columns', Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
            )}

            {widgetType === 'qrcode' && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block text-xs font-medium text-slate-600">QR Payload Value</label>
                <input
                  type="text"
                  value={String(p.value ?? '')}
                  onChange={(e) => setProp('value', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                />
              </div>
            )}

            {(widgetType === 'alert' || widgetType === 'result' || widgetType === 'progress') && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                {widgetType === 'alert' && (
                  <>
                    <select
                      value={String(p.severity ?? 'info')}
                      onChange={(e) => setProp('severity', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      <option value="info">Info</option>
                      <option value="success">Success</option>
                      <option value="warning">Warning</option>
                      <option value="error">Error</option>
                    </select>
                    <input
                      type="text"
                      value={String(p.message ?? '')}
                      onChange={(e) => setProp('message', e.target.value)}
                      placeholder="Alert headline"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                    <textarea
                      rows={2}
                      value={String(p.description ?? '')}
                      onChange={(e) => setProp('description', e.target.value)}
                      placeholder="Alert description"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                  </>
                )}
                {widgetType === 'result' && (
                  <>
                    <select
                      value={String(p.status ?? 'success')}
                      onChange={(e) => setProp('status', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      <option value="success">Success</option>
                      <option value="info">Info</option>
                      <option value="warning">Warning</option>
                      <option value="error">Error</option>
                      <option value="403">403 Forbidden</option>
                      <option value="404">404 Not Found</option>
                      <option value="500">500 Server Error</option>
                    </select>
                    <input
                      type="text"
                      value={String(p.heading ?? '')}
                      onChange={(e) => setProp('heading', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                  </>
                )}
                {widgetType === 'progress' && (
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={String(p.variant ?? 'line')}
                      onChange={(e) => setProp('variant', e.target.value)}
                      className="px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      <option value="line">Line</option>
                      <option value="circle">Circle</option>
                      <option value="dashboard">Dashboard</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={Number(p.percent ?? 70)}
                      onChange={(e) => setProp('percent', Number(e.target.value))}
                      className="px-2 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Common label / placeholder / string-options editor for Data Entry widgets */}
            {typeof p.label === 'string' && widgetType !== 'icon' && widgetType !== 'gauge' && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <label className="block text-xs font-medium text-slate-600">Field Label</label>
                <input
                  type="text"
                  value={String(p.label ?? '')}
                  onChange={(e) => setProp('label', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                />
                {typeof p.placeholder === 'string' && (
                  <>
                    <label className="block text-xs font-medium text-slate-600">Placeholder</label>
                    <input
                      type="text"
                      value={String(p.placeholder ?? '')}
                      onChange={(e) => setProp('placeholder', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                  </>
                )}
                {widgetType === 'input' && (
                  <>
                    <label className="block text-xs font-medium text-slate-600">Input Mode</label>
                    <select
                      value={String(p.inputMode ?? 'text')}
                      onChange={(e) => setProp('inputMode', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      <option value="text">Text</option>
                      <option value="password">Password</option>
                      <option value="search">Search</option>
                      <option value="otp">OTP Code</option>
                      <option value="textarea">TextArea</option>
                    </select>
                  </>
                )}
              </div>
            )}

            {isStringOptions && (
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <label className="block text-xs font-medium text-slate-600">
                  Options (one per line)
                </label>
                <textarea
                  rows={4}
                  value={(optionsArray as string[]).join('\n')}
                  onChange={(e) =>
                    setProp(
                      'options',
                      e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean)
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                />
              </div>
            )}
          </>
        )}

        {activeTab === 'data' && (
          <>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Bind to Collection (Optional)
              </label>
              <select
                value={draft.collectionId}
                onChange={(e) => handleCollectionChange(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600"
              >
                <option value="">Unbound / Static Demo Data</option>
                {workspace.collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.id})
                  </option>
                ))}
              </select>
            </div>

            {(widgetType === 'button' || widgetType === 'float_button') && (
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-semibold text-slate-800">Click Action Trigger</h4>
                <select
                  value={String(p.actionType ?? 'show_message')}
                  onChange={(e) => setProp('actionType', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="show_message">Show Message Toast</option>
                  <option value="show_notification">Push Corner Notification</option>
                  <option value="navigate_page">Navigate to Runtime Page</option>
                  <option value="trigger_flow">Trigger Flow Engine Workflow</option>
                </select>
                {String(p.actionType ?? '') === 'navigate_page' ? (
                  <select
                    value={String(p.actionPayload ?? '')}
                    onChange={(e) => setProp('actionPayload', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="">Select destination page...</option>
                    {workspace.pages.map((pg) => (
                      <option key={pg.id} value={pg.id}>
                        {pg.title}
                      </option>
                    ))}
                  </select>
                ) : String(p.actionType ?? '') === 'trigger_flow' ? (
                  <select
                    value={String(p.actionPayload ?? '')}
                    onChange={(e) => setProp('actionPayload', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="">Select Flow Engine workflow...</option>
                    {workspace.flows.map((fl) => (
                      <option key={fl.id} value={fl.id}>
                        {fl.name} ({fl.triggerEvent})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={String(p.actionPayload ?? '')}
                    onChange={(e) => setProp('actionPayload', e.target.value)}
                    placeholder="Toast / Notification text..."
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                )}
              </div>
            )}

            {draft.type === 'kpi' && boundCollection && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-semibold text-slate-800">KPI Aggregation</h4>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={draft.kpiConfig?.aggregation ?? 'count'}
                    onChange={(e) =>
                      updateAndEmit((prev) => ({
                        ...prev,
                        kpiConfig: {
                          ...prev.kpiConfig,
                          aggregation: e.target.value as 'count' | 'sum' | 'avg',
                        },
                      }))
                    }
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="count">COUNT</option>
                    <option value="sum">SUM</option>
                    <option value="avg">AVG</option>
                  </select>
                  <select
                    value={draft.kpiConfig?.format ?? 'number'}
                    onChange={(e) =>
                      updateAndEmit((prev) => ({
                        ...prev,
                        kpiConfig: {
                          aggregation: prev.kpiConfig?.aggregation ?? 'count',
                          ...prev.kpiConfig,
                          format: e.target.value as 'number' | 'currency',
                        },
                      }))
                    }
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="number">Number</option>
                    <option value="currency">Currency ($)</option>
                  </select>
                </div>
                {(draft.kpiConfig?.aggregation === 'sum' ||
                  draft.kpiConfig?.aggregation === 'avg') && (
                  <select
                    value={draft.kpiConfig?.field ?? ''}
                    onChange={(e) =>
                      updateAndEmit((prev) => ({
                        ...prev,
                        kpiConfig: {
                          aggregation: prev.kpiConfig?.aggregation ?? 'sum',
                          ...prev.kpiConfig,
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
                )}
              </div>
            )}

            {draft.type === 'kanban' && boundCollection && (
              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Group Columns By (Enum Field)
                </label>
                <select
                  value={draft.kanbanGroupField ?? ''}
                  onChange={(e) =>
                    updateAndEmit((prev) => ({ ...prev, kanbanGroupField: e.target.value }))
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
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

            {(draft.type === 'table' || draft.type === 'form' || draft.type === 'kanban') &&
              boundCollection && (
                <div className="pt-2 border-t border-slate-100">
                  <label className="block text-xs font-medium text-slate-700 mb-2">
                    Visible Fields
                  </label>
                  <div className="space-y-1 max-h-44 overflow-y-auto border border-slate-200 rounded-md p-2 bg-slate-50">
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
                          <span className="font-mono text-[10px] text-slate-400">
                            {field.type}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
          </>
        )}

        {activeTab === 'style' && (
          <>
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label className="font-medium text-slate-700">24-Column Grid Span</label>
                <span className="font-mono font-semibold text-blue-600 tabular-nums">
                  {span24} / 24
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={24}
                value={span24}
                onChange={(e) => {
                  const s24 = Number(e.target.value);
                  const legacy: 1 | 2 | 3 | 4 =
                    s24 <= 6 ? 1 : s24 <= 12 ? 2 : s24 <= 18 ? 3 : 4;
                  updateAndEmit((prev) => ({ ...prev, span24: s24, colSpan: legacy }));
                }}
                className="w-full accent-blue-600"
              />
              <div className="grid grid-cols-6 gap-1 mt-1.5">
                {[4, 6, 8, 12, 16, 24].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      const legacy: 1 | 2 | 3 | 4 =
                        preset <= 6 ? 1 : preset <= 12 ? 2 : preset <= 18 ? 3 : 4;
                      updateAndEmit((prev) => ({
                        ...prev,
                        span24: preset,
                        colSpan: legacy,
                      }));
                    }}
                    className={`py-1 text-[11px] font-mono rounded border ${
                      span24 === preset
                        ? 'bg-blue-50 border-blue-600 text-blue-700 font-semibold'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Background
                </label>
                <div className="flex items-center gap-1.5 border border-slate-200 rounded px-2 py-1">
                  <input
                    type="color"
                    value={sc.backgroundColor || '#ffffff'}
                    onChange={(e) => setStyle({ backgroundColor: e.target.value })}
                    className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
                  />
                  <input
                    type="text"
                    value={sc.backgroundColor ?? ''}
                    placeholder="inherit"
                    onChange={(e) => setStyle({ backgroundColor: e.target.value || undefined })}
                    className="flex-1 min-w-0 text-[11px] font-mono focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Text Color
                </label>
                <div className="flex items-center gap-1.5 border border-slate-200 rounded px-2 py-1">
                  <input
                    type="color"
                    value={sc.textColor || '#0f172a'}
                    onChange={(e) => setStyle({ textColor: e.target.value })}
                    className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
                  />
                  <input
                    type="text"
                    value={sc.textColor ?? ''}
                    placeholder="inherit"
                    onChange={(e) => setStyle({ textColor: e.target.value || undefined })}
                    className="flex-1 min-w-0 text-[11px] font-mono focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Padding
                </label>
                <input
                  type="text"
                  value={sc.padding ?? ''}
                  placeholder="e.g. 12px"
                  onChange={(e) => setStyle({ padding: e.target.value || undefined })}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Border Radius
                </label>
                <input
                  type="text"
                  value={sc.borderRadius ?? ''}
                  placeholder="e.g. 12px"
                  onChange={(e) => setStyle({ borderRadius: e.target.value || undefined })}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Shadow</label>
                <select
                  value={sc.shadow ?? 'none'}
                  onChange={(e) =>
                    setStyle({ shadow: e.target.value as BlockStyleConfig['shadow'] })
                  }
                  className="w-full px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                >
                  <option value="none">None</option>
                  <option value="sm">Small</option>
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Text Align
                </label>
                <select
                  value={sc.textAlign ?? 'left'}
                  onChange={(e) =>
                    setStyle({ textAlign: e.target.value as BlockStyleConfig['textAlign'] })
                  }
                  className="w-full px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <LightCodeEditor
                label="Element Custom CSS (Inline Declarations or Rules)"
                language="css"
                value={draft.customCss ?? ''}
                onChange={(nextCss) =>
                  updateAndEmit((prev) => ({ ...prev, customCss: nextCss }))
                }
                heightClass="h-[130px]"
                placeholder={`border-left: 3px solid #2563eb;\nbackground-color: #f8fafc;`}
              />
            </div>
          </>
        )}
      </div>

      {!embedded && (
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
          >
            Apply Changes
          </button>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return body;
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/30 flex justify-end">
      <div className="w-full max-w-md h-full border-l border-slate-200 shadow-2xl">{body}</div>
    </div>
  );
};
