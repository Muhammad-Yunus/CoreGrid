import React, { useEffect, useRef, useState } from 'react';
import { dump as yamlDump, load as yamlLoad } from 'js-yaml';
import { Check, Copy, Download, FileUp, RotateCcw, Shield, Upload } from 'lucide-react';
import { getEffectiveACL, validateAndNormalizeWorkspace } from '../../engine/coreEngine';
import { CollectionACL, CoreGridWorkspace, RoleId } from '../../types/coregrid';

interface AclGitOpsTabProps {
  workspace: CoreGridWorkspace;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
}

const ROLES: RoleId[] = ['Admin', 'Manager', 'Staff'];

export const AclGitOpsTab: React.FC<AclGitOpsTabProps> = ({
  workspace,
  onUpdateWorkspace,
}) => {
  const [selectedRole, setSelectedRole] = useState<RoleId>('Staff');
  const [schemaFormat, setSchemaFormat] = useState<'yaml' | 'json'>('yaml');
  const [schemaText, setSchemaText] = useState<string>('');
  const [isDirty, setIsDirty] = useState(false);
  const [schemaMessage, setSchemaMessage] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    setSchemaText(serializeWorkspace(workspace, schemaFormat));
    setIsDirty(false);
  }, [workspace, schemaFormat]);

  const updateCollectionACL = (
    collectionId: string,
    patch: Partial<CollectionACL>
  ) => {
    const current = getEffectiveACL(workspace, selectedRole, collectionId);
    const updated: CollectionACL = { ...current, ...patch };
    onUpdateWorkspace({
      ...workspace,
      acl: {
        ...workspace.acl,
        [selectedRole]: {
          ...(workspace.acl[selectedRole] ?? {}),
          [collectionId]: updated,
        },
      },
    });
  };

  const toggleFieldFlag = (
    collectionId: string,
    fieldName: string,
    targetList: 'hiddenFields' | 'readOnlyFields'
  ) => {
    const current = getEffectiveACL(workspace, selectedRole, collectionId);
    const list = current[targetList];
    const nextList = list.includes(fieldName)
      ? list.filter((f) => f !== fieldName)
      : [...list, fieldName];
    updateCollectionACL(collectionId, { [targetList]: nextList });
  };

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
      setSchemaFormat(isJsonFile ? 'json' : 'yaml');
      setSchemaText(content);
      setIsDirty(true);
      setSchemaMessage({
        kind: 'ok',
        text: `Loaded "${file.name}". Review and click "Apply / Import Schema" to commit.`,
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

      onUpdateWorkspace(validation.workspace);
      setIsDirty(false);
      setSchemaMessage({
        kind: 'ok',
        text: `Applied ${schemaFormat.toUpperCase()} workspace schema cleanly.`,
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
      <div className="max-w-[1400px] mx-auto space-y-6">
        {/* Section 1: ACL Matrix */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Shield className="w-4 h-4 text-blue-600" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Role-Based Row &amp; Field ACL Compiler
                </h2>
                <p className="text-xs text-slate-500">
                  Supports <span className="font-mono">all</span> or predicates like{' '}
                  <span className="font-mono">department == Engineering &amp;&amp; amount &gt; 1000</span>.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedRole(r)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                    selectedRole === r
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {workspace.collections.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Create collections in Data Modeler to configure role permissions.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Collection</th>
                    <th className="py-2.5 px-3 text-center">Read</th>
                    <th className="py-2.5 px-3 text-center">Create</th>
                    <th className="py-2.5 px-3 text-center">Update</th>
                    <th className="py-2.5 px-3 text-center">Delete</th>
                    <th className="py-2.5 px-4">Row-Level Predicate</th>
                    <th className="py-2.5 px-4">Hidden Fields</th>
                    <th className="py-2.5 px-4">Read-Only Fields</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {workspace.collections.map((col) => {
                    const acl = getEffectiveACL(workspace, selectedRole, col.id);
                    return (
                      <tr key={col.id} className="align-top hover:bg-slate-50/50">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{col.name}</div>
                          <div className="font-mono text-[11px] text-slate-400">{col.id}</div>
                        </td>
                        {(['canRead', 'canCreate', 'canUpdate', 'canDelete'] as const).map(
                          (perm) => (
                            <td key={perm} className="py-3 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={acl[perm]}
                                onChange={(e) =>
                                  updateCollectionACL(col.id, { [perm]: e.target.checked })
                                }
                                className="w-4 h-4 rounded border-slate-300 text-blue-600"
                              />
                            </td>
                          )
                        )}
                        <td className="py-3 px-4">
                          <input
                            type="text"
                            value={acl.rowFilter}
                            onChange={(e) =>
                              updateCollectionACL(col.id, { rowFilter: e.target.value })
                            }
                            placeholder="all or field == value"
                            className="w-48 px-2.5 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1 max-w-[220px]">
                            {col.fields.map((f) => {
                              const active = acl.hiddenFields.includes(f.name);
                              return (
                                <button
                                  key={f.name}
                                  type="button"
                                  onClick={() =>
                                    toggleFieldFlag(col.id, f.name, 'hiddenFields')
                                  }
                                  className={`px-1.5 py-0.5 rounded border font-mono text-[11px] transition-colors ${
                                    active
                                      ? 'bg-rose-50 border-rose-300 text-rose-700 font-medium'
                                      : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  {f.name}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1 max-w-[220px]">
                            {col.fields.map((f) => {
                              const active = acl.readOnlyFields.includes(f.name);
                              return (
                                <button
                                  key={f.name}
                                  type="button"
                                  onClick={() =>
                                    toggleFieldFlag(col.id, f.name, 'readOnlyFields')
                                  }
                                  className={`px-1.5 py-0.5 rounded border font-mono text-[11px] transition-colors ${
                                    active
                                      ? 'bg-amber-50 border-amber-300 text-amber-800 font-medium'
                                      : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  {f.name}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Section 2: GitOps YAML / JSON Schema */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                GitOps Workspace Schema (Live Import / Export)
              </h3>
              <p className="text-xs text-slate-500">
                The complete application—collections, pages, blocks, rules, flows, and ACLs—is
                defined declaratively below.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                <FileUp className="w-3.5 h-3.5" />
                Load File
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" />
                Export .{schemaFormat}
              </button>

              {isDirty && (
                <button
                  type="button"
                  onClick={() => {
                    setSchemaText(serializeWorkspace(workspace, schemaFormat));
                    setIsDirty(false);
                    setSchemaMessage(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Discard
                </button>
              )}

              <button
                type="button"
                onClick={handleApplySchema}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
              >
                <Upload className="w-3.5 h-3.5" />
                Apply / Import Schema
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

          <div className="p-4 bg-slate-950">
            <textarea
              value={schemaText}
              onChange={(e) => {
                setSchemaText(e.target.value);
                setIsDirty(true);
              }}
              spellCheck={false}
              rows={18}
              className="w-full bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed focus:outline-none resize-y"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
