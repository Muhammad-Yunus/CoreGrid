import React from 'react';
import { Lock } from 'lucide-react';
import { filterRecordsByACL, getEffectiveACL } from '../../engine/coreEngine';
import { ActorContext, CoreGridWorkspace, PageBlock, RoleId } from '../../types/coregrid';

interface DynamicKPIProps {
  block: PageBlock;
  workspace: CoreGridWorkspace;
  role: RoleId;
  actor?: ActorContext;
}

export const DynamicKPI: React.FC<DynamicKPIProps> = ({ block, workspace, role, actor }) => {
  const collection = workspace.collections.find((c) => c.id === block.collectionId);
  const aclActor = actor ?? role;
  const actorLabel = actor?.employeeName ? `${actor.employeeName} (${role})` : role;
  const acl = getEffectiveACL(workspace, aclActor, block.collectionId);

  if (!collection) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <p className="text-xs text-slate-500">Unbound KPI Block</p>
        <p className="text-sm font-medium text-slate-700 mt-1">Select a collection in Block Settings</p>
      </div>
    );
  }

  if (!acl.canRead) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">{block.title}</p>
          <p className="text-sm text-slate-400 mt-1">Restricted for {actorLabel}</p>
        </div>
        <Lock className="w-4 h-4 text-slate-400" />
      </div>
    );
  }

  let records = filterRecordsByACL(workspace, aclActor, collection.id);
  const cfg = block.kpiConfig ?? { aggregation: 'count', format: 'number' };

  if (cfg.filterField && cfg.filterValue !== undefined && cfg.filterValue !== '') {
    records = records.filter(
      (r) => String(r[cfg.filterField!] ?? '').toLowerCase() === cfg.filterValue!.toLowerCase()
    );
  }

  let computed = 0;
  if (cfg.aggregation === 'count') {
    computed = records.length;
  } else if (cfg.aggregation === 'sum' && cfg.field) {
    computed = records.reduce((acc, r) => acc + (Number(r[cfg.field!]) || 0), 0);
  } else if (cfg.aggregation === 'avg' && cfg.field) {
    const sum = records.reduce((acc, r) => acc + (Number(r[cfg.field!]) || 0), 0);
    computed = records.length > 0 ? Math.round(sum / records.length) : 0;
  }

  const formattedValue =
    cfg.format === 'currency'
      ? `$${computed.toLocaleString('en-US')}`
      : computed.toLocaleString('en-US');

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 h-full flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-600 truncate">{block.title}</span>
        <span className="text-xs text-slate-400 font-mono truncate">{collection.id}</span>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums font-display">
          {formattedValue}
        </span>
        {cfg.unit && <span className="text-xs font-medium text-slate-500">{cfg.unit}</span>}
      </div>
      <div className="mt-2 text-xs text-slate-500 flex items-center gap-1.5">
        <span>{cfg.aggregation.toUpperCase()}</span>
        {cfg.field && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{cfg.field}</span>
          </>
        )}
        {cfg.filterField && cfg.filterValue && (
          <>
            <span aria-hidden="true">·</span>
            <span>
              {cfg.filterField}={cfg.filterValue}
            </span>
          </>
        )}
      </div>
    </div>
  );
};
