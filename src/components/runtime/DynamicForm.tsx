import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock } from 'lucide-react';
import {
  createCollectionRecord,
  evaluateExpression,
  ExpressionContext,
  getEffectiveACL,
  resolveFieldDefaultValue,
  updateCollectionRecordSafe,
  validateRecordPayload,
} from '../../engine/coreEngine';
import {
  ActorContext,
  CollectionField,
  CoreGridRecord,
  CoreGridWorkspace,
  PageBlock,
  RoleId,
} from '../../types/coregrid';

interface DynamicFormProps {
  block?: PageBlock;
  collectionId: string;
  workspace: CoreGridWorkspace;
  role: RoleId;
  actor?: ActorContext;
  initialRecord?: CoreGridRecord | null;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
  onSuccess?: () => void;
  onCancel?: () => void;
  titleOverride?: string;
}

function toDateTimeLocalValue(raw: unknown): string {
  if (!raw) return '';
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(str)) return str;
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str.slice(0, 16);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

function buildInitialValues(
  fields: CollectionField[],
  initialRecord?: CoreGridRecord | null,
  ctx?: ExpressionContext
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    if (initialRecord && initialRecord[field.name] !== undefined) {
      const val = initialRecord[field.name];
      if (field.type === 'json' && typeof val === 'object' && val !== null) {
        out[field.name] = JSON.stringify(val, null, 2);
      } else if (field.type === 'datetime') {
        out[field.name] = toDateTimeLocalValue(val);
      } else {
        out[field.name] = val;
      }
    } else {
      const def = resolveFieldDefaultValue(field, ctx);
      if (field.type === 'json' && typeof def === 'object' && def !== null) {
        out[field.name] = JSON.stringify(def, null, 2);
      } else if (field.type === 'datetime' && def) {
        out[field.name] = toDateTimeLocalValue(def);
      } else {
        out[field.name] = def;
      }
    }
  }
  return out;
}

