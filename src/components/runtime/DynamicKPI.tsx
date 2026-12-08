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

  const filterLower = String(cfg.filterValue ?? '').toLowerCase();
  const titleLower = block.title.toLowerCase();
  const accentBarCls =
    filterLower.includes('warn') ||
    filterLower.includes('pending') ||
    filterLower.includes('discrepancy') ||
    filterLower.includes('siu') ||
    titleLower.includes('warning') ||
    titleLower.includes('discrepanc') ||
    titleLower.includes('flagged')
      ? 'from-amber-500 to-rose-500'
      : filterLower.includes('approv') ||
        filterLower.includes('hired') ||
        filterLower.includes('verified') ||
        filterLower.includes('online') ||
        cfg.format === 'currency'
      ? 'from-emerald-500 to-teal-600'
      : 'from-blue-600 to-indigo-600';

  const metaLabel = cfg.filterField && cfg.filterValue
    ? `${cfg.filterValue} · ${collection.name}`
    : cfg.field
    ? `${cfg.aggregation.toUpperCase()} of ${cfg.field}`
    : collection.name;

  return (
    <div className="relative overflow-hidden bg-white border border-slate-200 rounded-xl p-5 h-full flex flex-col justify-between shadow-xs hover:shadow-sm hover:border-slate-300 transition-all">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accentBarCls}`} />
      <div className="flex items-start justify-between gap-2 pt-0.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
          {block.title}
        </span>
        {cfg.unit && (
          <span className="text-[11px] font-mono font-medium text-slate-400 shrink-0">
            {cfg.unit}
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums font-display">
          {formattedValue}
        </span>
      </div>
      <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between gap-2 truncate">
        <span className="truncate">{metaLabel}</span>
        <span className="font-mono text-[10px] text-slate-400 uppercase shrink-0">
          {records.length} rec
        </span>
      </div>
    </div>
  );
};
