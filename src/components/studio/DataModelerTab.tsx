import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Clock,
  Copy,
  Database,
  DollarSign,
  FileCode2,
  FileUp,
  Hash,
  Link2,
  List,
  Mail,
  Network,
  Pencil,
  Plus,
  ToggleLeft,
  Trash2,
  Type,
  AlignLeft,
  Globe,
  X,
} from 'lucide-react';
import { ErdViewer } from './ErdViewer';
import {
  evaluateExpression,
  EXPRESSION_PRESETS,
  hasExpressionTokens,
} from '../../engine/coreEngine';
import {
  CollectionField,
  CollectionSchema,
  CoreGridWorkspace,
  FieldType,
  RoleId,
} from '../../types/coregrid';
import { DynamicTable } from '../runtime/DynamicTable';

interface DataModelerTabProps {
  workspace: CoreGridWorkspace;
  role: RoleId;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
}

const FIELD_TYPE_META: Array<{
  type: FieldType;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeClass: string;
}> = [
  { type: 'string', label: 'string (Short Text)', group: 'Text', icon: Type, badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
  { type: 'text', label: 'text (Long Text)', group: 'Text', icon: AlignLeft, badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
  { type: 'email', label: 'email', group: 'Text', icon: Mail, badgeClass: 'bg-sky-50 text-sky-700 border-sky-200' },
  { type: 'url', label: 'url', group: 'Text', icon: Globe, badgeClass: 'bg-sky-50 text-sky-700 border-sky-200' },
  { type: 'number', label: 'number', group: 'Numeric', icon: Hash, badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { type: 'currency', label: 'currency', group: 'Numeric', icon: DollarSign, badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { type: 'date', label: 'date (YYYY-MM-DD)', group: 'Date & Time', icon: Calendar, badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  { type: 'datetime', label: 'datetime (Timestamp)', group: 'Date & Time', icon: Clock, badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  { type: 'boolean', label: 'boolean (True/False)', group: 'Logic', icon: ToggleLeft, badgeClass: 'bg-violet-50 text-violet-700 border-violet-200' },
  { type: 'enum', label: 'enum (Options)', group: 'Logic', icon: List, badgeClass: 'bg-purple-50 text-purple-700 border-purple-200' },
  { type: 'json', label: 'json (Structured)', group: 'Data', icon: FileCode2, badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-200' },
  { type: 'relation', label: 'relation (Foreign Key)', group: 'Data', icon: Link2, badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  { type: 'binary', label: 'binary (RustFS File)', group: 'Data', icon: FileUp, badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
];

function getFieldMeta(type: FieldType) {
  return (
    FIELD_TYPE_META.find((m) => m.type === type) ?? FIELD_TYPE_META[0]
  );
}

function normalizeDefaultForStorage(
  type: FieldType,
  rawDefault: string,
  useExpressionMode: boolean
): string | number | boolean | undefined {
  const trimmed = rawDefault.trim();
  if (!trimmed) return undefined;
  if (useExpressionMode || hasExpressionTokens(trimmed)) {
    return trimmed;
  }
  if (type === 'number' || type === 'currency') {
    const n = Number(trimmed);
    return Number.isNaN(n) ? undefined : n;
  }
  if (type === 'boolean') {
    return trimmed.toLowerCase() === 'true';
  }
  return trimmed;
}

const ExpressionPickerButton: React.FC<{
  onInsert: (token: string) => void;
  role: RoleId;
  collectionId?: string;
  recordCount?: number;
}> = ({ onInsert, role, collectionId, recordCount }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        title="Insert dynamic expression (e.g. {{getDate()}})"
        className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
      >
        fx
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-64 bg-white border border-slate-200 rounded-lg shadow-xl py-1 z-50">
          <div className="px-2.5 py-1 text-[10px] font-semibold text-slate-400 border-b border-slate-100">
            Insert Expression Token
          </div>
          <div className="max-h-56 overflow-y-auto">
            {EXPRESSION_PRESETS.map((preset) => {
              const sample = evaluateExpression(preset.token, {
                role,
                collectionId,
                recordCount,
              });
              return (
                <button
                  key={preset.token}
                  type="button"
                  onClick={() => {
                    onInsert(preset.token);
                    setOpen(false);
                  }}
                  className="w-full px-2.5 py-1.5 text-left hover:bg-slate-50 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono font-medium text-slate-900 truncate">
                      {preset.token}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">{preset.label}</div>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded shrink-0">
                    {sample}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const DataModelerTab: React.FC<DataModelerTabProps> = ({
  workspace,
  role,
  onUpdateWorkspace,
}) => {
  const [selectedColId, setSelectedColId] = useState<string>(
    workspace.collections[0]?.id ?? ''
  );
  const [modelerView, setModelerView] = useState<'schema' | 'erd'>('schema');
  const [showNewColModal, setShowNewColModal] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [newColId, setNewColId] = useState('');
  const [newColIdTouched, setNewColIdTouched] = useState(false);
  const [newColDesc, setNewColDesc] = useState('');
  const [colError, setColError] = useState<string | null>(null);

  // Edit collection metadata state
  const [editingMeta, setEditingMeta] = useState(false);
  const [metaName, setMetaName] = useState('');
  const [metaDesc, setMetaDesc] = useState('');

  // Rich Field Edit Drawer state
  const [editingField, setEditingField] = useState<CollectionField | null>(null);

  // Add New Field form state
  const [fieldName, setFieldName] = useState('');
  const [fieldNameTouched, setFieldNameTouched] = useState(false);
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState<FieldType>('string');
  const [fieldOptions, setFieldOptions] = useState('Active, Maintenance, Retired');
  const [fieldRelationCol, setFieldRelationCol] = useState('');
  const [fieldRelationDisplay, setFieldRelationDisplay] = useState('name');
  const [fieldDefault, setFieldDefault] = useState('');
  const [fieldDefaultExprMode, setFieldDefaultExprMode] = useState(false);
  const [fieldPlaceholder, setFieldPlaceholder] = useState('');
  const [fieldCurrencyCode, setFieldCurrencyCode] = useState('USD');
  const [fieldMin, setFieldMin] = useState('');
  const [fieldMax, setFieldMax] = useState('');
  const [fieldRequired, setFieldRequired] = useState(false);
  const [fieldUnique, setFieldUnique] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  useEffect(() => {
    if (!workspace.collections.some((c) => c.id === selectedColId)) {
      setSelectedColId(workspace.collections[0]?.id ?? '');
    }
  }, [workspace.collections, selectedColId]);

  const activeCollection = workspace.collections.find((c) => c.id === selectedColId);

  useEffect(() => {
    setEditingMeta(false);
    setEditingField(null);
    setFieldError(null);
    if (activeCollection) {
      setMetaName(activeCollection.name);
      setMetaDesc(activeCollection.description ?? '');
      const fallbackRel =
        workspace.collections.find((c) => c.id !== activeCollection.id) ??
        activeCollection;
      setFieldRelationCol(fallbackRel.id);
      setFieldRelationDisplay(fallbackRel.displayField ?? 'name');
    }
  }, [activeCollection?.id]);

  const handleFieldTypeChange = (nextType: FieldType) => {
    setFieldType(nextType);
    setFieldDefault('');
    setFieldDefaultExprMode(false);
    setFieldError(null);
    if (nextType === 'enum') {
      const firstOpt = fieldOptions.split(',')[0]?.trim() ?? '';
      setFieldDefault(firstOpt);
    } else if (nextType === 'relation') {
      const target =
        workspace.collections.find((c) => c.id === fieldRelationCol) ??
        workspace.collections.find((c) => c.id !== activeCollection?.id) ??
        activeCollection;
      if (target) {
        setFieldRelationCol(target.id);
        setFieldRelationDisplay(target.displayField ?? target.fields[0]?.name ?? 'id');
      }
    }
  };

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = (newColId || newColName)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_|_$/g, '');
    if (!cleanId) {
      setColError('Collection ID must contain at least one letter or digit.');
      return;
    }
    if (workspace.collections.some((c) => c.id === cleanId)) {
      setColError(`Collection "${cleanId}" already exists.`);
      return;
    }

    const created: CollectionSchema = {
      id: cleanId,
      name: newColName.trim() || cleanId,
      displayField: 'name',
      description: newColDesc.trim() || 'Custom collection created in Data Modeler.',
      fields: [
        { name: 'name', label: 'Name', type: 'string', required: true },
        {
          name: 'status',
          label: 'Status',
          type: 'enum',
          options: ['Active', 'Draft', 'Archived'],
          defaultValue: 'Active',
        },
        {
          name: 'created_at',
          label: 'Created At',
          type: 'datetime',
          defaultValue: '{{now}}',
        },
      ],
    };

    onUpdateWorkspace({
      ...workspace,
      collections: [...workspace.collections, created],
      records: { ...workspace.records, [cleanId]: [] },
    });
    setSelectedColId(cleanId);
    setNewColName('');
    setNewColId('');
    setNewColIdTouched(false);
    setNewColDesc('');
    setColError(null);
    setShowNewColModal(false);
  };

  const handleDuplicateCollection = (col: CollectionSchema) => {
    let suffix = 1;
    let candidateId = `${col.id}_copy`;
    while (workspace.collections.some((c) => c.id === candidateId)) {
      suffix += 1;
      candidateId = `${col.id}_copy_${suffix}`;
    }
    const copy: CollectionSchema = {
      ...col,
      id: candidateId,
      name: `${col.name} (Copy)`,
      fields: col.fields.map((f) => ({ ...f, options: f.options ? [...f.options] : undefined })),
    };
    onUpdateWorkspace({
      ...workspace,
      collections: [...workspace.collections, copy],
      records: { ...workspace.records, [candidateId]: [] },
    });
    setSelectedColId(candidateId);
  };

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCollection) return;
    onUpdateWorkspace({
      ...workspace,
      collections: workspace.collections.map((c) =>
        c.id === activeCollection.id
          ? { ...c, name: metaName.trim() || c.name, description: metaDesc.trim() }
          : c
      ),
    });
    setEditingMeta(false);
  };

  const handleDeleteCollection = (colId: string) => {
    const nextCollections = workspace.collections.filter((c) => c.id !== colId);
    const nextRecords = { ...workspace.records };
    delete nextRecords[colId];
    const nextAcl = {
      Admin: { ...(workspace.acl.Admin ?? {}) },
      Manager: { ...(workspace.acl.Manager ?? {}) },
      Staff: { ...(workspace.acl.Staff ?? {}) },
    };
    delete nextAcl.Admin[colId];
    delete nextAcl.Manager[colId];
    delete nextAcl.Staff[colId];

    onUpdateWorkspace({
      ...workspace,
      collections: nextCollections,
      records: nextRecords,
      acl: nextAcl,
    });
  };

  const handleAddField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCollection) return;
    const cleanField = (fieldName || fieldLabel)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_|_$/g, '');
    if (!cleanField) {
      setFieldError('Field key must contain letters or numbers.');
      return;
    }
    if (activeCollection.fields.some((f) => f.name === cleanField)) {
      setFieldError(`Field "${cleanField}" already exists on ${activeCollection.id}.`);
      return;
    }

    const targetRel =
      fieldRelationCol ||
      workspace.collections.find((c) => c.id !== activeCollection.id)?.id ||
      activeCollection.id;
    const targetColSchema = workspace.collections.find((c) => c.id === targetRel);
    const parsedOptions =
      fieldType === 'enum'
        ? fieldOptions
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    if (fieldType === 'enum' && (!parsedOptions || parsedOptions.length === 0)) {
      setFieldError('Enum fields require at least one comma-separated option.');
      return;
    }

    if (fieldType === 'json' && fieldDefault.trim() && !hasExpressionTokens(fieldDefault)) {
      try {
        JSON.parse(fieldDefault.trim());
      } catch {
        setFieldError('Default value for JSON field must be valid JSON.');
        return;
      }
    }

    const parsedMin = fieldMin.trim() !== '' ? Number(fieldMin) : undefined;
    const parsedMax = fieldMax.trim() !== '' ? Number(fieldMax) : undefined;
    if (
      parsedMin !== undefined &&
      parsedMax !== undefined &&
      !Number.isNaN(parsedMin) &&
      !Number.isNaN(parsedMax) &&
      parsedMin > parsedMax
    ) {
      setFieldError('Min value cannot be greater than Max value.');
      return;
    }

    const resolvedDefault = normalizeDefaultForStorage(
      fieldType,
      fieldDefault || (fieldType === 'enum' ? parsedOptions?.[0] ?? '' : ''),
      fieldDefaultExprMode
    );

    const newField: CollectionField = {
      name: cleanField,
      label: fieldLabel.trim() || cleanField,
      type: fieldType,
      required: fieldRequired || undefined,
      unique: fieldUnique || undefined,
      options: parsedOptions,
      defaultValue: resolvedDefault,
      placeholder: fieldPlaceholder.trim() || undefined,
      currencyCode: fieldType === 'currency' ? fieldCurrencyCode : undefined,
      min:
        (fieldType === 'number' || fieldType === 'currency') &&
        parsedMin !== undefined &&
        !Number.isNaN(parsedMin)
          ? parsedMin
          : undefined,
      max:
        (fieldType === 'number' || fieldType === 'currency') &&
        parsedMax !== undefined &&
        !Number.isNaN(parsedMax)
          ? parsedMax
          : undefined,
      relationCollectionId: fieldType === 'relation' ? targetRel : undefined,
      relationDisplayField:
        fieldType === 'relation'
          ? fieldRelationDisplay || targetColSchema?.displayField || 'name'
          : undefined,
    };

    onUpdateWorkspace({
      ...workspace,
      collections: workspace.collections.map((c) =>
        c.id === activeCollection.id ? { ...c, fields: [...c.fields, newField] } : c
      ),
    });
    setFieldName('');
    setFieldNameTouched(false);
    setFieldLabel('');
    setFieldDefault('');
    setFieldDefaultExprMode(false);
    setFieldPlaceholder('');
    setFieldMin('');
    setFieldMax('');
    setFieldRequired(false);
    setFieldUnique(false);
    setFieldError(null);
  };

  const handleSaveEditedField = (updated: CollectionField) => {
    if (!activeCollection) return;
    onUpdateWorkspace({
      ...workspace,
      collections: workspace.collections.map((c) =>
        c.id === activeCollection.id
          ? {
              ...c,
              fields: c.fields.map((item) => (item.name === updated.name ? updated : item)),
            }
          : c
      ),
    });
    setEditingField(null);
  };

  const handleMoveField = (index: number, delta: -1 | 1) => {
    if (!activeCollection) return;
    const target = index + delta;
    if (target < 0 || target >= activeCollection.fields.length) return;
    const nextFields = [...activeCollection.fields];
    const [moved] = nextFields.splice(index, 1);
    nextFields.splice(target, 0, moved);
    onUpdateWorkspace({
      ...workspace,
      collections: workspace.collections.map((c) =>
        c.id === activeCollection.id ? { ...c, fields: nextFields } : c
      ),
    });
  };

  const handleDuplicateField = (f: CollectionField) => {
    if (!activeCollection) return;
    let idx = 1;
    let key = `${f.name}_copy`;
    while (activeCollection.fields.some((item) => item.name === key)) {
      idx += 1;
      key = `${f.name}_copy_${idx}`;
    }
    const copy: CollectionField = {
      ...f,
      name: key,
      label: `${f.label} (Copy)`,
      unique: false,
      options: f.options ? [...f.options] : undefined,
    };
    onUpdateWorkspace({
      ...workspace,
      collections: workspace.collections.map((c) =>
        c.id === activeCollection.id ? { ...c, fields: [...c.fields, copy] } : c
      ),
    });
  };

  const handleRemoveField = (colId: string, fName: string) => {
    onUpdateWorkspace({
      ...workspace,
      collections: workspace.collections.map((c) =>
        c.id === colId
          ? {
              ...c,
              fields: c.fields.filter((f) => f.name !== fName),
              displayField:
                c.displayField === fName
                  ? c.fields.find((f) => f.name !== fName)?.name ?? 'id'
                  : c.displayField,
            }
          : c
      ),
    });
  };

  const selectedRelCollection = workspace.collections.find((c) => c.id === fieldRelationCol);
  const parsedQuickEnumOptions = fieldOptions
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="flex flex-1 min-h-0">
      {/* Left Collection Directory */}
      <aside className="w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col">
        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600">Collections</span>
          <button
            type="button"
            onClick={() => {
              setColError(null);
              setShowNewColModal(true);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {workspace.collections.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400">
              No collections yet. Click "+ New" to create one.
            </div>
          ) : (
            workspace.collections.map((col) => {
              const active = col.id === activeCollection?.id;
              const recCount = (workspace.records[col.id] ?? []).length;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setSelectedColId(col.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-left transition-colors ${
                    active
                      ? 'bg-slate-100 text-slate-900 font-medium'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Database
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    />
                    <div className="truncate">
                      <div className="text-sm truncate">{col.name}</div>
                      <div className="text-[11px] font-mono text-slate-400 truncate">{col.id}</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-500 ml-2">
                    {recCount}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Schema / ERD Workbench */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Top Data Modeler View Switcher */}
        <div className="bg-white border-b border-slate-200 px-6 py-2 flex items-center justify-between">
          <div className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-md">
            <button
              type="button"
              onClick={() => setModelerView('schema')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded transition-colors ${
                modelerView === 'schema'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              Schema &amp; Records
            </button>
            <button
              type="button"
              onClick={() => setModelerView('erd')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded transition-colors ${
                modelerView === 'erd'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              View ERD
            </button>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            {workspace.collections.length} Collections
          </span>
        </div>

        {modelerView === 'erd' ? (
          <ErdViewer
            workspace={workspace}
            selectedCollectionId={activeCollection?.id ?? ''}
            onSelectCollection={(colId) => setSelectedColId(colId)}
            onOpenSchema={(colId) => {
              setSelectedColId(colId);
              setModelerView('schema');
            }}
          />
        ) : (
        <main className="flex-1 overflow-y-auto p-6 bg-slate-50">
        {!activeCollection ? (
          <div className="max-w-3xl mx-auto bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center">
            <h2 className="text-base font-semibold text-slate-900">Create Your First Collection</h2>
            <p className="text-xs text-slate-500 mt-1">
              Define collections with typed fields (string, text, number, currency, date, datetime,
              boolean, email, url, enum, json, relation) and bind them to Runtime pages, Rules, and Flows.
            </p>
            <button
              type="button"
              onClick={() => setShowNewColModal(true)}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5" />
              New Collection
            </button>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Collection Header */}
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              {editingMeta ? (
                <form onSubmit={handleSaveMeta} className="flex flex-wrap items-end gap-3">
                  <div className="flex-1 min-w-[180px]">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Collection Name
                    </label>
                    <input
                      type="text"
                      required
                      value={metaName}
                      onChange={(e) => setMetaName(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="flex-[2] min-w-[240px]">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Description
                    </label>
                    <input
                      type="text"
                      value={metaDesc}
                      onChange={(e) => setMetaDesc(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingMeta(false)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                    >
                      Save
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-xl font-semibold text-slate-900 font-display">
                        {activeCollection.name}
                      </h2>
                      <span className="text-xs font-mono text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                        {activeCollection.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingMeta(true)}
                        title="Edit collection metadata"
                        className="p-1 text-slate-400 hover:text-blue-600 rounded"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {activeCollection.description && (
                      <p className="text-xs text-slate-500 mt-1">{activeCollection.description}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500">Display Field:</span>
                      <select
                        value={activeCollection.displayField}
                        onChange={(e) =>
                          onUpdateWorkspace({
                            ...workspace,
                            collections: workspace.collections.map((c) =>
                              c.id === activeCollection.id
                                ? { ...c, displayField: e.target.value }
                                : c
                            ),
                          })
                        }
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white font-mono"
                      >
                        {activeCollection.fields.map((f) => (
                          <option key={f.name} value={f.name}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDuplicateCollection(activeCollection)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Duplicate
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteCollection(activeCollection.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-md hover:bg-rose-100 transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Collection
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Schema Fields Table + Flexible Add Field Builder */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Schema Fields ({activeCollection.fields.length})
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Supports 13 typed fields (including RustFS binary files), dynamic default values (e.g.{' '}
                    <code className="font-mono text-slate-700">{'{{now}}'}</code>), constraints, and
                    custom ordering.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3 w-16">Order</th>
                      <th className="py-2.5 px-4">Field Key</th>
                      <th className="py-2.5 px-4">Display Label</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4">Default Value</th>
                      <th className="py-2.5 px-4">Constraints / Config</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {activeCollection.fields.map((f, idx) => {
                      const meta = getFieldMeta(f.type);
                      const Icon = meta.icon;
                      const constraintParts: string[] = [];
                      if (f.required) constraintParts.push('Required');
                      if (f.unique) constraintParts.push('Unique');
                      if (f.type === 'currency') {
                        constraintParts.push(`Currency: ${f.currencyCode ?? 'USD'}`);
                      }
                      if (f.min !== undefined || f.max !== undefined) {
                        constraintParts.push(
                          `Range: ${f.min ?? '−∞'} .. ${f.max ?? '∞'}`
                        );
                      }
                      if (f.type === 'enum' && f.options?.length) {
                        constraintParts.push(`Options: ${f.options.join(', ')}`);
                      }
                      if (f.type === 'relation') {
                        constraintParts.push(
                          `-> ${f.relationCollectionId}.${f.relationDisplayField ?? 'name'}`
                        );
                      }

                      return (
                        <tr key={f.name} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="inline-flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveField(idx, -1)}
                                title="Move field up"
                                className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-25 rounded"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === activeCollection.fields.length - 1}
                                onClick={() => handleMoveField(idx, 1)}
                                title="Move field down"
                                className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-25 rounded"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs font-medium text-slate-900">
                            {f.name}
                          </td>
                          <td className="py-2.5 px-4 text-slate-700">
                            <div>{f.label}</div>
                            {f.description && (
                              <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                                {f.description}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 font-mono text-xs px-2 py-0.5 rounded border ${meta.badgeClass}`}
                            >
                              <Icon className="w-3 h-3" />
                              {f.type}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            {f.defaultValue !== undefined && f.defaultValue !== '' ? (
                              <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-800">
                                {String(f.defaultValue)}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-xs text-slate-600">
                            {constraintParts.length > 0 ? (
                              <span>{constraintParts.join(' · ')}</span>
                            ) : (
                              <span className="text-slate-400">Optional</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setEditingField(f)}
                                className="p-1 text-slate-400 hover:text-blue-600 rounded"
                                title="Configure field (type, default value, constraints)"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicateField(f)}
                                className="p-1 text-slate-400 hover:text-slate-700 rounded"
                                title="Duplicate field"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveField(activeCollection.id, f.name)}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                title="Remove field"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Flexible Multi-Type Add New Field Builder */}
              <form
                onSubmit={handleAddField}
                className="p-4 bg-slate-50 border-t border-slate-200 space-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Display Label
                    </label>
                    <input
                      type="text"
                      required
                      value={fieldLabel}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFieldLabel(val);
                        if (!fieldNameTouched) {
                          setFieldName(
                            val
                              .toLowerCase()
                              .replace(/[^a-z0-9_]+/g, '_')
                              .replace(/^_|_$/g, '')
                          );
                        }
                      }}
                      placeholder="Due Date / Unit Price"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Field Key
                    </label>
                    <input
                      type="text"
                      required
                      value={fieldName}
                      onChange={(e) => {
                        setFieldNameTouched(true);
                        setFieldName(e.target.value);
                      }}
                      placeholder="due_date"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Field Type
                    </label>
                    <select
                      value={fieldType}
                      onChange={(e) => handleFieldTypeChange(e.target.value as FieldType)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono"
                    >
                      {FIELD_TYPE_META.map((item) => (
                        <option key={item.type} value={item.type}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Dynamic Default Value Editor tailored to Field Type + fx Expression support */}
                  <div className="md:col-span-4">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-medium text-slate-600">
                        Default Value (Static or Expression)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <ExpressionPickerButton
                          role={role}
                          collectionId={activeCollection.id}
                          recordCount={(workspace.records[activeCollection.id] ?? []).length}
                          onInsert={(token) => {
                            setFieldDefaultExprMode(true);
                            setFieldDefault((prev) =>
                              hasExpressionTokens(prev) || prev === '' ? token : `${prev}${token}`
                            );
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setFieldDefaultExprMode((prev) => !prev);
                          }}
                          className={`px-1.5 py-0.5 text-[10px] font-medium rounded border transition-colors ${
                            fieldDefaultExprMode
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                              : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {fieldDefaultExprMode ? 'Expr Mode' : 'Static'}
                        </button>
                      </div>
                    </div>

                    {fieldDefaultExprMode ? (
                      <input
                        type="text"
                        value={fieldDefault}
                        onChange={(e) => setFieldDefault(e.target.value)}
                        placeholder="e.g. {{getDate()}} or PO-{{year}}-{{seq()}}"
                        className="w-full px-2.5 py-1.5 text-xs border border-indigo-300 rounded bg-white font-mono"
                      />
                    ) : fieldType === 'boolean' ? (
                      <select
                        value={fieldDefault}
                        onChange={(e) => setFieldDefault(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      >
                        <option value="">No explicit default (false)</option>
                        <option value="true">true</option>
                        <option value="false">false</option>
                      </select>
                    ) : fieldType === 'enum' ? (
                      <select
                        value={fieldDefault}
                        onChange={(e) => setFieldDefault(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      >
                        <option value="">(First option)</option>
                        {parsedQuickEnumOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : fieldType === 'date' ? (
                      <input
                        type="date"
                        value={fieldDefault}
                        onChange={(e) => setFieldDefault(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono"
                      />
                    ) : fieldType === 'datetime' ? (
                      <input
                        type="datetime-local"
                        value={fieldDefault}
                        onChange={(e) => setFieldDefault(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono"
                      />
                    ) : fieldType === 'binary' ? (
                      <div className="px-2.5 py-1.5 text-[11px] font-mono text-cyan-800 bg-cyan-50 border border-cyan-200 rounded">
                        Uploaded to RustFS S3 object storage
                      </div>
                    ) : fieldType === 'relation' ? (
                      <select
                        value={fieldDefault}
                        onChange={(e) => setFieldDefault(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      >
                        <option value="">(None selected)</option>
                        {(workspace.records[fieldRelationCol] ?? []).map((rec) => (
                          <option key={rec.id} value={rec.id}>
                            {String(rec[fieldRelationDisplay] ?? rec.id)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={
                          fieldType === 'number' || fieldType === 'currency'
                            ? 'number'
                            : fieldType === 'email'
                            ? 'email'
                            : 'text'
                        }
                        step="any"
                        value={fieldDefault}
                        onChange={(e) => setFieldDefault(e.target.value)}
                        placeholder={
                          fieldType === 'json'
                            ? '{"priority":"normal"}'
                            : fieldType === 'url'
                            ? 'https://example.com'
                            : 'Value or {{getDate()}}...'
                        }
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      />
                    )}
                    {hasExpressionTokens(fieldDefault) && (
                      <div className="mt-1 text-[10px] font-mono text-emerald-700 truncate">
                        Preview →{' '}
                        {evaluateExpression(fieldDefault, {
                          role,
                          collectionId: activeCollection.id,
                          recordCount: (workspace.records[activeCollection.id] ?? []).length,
                          targetType: fieldType,
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Row 2: Type-specific Options + Input Placeholder (supports expressions) + Constraints */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pt-1">
                  {fieldType === 'enum' && (
                    <div className="md:col-span-3">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Enum Options (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={fieldOptions}
                        onChange={(e) => setFieldOptions(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      />
                    </div>
                  )}

                  {fieldType === 'relation' && (
                    <>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Target Collection
                        </label>
                        <select
                          value={fieldRelationCol}
                          onChange={(e) => {
                            const nextCol = workspace.collections.find(
                              (c) => c.id === e.target.value
                            );
                            setFieldRelationCol(e.target.value);
                            setFieldRelationDisplay(nextCol?.displayField ?? 'name');
                            setFieldDefault('');
                          }}
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono"
                        >
                          {workspace.collections.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.id}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Display Field
                        </label>
                        <select
                          value={fieldRelationDisplay}
                          onChange={(e) => setFieldRelationDisplay(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono"
                        >
                          {(selectedRelCollection?.fields ?? []).map((rf) => (
                            <option key={rf.name} value={rf.name}>
                              {rf.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}

                  {(fieldType === 'number' || fieldType === 'currency') && (
                    <>
                      {fieldType === 'currency' && (
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Currency
                          </label>
                          <select
                            value={fieldCurrencyCode}
                            onChange={(e) => setFieldCurrencyCode(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono"
                          >
                            <option value="USD">USD ($)</option>
                            <option value="IDR">IDR (Rp)</option>
                            <option value="EUR">EUR (€)</option>
                            <option value="GBP">GBP (£)</option>
                            <option value="SGD">SGD (S$)</option>
                            <option value="JPY">JPY (¥)</option>
                          </select>
                        </div>
                      )}
                      <div className="md:col-span-1">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Min
                        </label>
                        <input
                          type="number"
                          value={fieldMin}
                          onChange={(e) => setFieldMin(e.target.value)}
                          placeholder="—"
                          className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                        />
                      </div>
                      <div className="md:col-span-1">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Max
                        </label>
                        <input
                          type="number"
                          value={fieldMax}
                          onChange={(e) => setFieldMax(e.target.value)}
                          placeholder="—"
                          className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                        />
                      </div>
                    </>
                  )}

                  {/* Input Placeholder (Always available for all field types, supports static + fx expressions) */}
                  <div
                    className={
                      fieldType === 'currency' || fieldType === 'relation'
                        ? 'md:col-span-4'
                        : fieldType === 'enum'
                        ? 'md:col-span-5'
                        : fieldType === 'number'
                        ? 'md:col-span-5'
                        : 'md:col-span-7'
                    }
                  >
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-medium text-slate-600">
                        Input Placeholder (Text or Expression)
                      </label>
                      <ExpressionPickerButton
                        role={role}
                        collectionId={activeCollection.id}
                        recordCount={(workspace.records[activeCollection.id] ?? []).length}
                        onInsert={(token) =>
                          setFieldPlaceholder((prev) => (prev ? `${prev} ${token}` : token))
                        }
                      />
                    </div>
                    <input
                      type="text"
                      value={fieldPlaceholder}
                      onChange={(e) => setFieldPlaceholder(e.target.value)}
                      placeholder="e.g. {{getDate()}} or PO-{{year}}-{{seq()}}"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    />
                    {hasExpressionTokens(fieldPlaceholder) && (
                      <div className="mt-1 text-[10px] font-mono text-emerald-700 truncate">
                        Preview →{' '}
                        {evaluateExpression(fieldPlaceholder, {
                          role,
                          collectionId: activeCollection.id,
                          recordCount: (workspace.records[activeCollection.id] ?? []).length,
                          targetType: fieldType,
                        })}
                      </div>
                    )}
                  </div>

                  <div
                    className={`${
                      fieldType === 'enum' || fieldType === 'relation' || fieldType === 'currency'
                        ? 'md:col-span-2'
                        : 'md:col-span-3'
                    } flex items-center gap-3 pb-1.5`}
                  >
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={fieldRequired}
                        onChange={(e) => setFieldRequired(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600"
                      />
                      <span>Required</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={fieldUnique}
                        onChange={(e) => setFieldUnique(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600"
                      />
                      <span>Unique</span>
                    </label>
                  </div>

                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Field
                    </button>
                  </div>
                </div>

                {fieldError && <p className="text-xs text-rose-600">{fieldError}</p>}
              </form>
            </div>

            {/* Live Record Inspector */}
            <DynamicTable
              block={{
                id: `studio_inspect_${activeCollection.id}`,
                type: 'table',
                title: `Records Inspector: ${activeCollection.name}`,
                collectionId: activeCollection.id,
                showCreateButton: true,
              }}
              workspace={workspace}
              role={role}
              onUpdateWorkspace={onUpdateWorkspace}
            />
          </div>
        )}
      </main>
        )}
      </div>

      {/* Rich Field Configuration Drawer */}
      {editingField && activeCollection && (
        <FieldEditorDrawer
          field={editingField}
          workspace={workspace}
          role={role}
          activeCollectionId={activeCollection.id}
          onSave={handleSaveEditedField}
          onClose={() => setEditingField(null)}
        />
      )}

      {/* New Collection Modal */}
      {showNewColModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-semibold text-slate-900">Create Collection</h3>
              <button
                type="button"
                onClick={() => setShowNewColModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCollection} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Collection Name
                </label>
                <input
                  type="text"
                  required
                  value={newColName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewColName(val);
                    if (!newColIdTouched) {
                      setNewColId(
                        val
                          .toLowerCase()
                          .replace(/[^a-z0-9_]+/g, '_')
                          .replace(/^_|_$/g, '')
                      );
                    }
                  }}
                  placeholder="e.g. Equipment Assets"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Collection ID (Slug)
                </label>
                <input
                  type="text"
                  required
                  value={newColId}
                  onChange={(e) => {
                    setNewColIdTouched(true);
                    setNewColId(e.target.value);
                  }}
                  placeholder="equipment_assets"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Description
                </label>
                <input
                  type="text"
                  value={newColDesc}
                  onChange={(e) => setNewColDesc(e.target.value)}
                  placeholder="Tracks hardware inventory and maintenance status."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              {colError && <p className="text-xs text-rose-600">{colError}</p>}
              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewColModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Create Collection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface FieldEditorDrawerProps {
  field: CollectionField;
  workspace: CoreGridWorkspace;
  role: RoleId;
  activeCollectionId: string;
  onSave: (updated: CollectionField) => void;
  onClose: () => void;
}

const FieldEditorDrawer: React.FC<FieldEditorDrawerProps> = ({
  field,
  workspace,
  role,
  activeCollectionId,
  onSave,
  onClose,
}) => {
  const [label, setLabel] = useState(field.label);
  const [type, setType] = useState<FieldType>(field.type);
  const [required, setRequired] = useState(Boolean(field.required));
  const [unique, setUnique] = useState(Boolean(field.unique));
  const [placeholder, setPlaceholder] = useState(field.placeholder ?? '');
  const [description, setDescription] = useState(field.description ?? '');
  const [optionsText, setOptionsText] = useState((field.options ?? []).join(', '));
  const [relationCol, setRelationCol] = useState(
    field.relationCollectionId ??
      workspace.collections.find((c) => c.id !== activeCollectionId)?.id ??
      activeCollectionId
  );
  const [relationDisplay, setRelationDisplay] = useState(field.relationDisplayField ?? 'name');
  const [currencyCode, setCurrencyCode] = useState(field.currencyCode ?? 'USD');
  const [minStr, setMinStr] = useState(field.min !== undefined ? String(field.min) : '');
  const [maxStr, setMaxStr] = useState(field.max !== undefined ? String(field.max) : '');
  const initialDefStr =
    field.defaultValue !== undefined
      ? typeof field.defaultValue === 'object'
        ? JSON.stringify(field.defaultValue)
        : String(field.defaultValue)
      : '';
  const [exprMode, setExprMode] = useState(hasExpressionTokens(initialDefStr));
  const [defaultStr, setDefaultStr] = useState(initialDefStr);
  const [error, setError] = useState<string | null>(null);

  const relColObj = workspace.collections.find((c) => c.id === relationCol);
  const enumOpts = optionsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (type === 'enum' && enumOpts.length === 0) {
      setError('Enum fields require at least one option.');
      return;
    }
    if (type === 'json' && defaultStr.trim() && !hasExpressionTokens(defaultStr)) {
      try {
        JSON.parse(defaultStr.trim());
      } catch {
        setError('Default value must be valid JSON.');
        return;
      }
    }
    const parsedMin = minStr.trim() !== '' ? Number(minStr) : undefined;
    const parsedMax = maxStr.trim() !== '' ? Number(maxStr) : undefined;
    if (
      parsedMin !== undefined &&
      parsedMax !== undefined &&
      !Number.isNaN(parsedMin) &&
      !Number.isNaN(parsedMax) &&
      parsedMin > parsedMax
    ) {
      setError('Min value cannot exceed Max value.');
      return;
    }

    onSave({
      name: field.name,
      label: label.trim() || field.name,
      type,
      required: required || undefined,
      unique: unique || undefined,
      placeholder: placeholder.trim() || undefined,
      description: description.trim() || undefined,
      defaultValue: normalizeDefaultForStorage(type, defaultStr, exprMode),
      options: type === 'enum' ? enumOpts : undefined,
      relationCollectionId: type === 'relation' ? relationCol : undefined,
      relationDisplayField: type === 'relation' ? relationDisplay || 'name' : undefined,
      currencyCode: type === 'currency' ? currencyCode : undefined,
      min:
        (type === 'number' || type === 'currency') &&
        parsedMin !== undefined &&
        !Number.isNaN(parsedMin)
          ? parsedMin
          : undefined,
      max:
        (type === 'number' || type === 'currency') &&
        parsedMax !== undefined &&
        !Number.isNaN(parsedMax)
          ? parsedMax
          : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/35 flex justify-end">
      <form
        onSubmit={handleSubmit}
        className="bg-white w-full max-w-md h-full border-l border-slate-200 shadow-2xl flex flex-col"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Configure Field</h3>
            <p className="text-xs font-mono text-slate-500 mt-0.5">{field.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Display Label</label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Field Type</label>
            <select
              value={type}
              onChange={(e) => {
                const next = e.target.value as FieldType;
                setType(next);
                setExprMode(false);
                if (next === 'enum' && enumOpts.length === 0) {
                  setOptionsText('Option A, Option B');
                }
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white font-mono"
            >
              {FIELD_TYPE_META.map((item) => (
                <option key={item.type} value={item.type}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {/* Default Value Control (Static or Expression) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Default Value (Static or Expression)
              </label>
              <div className="flex items-center gap-1.5">
                <ExpressionPickerButton
                  role={role}
                  collectionId={activeCollectionId}
                  recordCount={(workspace.records[activeCollectionId] ?? []).length}
                  onInsert={(token) => {
                    setExprMode(true);
                    setDefaultStr((prev) =>
                      hasExpressionTokens(prev) || prev === '' ? token : `${prev}${token}`
                    );
                  }}
                />
                <button
                  type="button"
                  onClick={() => setExprMode((p) => !p)}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors ${
                    exprMode
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                      : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {exprMode ? 'Expr Mode' : 'Static'}
                </button>
              </div>
            </div>

            {exprMode ? (
              <input
                type="text"
                value={defaultStr}
                onChange={(e) => setDefaultStr(e.target.value)}
                placeholder="e.g. {{getDate()}}, {{getDate(+7)}}, PO-{{year}}-{{seq()}}"
                className="w-full px-3 py-2 text-xs border border-indigo-300 rounded-md bg-white font-mono"
              />
            ) : type === 'boolean' ? (
              <select
                value={defaultStr}
                onChange={(e) => setDefaultStr(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="">(None / false)</option>
                <option value="true">true</option>
                <option value="false">false</option>
              </select>
            ) : type === 'enum' ? (
              <select
                value={defaultStr}
                onChange={(e) => setDefaultStr(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="">(First option)</option>
                {enumOpts.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : type === 'date' ? (
              <input
                type="date"
                value={defaultStr}
                onChange={(e) => setDefaultStr(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white font-mono"
              />
            ) : type === 'datetime' ? (
              <input
                type="datetime-local"
                value={defaultStr}
                onChange={(e) => setDefaultStr(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white font-mono"
              />
            ) : type === 'json' ? (
              <textarea
                rows={3}
                value={defaultStr}
                onChange={(e) => setDefaultStr(e.target.value)}
                placeholder='{"key": "value"}'
                className="w-full p-2.5 text-xs border border-slate-300 rounded-md font-mono"
              />
            ) : type === 'binary' ? (
              <div className="px-3 py-2 text-xs font-mono text-cyan-800 bg-cyan-50 border border-cyan-200 rounded-md">
                Binary objects are uploaded via form input and persisted in RustFS S3 storage.
              </div>
            ) : (
              <input
                type={type === 'number' || type === 'currency' ? 'number' : 'text'}
                step="any"
                value={defaultStr}
                onChange={(e) => setDefaultStr(e.target.value)}
                placeholder="Leave blank for no default"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            )}
            {hasExpressionTokens(defaultStr) && (
              <div className="mt-1 text-[11px] font-mono text-emerald-700">
                Preview →{' '}
                {evaluateExpression(defaultStr, {
                  role,
                  collectionId: activeCollectionId,
                  recordCount: (workspace.records[activeCollectionId] ?? []).length,
                  targetType: type,
                })}
              </div>
            )}
          </div>

          {type === 'enum' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Enum Options (comma-separated)
              </label>
              <input
                type="text"
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          )}

          {type === 'relation' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Target Collection
                </label>
                <select
                  value={relationCol}
                  onChange={(e) => {
                    const nextCol = workspace.collections.find((c) => c.id === e.target.value);
                    setRelationCol(e.target.value);
                    setRelationDisplay(nextCol?.displayField ?? 'name');
                  }}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white font-mono"
                >
                  {workspace.collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Display Field
                </label>
                <select
                  value={relationDisplay}
                  onChange={(e) => setRelationDisplay(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white font-mono"
                >
                  {(relColObj?.fields ?? []).map((rf) => (
                    <option key={rf.name} value={rf.name}>
                      {rf.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {(type === 'number' || type === 'currency') && (
            <div className="grid grid-cols-3 gap-2.5">
              {type === 'currency' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Currency</label>
                  <select
                    value={currencyCode}
                    onChange={(e) => setCurrencyCode(e.target.value)}
                    className="w-full px-2 py-2 text-xs border border-slate-300 rounded-md bg-white font-mono"
                  >
                    <option value="USD">USD</option>
                    <option value="IDR">IDR</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="SGD">SGD</option>
                    <option value="JPY">JPY</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Min</label>
                <input
                  type="number"
                  value={minStr}
                  onChange={(e) => setMinStr(e.target.value)}
                  placeholder="None"
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Max</label>
                <input
                  type="number"
                  value={maxStr}
                  onChange={(e) => setMaxStr(e.target.value)}
                  placeholder="None"
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Input Placeholder (Text or Expression)
              </label>
              <ExpressionPickerButton
                role={role}
                collectionId={activeCollectionId}
                recordCount={(workspace.records[activeCollectionId] ?? []).length}
                onInsert={(token) =>
                  setPlaceholder((prev) => (prev ? `${prev} ${token}` : token))
                }
              />
            </div>
            <input
              type="text"
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
              placeholder="e.g. e.g. {{getDate()}} or PO-{{year}}-{{seq()}}"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            {hasExpressionTokens(placeholder) && (
              <div className="mt-1 text-[11px] font-mono text-emerald-700">
                Preview →{' '}
                {evaluateExpression(placeholder, {
                  role,
                  collectionId: activeCollectionId,
                  recordCount: (workspace.records[activeCollectionId] ?? []).length,
                  targetType: type,
                })}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Helper Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional helper text shown under form field..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center gap-6">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={required}
                onChange={(e) => setRequired(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Required</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={unique}
                onChange={(e) => setUnique(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Unique constraint</span>
            </label>
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
          >
            Save Field
          </button>
        </div>
      </form>
    </div>
  );
};