export const DynamicForm: React.FC<DynamicFormProps> = ({
  block,
  collectionId,
  workspace,
  role,
  actor,
  initialRecord,
  onUpdateWorkspace,
  onSuccess,
  onCancel,
  titleOverride,
}) => {
  const collection = workspace.collections.find((c) => c.id === collectionId);
  const aclActor = actor ?? role;
  const actorLabel = actor?.employeeName ? `${actor.employeeName} (${role})` : role;
  const acl = getEffectiveACL(workspace, aclActor, collectionId);
  const isEditing = Boolean(initialRecord);
  const exprContext: ExpressionContext = {
    role,
    collectionId,
    recordCount: (workspace.records[collectionId] ?? []).length,
  };

  const visibleFields = (collection?.fields ?? []).filter((f) => {
    if (acl.hiddenFields.includes(f.name)) return false;
    if (block?.visibleFields && block.visibleFields.length > 0 && !isEditing) {
      return block.visibleFields.includes(f.name);
    }
    return true;
  });

  const [formState, setFormState] = useState<Record<string, unknown>>(() =>
    buildInitialValues(collection?.fields ?? [], initialRecord, exprContext)
  );
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setFormState(buildInitialValues(collection?.fields ?? [], initialRecord, exprContext));
    setFeedback(null);
  }, [collectionId, initialRecord?.id, collection?.fields.length]);

  if (!collection) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-5 text-sm text-slate-500">
        Select a collection to render this dynamic form.
      </div>
    );
  }

  const canSubmit = isEditing ? acl.canUpdate : acl.canCreate;

  if (!canSubmit) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex items-center gap-3 text-slate-500">
        <Lock className="w-4 h-4 shrink-0" />
        <span className="text-sm">
          <strong className="text-slate-700">{actorLabel}</strong> does not have{' '}
          {isEditing ? 'update' : 'create'} permission on{' '}
          <span className="font-mono text-xs">{collection.id}</span>.
        </span>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const normalized: Record<string, unknown> = { ...formState };
    for (const f of collection.fields) {
      if (f.type === 'number' || f.type === 'currency') {
        const raw = normalized[f.name];
        normalized[f.name] = raw === '' || raw === undefined ? undefined : Number(raw);
      } else if (f.type === 'boolean') {
        normalized[f.name] = Boolean(normalized[f.name]);
      }
    }

    const validationError = validateRecordPayload(
      workspace,
      collection.id,
      normalized,
      initialRecord?.id
    );
    if (validationError) {
      setFeedback({ kind: 'error', message: validationError });
      return;
    }

    // Parse JSON fields cleanly after validation
    for (const f of collection.fields) {
      if (f.type === 'json' && typeof normalized[f.name] === 'string') {
        const trimmed = String(normalized[f.name]).trim();
        normalized[f.name] = trimmed ? JSON.parse(trimmed) : {};
      }
    }

    if (isEditing && initialRecord) {
      const updateRes = updateCollectionRecordSafe(
        workspace,
        collection.id,
        initialRecord.id,
        normalized,
        role
      );
      if (updateRes.aborted && updateRes.error) {
        setFeedback({ kind: 'error', message: updateRes.error });
        return;
      }
      onUpdateWorkspace(updateRes.workspace);
      const failedRun = updateRes.triggeredRuns.find((r) => r.status === 'FAILED');
      if (failedRun) {
        setFeedback({
          kind: 'warning',
          message: `Record updated, but flow "${failedRun.flowName}" halted at a failed step.`,
        });
      } else {
        setFeedback({
          kind: 'success',
          message: `Updated ${collection.name} record${
            updateRes.triggeredRuns.length > 0
              ? ` and executed ${updateRes.triggeredRuns.length} flow(s)`
              : ''
          }.`,
        });
      }
      onSuccess?.();
    } else {
      const { workspace: nextWs, triggeredRuns, aborted, error } = createCollectionRecord(
        workspace,
        collection.id,
        normalized,
        role
      );
      if (aborted && error) {
        setFeedback({ kind: 'error', message: error });
        return;
      }
      onUpdateWorkspace(nextWs);
      const failedRun = triggeredRuns.find((r) => r.status === 'FAILED');
      if (failedRun) {
        setFeedback({
          kind: 'warning',
          message: `Record saved, but flow "${failedRun.flowName}" halted at a failed step. Inspect in Platform Studio -> Flow Engine.`,
        });
      } else {
        setFeedback({
          kind: 'success',
          message: `Created ${collection.name} record${
            triggeredRuns.length > 0 ? ` and executed ${triggeredRuns.length} flow(s)` : ''
          }.`,
        });
      }
      setFormState(buildInitialValues(collection.fields, null, {
        ...exprContext,
        recordCount: (nextWs.records[collection.id] ?? []).length,
      }));
      onSuccess?.();
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {titleOverride ?? block?.title ?? `New ${collection.name}`}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Bound to <span className="font-mono text-slate-700">{collection.id}</span> · Runs
            validation, defaults &amp; hooks
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-4 px-3.5 py-2.5 rounded-md border text-xs flex items-center gap-2 ${
            feedback.kind === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : feedback.kind === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {feedback.kind === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleFields.map((field) => {
          const isReadOnly = acl.readOnlyFields.includes(field.name);
          const val = formState[field.name];
          const isWide = field.type === 'text' || field.type === 'json';
          const resolvedPlaceholder = field.placeholder
            ? evaluateExpression(field.placeholder, { ...exprContext, targetType: field.type })
            : undefined;

          return (
            <div
              key={field.name}
              className={
                field.type === 'boolean'
                  ? 'flex items-end pb-1'
                  : isWide
                  ? 'md:col-span-2'
                  : ''
              }
            >
              {field.type === 'boolean' ? (
                <div>
                  <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(val)}
                      disabled={isReadOnly}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [field.name]: e.target.checked }))
                      }
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="font-medium">{field.label}</span>
                    {isReadOnly && <span className="text-xs text-slate-400">(Read-only)</span>}
                  </label>
                  {field.description && (
                    <p className="text-[11px] text-slate-400 mt-1">{field.description}</p>
                  )}
                </div>
              ) : (
                <div className="w-full">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    {field.label}
                    {field.required && <span className="text-rose-500 ml-0.5">*</span>}
                    {field.unique && (
                      <span className="ml-1.5 text-[10px] font-mono text-slate-400">(unique)</span>
                    )}
                    {isReadOnly && <span className="text-slate-400 ml-1.5">(Read-only)</span>}
                  </label>

                  {field.type === 'enum' ? (
                    <select
                      value={String(val ?? '')}
                      disabled={isReadOnly}
                      required={field.required}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500"
                    >
                      {(field.options ?? []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : field.type === 'relation' ? (
                    <select
                      value={String(val ?? '')}
                      disabled={isReadOnly}
                      required={field.required}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500"
                    >
                      <option value="">Select {field.label}...</option>
                      {(workspace.records[field.relationCollectionId ?? ''] ?? []).map((rel) => {
                        const displayKey = field.relationDisplayField ?? 'name';
                        return (
                          <option key={rel.id} value={rel.id}>
                            {String(rel[displayKey] ?? rel.id)}
                          </option>
                        );
                      })}
                    </select>
                  ) : field.type === 'text' ? (
                    <textarea
                      rows={3}
                      value={val === undefined || val === null ? '' : String(val)}
                      disabled={isReadOnly}
                      required={field.required}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      placeholder={resolvedPlaceholder ?? `Enter ${field.label.toLowerCase()}`}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  ) : field.type === 'json' ? (
                    <textarea
                      rows={3}
                      spellCheck={false}
                      value={val === undefined || val === null ? '' : String(val)}
                      disabled={isReadOnly}
                      required={field.required}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      placeholder={resolvedPlaceholder ?? '{"key": "value"}'}
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  ) : field.type === 'currency' ? (
                    <div className="flex">
                      <span className="inline-flex items-center px-2.5 text-xs font-mono font-medium text-slate-600 bg-slate-100 border border-r-0 border-slate-300 rounded-l-md">
                        {field.currencyCode ?? 'USD'}
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        min={field.min}
                        max={field.max}
                        value={val === undefined || val === null ? '' : String(val)}
                        disabled={isReadOnly}
                        required={field.required}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, [field.name]: e.target.value }))
                        }
                        placeholder={resolvedPlaceholder ?? '0.00'}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-r-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500 tabular-nums"
                      />
                    </div>
                  ) : (
                    <input
                      type={
                        field.type === 'number'
                          ? 'number'
                          : field.type === 'date'
                          ? 'date'
                          : field.type === 'datetime'
                          ? 'datetime-local'
                          : field.type === 'email'
                          ? 'email'
                          : field.type === 'url'
                          ? 'url'
                          : 'text'
                      }
                      step={field.type === 'number' ? 'any' : undefined}
                      min={field.type === 'number' ? field.min : undefined}
                      max={field.type === 'number' ? field.max : undefined}
                      value={val === undefined || val === null ? '' : String(val)}
                      disabled={isReadOnly}
                      required={field.required}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      placeholder={
                        resolvedPlaceholder ??
                        (field.type === 'url'
                          ? 'https://...'
                          : field.type === 'email'
                          ? 'name@company.com'
                          : `Enter ${field.label.toLowerCase()}`)
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-500 tabular-nums"
                    />
                  )}
                  {field.description && (
                    <p className="text-[11px] text-slate-400 mt-1">{field.description}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}

        <div className="md:col-span-2 flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            {isEditing ? 'Save Changes' : `Submit ${collection.name}`}
          </button>
        </div>
      </form>
    </div>
  );
};
