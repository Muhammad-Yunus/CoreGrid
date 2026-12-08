import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Inbox,
  Info,
  Loader2,
  Maximize2,
  Plus,
  RotateCw,
  ShieldAlert,
  TrendingUp,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { filterRecordsByACL } from '../../../engine/coreEngine';
import { OrgGroup, PageBlock } from '../../../types/coregrid';
import { ContainerDropZone } from './GeneralLayoutNavWidgets';
import { ToastSeverity, WidgetRuntimeContext } from './sharedWidgetTypes';

// ======================== DATA DISPLAY (21 + CHART & GAUGE) ========================

export const AvatarWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const mode = String(p.mode ?? 'single');
  const name = String(p.name ?? 'Alex Chen');
  const role = String(p.role ?? 'Operations Lead');
  const shape = String(p.shape ?? 'circle');
  const status = String(p.status ?? 'online');
  const members = Array.isArray(p.groupMembers)
    ? (p.groupMembers as string[])
    : ['Alex C.', 'Siti R.', 'Budi S.', 'Maya K.'];

  const initials = (txt: string) =>
    txt
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');

  const bgPalette = ['bg-blue-600', 'bg-emerald-600', 'bg-indigo-600', 'bg-amber-600', 'bg-slate-700'];

  if (mode === 'group') {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-slate-700">{block.title}</span>
        <div className="flex items-center -space-x-2">
          {members.slice(0, 4).map((m, idx) => (
            <span
              key={`${m}_${idx}`}
              title={m}
              className={`w-8 h-8 ${shape === 'square' ? 'rounded-lg' : 'rounded-full'} ${
                bgPalette[idx % bgPalette.length]
              } text-white text-[11px] font-semibold flex items-center justify-center ring-2 ring-white`}
            >
              {initials(m)}
            </span>
          ))}
          {members.length > 4 && (
            <span
              className={`w-8 h-8 ${
                shape === 'square' ? 'rounded-lg' : 'rounded-full'
              } bg-slate-200 text-slate-700 text-[11px] font-mono font-semibold flex items-center justify-center ring-2 ring-white`}
            >
              +{members.length - 4}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 flex items-center gap-3">
      <div className="relative shrink-0">
        <div
          className={`w-10 h-10 ${
            shape === 'square' ? 'rounded-lg' : 'rounded-full'
          } bg-blue-600 text-white text-xs font-semibold flex items-center justify-center`}
        >
          {initials(name)}
        </div>
        {status !== 'none' && (
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-white ${
              status === 'online'
                ? 'bg-emerald-500'
                : status === 'busy'
                ? 'bg-rose-500'
                : 'bg-amber-400'
            }`}
          />
        )}
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-900 truncate">{name}</div>
        <div className="text-[11px] text-slate-500 truncate">{role}</div>
      </div>
    </div>
  );
};

export const BadgeWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Notifications');
  const count = Number(p.count ?? 5);
  const overflowCount = Number(p.overflowCount ?? 99);
  const dot = Boolean(p.dot);
  const status = String(p.status ?? 'processing');
  const statusText = String(p.statusText ?? 'Operational');

  const dotColor =
    status === 'success'
      ? 'bg-emerald-500'
      : status === 'error'
      ? 'bg-rose-500'
      : status === 'warning'
      ? 'bg-amber-500'
      : status === 'processing'
      ? 'bg-blue-600'
      : 'bg-slate-400';

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-xs text-slate-600">
        <span className="relative flex h-2.5 w-2.5">
          {status === 'processing' && (
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
          )}
          <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${dotColor}`} />
        </span>
        <span className="font-medium text-slate-800">{statusText}</span>
      </div>
      <div className="relative inline-flex items-center px-3 py-1.5 rounded-md bg-slate-100 text-xs font-medium text-slate-800">
        <span>{label}</span>
        {dot ? (
          <span className="ml-2 w-2 h-2 rounded-full bg-rose-600" />
        ) : (
          <span className="ml-2 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-mono font-semibold tabular-nums">
            {count > overflowCount ? `${overflowCount}+` : count}
          </span>
        )}
      </div>
    </div>
  );
};

export const CalendarWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const events = Array.isArray(p.events)
    ? (p.events as { day: number; title: string; tone?: string }[])
    : [];
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState<number>(today.getDate());

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const dayEvents = events.filter((e) => Number(e.day) === selectedDay);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-slate-900">{block.title} · {monthLabel}</h4>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="p-1 border border-slate-200 rounded hover:bg-slate-50"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="p-1 border border-slate-200 rounded hover:bg-slate-50"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, idx) => {
          if (day === null) return <div key={`empty_${idx}`} className="h-9" />;
          const hasEvt = events.find((e) => Number(e.day) === day);
          const isSel = selectedDay === day;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`h-9 rounded-md border text-xs font-mono tabular-nums flex flex-col items-center justify-center transition-colors ${
                isSel
                  ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                  : 'bg-white text-slate-700 border-slate-100 hover:bg-slate-50'
              }`}
            >
              <span>{day}</span>
              {hasEvt && (
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                    isSel
                      ? 'bg-white'
                      : hasEvt.tone === 'amber'
                      ? 'bg-amber-500'
                      : hasEvt.tone === 'emerald'
                      ? 'bg-emerald-500'
                      : hasEvt.tone === 'rose'
                      ? 'bg-rose-500'
                      : 'bg-blue-500'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-600 flex items-center justify-between">
        <span>Day {selectedDay} schedule:</span>
        <span className="font-medium text-slate-800">
          {dayEvents.length > 0 ? dayEvents.map((e) => e.title).join(', ') : 'No scheduled milestones'}
        </span>
      </div>
    </div>
  );
};

export const CardWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const subtitle = String(p.subtitle ?? '');
  const extraLabel = String(p.extraLabel ?? '');
  const bordered = p.bordered !== false;
  const hoverable = Boolean(p.hoverable);

  return (
    <div
      className={`bg-white rounded-xl overflow-hidden h-full flex flex-col ${
        bordered ? 'border border-slate-200' : ''
      } ${hoverable ? 'hover:shadow-md transition-shadow' : 'shadow-xs'}`}
    >
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-slate-900 truncate">{block.title}</h4>
          {subtitle && <p className="text-[11px] text-slate-500 truncate">{subtitle}</p>}
        </div>
        {extraLabel && (
          <button
            type="button"
            onClick={() => ctx.actions.onShowMessage('info', `${block.title}: ${extraLabel}`)}
            className="text-xs font-medium text-blue-600 hover:underline shrink-0"
          >
            {extraLabel}
          </button>
        )}
      </div>
      <div className="p-4 flex-1">
        <ContainerDropZone
          parentId={block.id}
          slotLabel={block.title || 'Card Body'}
          blocks={block.children ?? []}
          layoutHint="grid24"
          ctx={ctx}
          minHeightClass="min-h-[84px]"
        />
      </div>
    </div>
  );
};

export const CarouselWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const autoplay = Boolean(p.autoplay);
  const slides = Array.isArray(p.slides)
    ? (p.slides as { title: string; subtitle: string; accent: string; metric?: string }[])
    : [{ title: 'Slide 1', subtitle: 'Summary', accent: '#2563eb' }];
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!autoplay || slides.length <= 1) return;
    const id = setInterval(() => setIdx((i) => (i + 1) % slides.length), Number(p.intervalMs ?? 4500));
    return () => clearInterval(id);
  }, [autoplay, slides.length, p.intervalMs]);

  const current = slides[idx % slides.length] ?? slides[0];

  return (
    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 text-white">
      <div
        style={{ background: `linear-gradient(135deg, ${current.accent || '#1d4ed8'} 0%, #0f172a 100%)` }}
        className="px-6 py-7 min-h-[140px] flex flex-col justify-between transition-all"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h4 className="text-lg font-semibold tracking-tight font-display">{current.title}</h4>
            <p className="text-xs text-slate-200">{current.subtitle}</p>
          </div>
          {current.metric && (
            <span className="px-2.5 py-1 rounded bg-white/15 border border-white/20 text-xs font-mono font-semibold tabular-nums shrink-0">
              {current.metric}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between pt-4">
          <div className="flex items-center gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIdx(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === idx % slides.length ? 'w-6 bg-white' : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIdx((i) => (i - 1 + slides.length) % slides.length)}
              className="p-1 rounded bg-white/10 hover:bg-white/20"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIdx((i) => (i + 1) % slides.length)}
              className="p-1 rounded bg-white/10 hover:bg-white/20"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CollapseWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const accordion = Boolean(p.accordion);
  const panels = Array.isArray(p.panels)
    ? (p.panels as { key: string; title: string; summary?: string }[])
    : [{ key: 'panel_1', title: 'Panel 1', summary: 'Details' }];
  const [openKeys, setOpenKeys] = useState<string[]>([panels[0]?.key ?? 'panel_1']);

  const toggle = (key: string) => {
    setOpenKeys((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      return accordion ? [key] : [...prev, key];
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
      {panels.map((panel) => {
        const isOpen = openKeys.includes(panel.key);
        const slotChildren = block.slots?.[panel.key] ?? [];
        return (
          <div key={panel.key}>
            <button
              type="button"
              onClick={() => toggle(panel.key)}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left bg-slate-50/70 hover:bg-slate-50"
            >
              <span className="text-xs font-semibold text-slate-800">{panel.title}</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {isOpen && (
              <div className="p-4 space-y-2.5 bg-white">
                {panel.summary && <p className="text-xs text-slate-600">{panel.summary}</p>}
                {(slotChildren.length > 0 || ctx.uiDesignMode) && (
                  <ContainerDropZone
                    parentId={block.id}
                    slotKey={panel.key}
                    slotLabel={panel.title}
                    blocks={slotChildren}
                    layoutHint="vertical"
                    ctx={ctx}
                    minHeightClass="min-h-[56px]"
                  />
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const DescriptionsWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const bordered = p.bordered !== false;
  const cols = Number(p.columns ?? 2);
  const boundCol = ctx.workspace.collections.find((c) => c.id === block.collectionId);
  const boundRecords = block.collectionId ? filterRecordsByACL(ctx.workspace, ctx.actor, block.collectionId) : [];
  const firstRec = boundRecords[0];

  const items = useMemo(() => {
    if (boundCol && firstRec) {
      return boundCol.fields.slice(0, 6).map((f) => ({
        label: f.label,
        value: firstRec[f.name] !== undefined && firstRec[f.name] !== null ? String(firstRec[f.name]) : '—',
      }));
    }
    return Array.isArray(p.items) ? (p.items as { label: string; value: string }[]) : [];
  }, [boundCol, firstRec, p.items]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <h4 className="text-xs font-semibold text-slate-800">{block.title}</h4>
        {boundCol && (
          <span className="text-[10px] font-mono text-slate-400">
            {boundCol.name} · Latest Record
          </span>
        )}
      </div>
      <div
        className={`grid ${cols === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'} ${
          bordered ? 'divide-y sm:divide-y-0 sm:gap-px bg-slate-200' : 'p-4 gap-3'
        }`}
      >
        {items.map((it, idx) => (
          <div
            key={`${it.label}_${idx}`}
            className={`${bordered ? 'bg-white px-4 py-2.5' : ''}`}
          >
            <div className="text-[11px] text-slate-500">{it.label}</div>
            <div className="text-xs font-medium text-slate-900 mt-0.5 break-words">{it.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const EmptyWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const description = String(p.description ?? 'No data available');
  const ctaLabel = String(p.ctaLabel ?? 'Add Record');
  const showCta = p.showCta !== false;

  return (
    <div className="bg-white border border-dashed border-slate-300 rounded-xl p-6 text-center space-y-2">
      <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
      <p className="text-xs font-medium text-slate-600">{description}</p>
      {showCta && (
        <button
          type="button"
          onClick={() => ctx.actions.onShowMessage('info', `${ctaLabel} clicked`)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{ctaLabel}</span>
        </button>
      )}
    </div>
  );
};

export const ImageWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const caption = String(p.caption ?? block.title ?? 'Image Preview');
  const src = String(p.src ?? '').trim();
  const previewable = p.previewable !== false;
  const [openLightbox, setOpenLightbox] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);

  const safeSrc =
    src && (/^https?:\/\//i.test(src) || /^data:image\//i.test(src) || src.startsWith('/assets/'))
      ? src
      : '';

  const preset = String(p.preset ?? '').toLowerCase();
  const captionLower = caption.toLowerCase();
  const resolvedPreset =
    preset ||
    (captionLower.includes('penthouse') || captionLower.includes('suite') || captionLower.includes('hotel')
      ? 'hotel_suite'
      : captionLower.includes('preview') || captionLower.includes('zoom') || captionLower.includes('ui')
      ? 'styleguide'
      : 'blueprint');

  const renderPresetSvg = () => {
    if (resolvedPreset === 'hotel_suite') {
      return (
        <svg
          viewBox="0 0 400 180"
          className="w-full h-44 bg-gradient-to-br from-stone-900 via-amber-950 to-stone-900"
          role="img"
          aria-label={caption}
        >
          <defs>
            <linearGradient id={`gold_${block.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fde68a" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#d97706" stopOpacity="0.25" />
            </linearGradient>
          </defs>
          <rect x="24" y="20" width="352" height="140" rx="10" fill="rgba(28,25,23,0.65)" stroke="#b45309" strokeOpacity="0.6" strokeWidth="1.2" />
          <path d="M 54 140 L 54 68 A 42 42 0 0 1 138 68 L 138 140 Z" fill="url(#gold_${block.id})" fillOpacity="0.22" stroke="#f59e0b" strokeWidth="1.5" />
          <line x1="96" y1="26" x2="96" y2="140" stroke="#fbbf24" strokeOpacity="0.35" strokeWidth="1" />
          <rect x="162" y="42" width="190" height="58" rx="6" fill="rgba(180,83,9,0.18)" stroke="#d97706" strokeOpacity="0.55" strokeWidth="1" />
          <rect x="162" y="110" width="90" height="30" rx="5" fill="rgba(245,158,11,0.16)" stroke="#fbbf24" strokeOpacity="0.4" strokeWidth="1" />
          <rect x="262" y="110" width="90" height="30" rx="5" fill="rgba(245,158,11,0.12)" stroke="#fbbf24" strokeOpacity="0.4" strokeWidth="1" />
          <text x="176" y="64" fill="#fef3c7" fontSize="10" fontFamily="sans-serif" fontWeight="600" letterSpacing="1.2">
            PRESIDENTIAL PENTHOUSE · 1201
          </text>
          <text x="176" y="82" fill="#fcd34d" fontSize="9.5" fontFamily="monospace">
            185 m² · SKY TERRACE · $850/NIGHT
          </text>
          <text x="176" y="129" fill="#fde68a" fontSize="9" fontFamily="monospace">
            VIP CHECKED IN
          </text>
          <text x="276" y="129" fill="#fde68a" fontSize="9" fontFamily="monospace">
            BUTLER ACTIVE
          </text>
        </svg>
      );
    }

    if (resolvedPreset === 'styleguide') {
      return (
        <svg
          viewBox="0 0 400 180"
          className="w-full h-44 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100"
          role="img"
          aria-label={caption}
        >
          <defs>
            <pattern id={`sggrid_${block.id}`} width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M 16 0 L 0 0 0 16" fill="none" stroke="rgba(79,70,229,0.08)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="400" height="180" fill={`url(#sggrid_${block.id})`} />
          <rect x="28" y="22" width="344" height="136" rx="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
          <rect x="44" y="38" width="92" height="104" rx="6" fill="#eff6ff" stroke="#93c5fd" strokeWidth="1" />
          <rect x="150" y="38" width="206" height="44" rx="6" fill="#eef2ff" stroke="#a5b4fc" strokeWidth="1" />
          <rect x="150" y="94" width="98" height="48" rx="6" fill="#f0fdf4" stroke="#86efac" strokeWidth="1" />
          <rect x="258" y="94" width="98" height="48" rx="6" fill="#fffbeb" stroke="#fcd34d" strokeWidth="1" />
          <text x="58" y="64" fill="#1e3a8a" fontSize="10" fontFamily="monospace" fontWeight="700">
            24-COL GRID
          </text>
          <text x="164" y="64" fill="#312e81" fontSize="10.5" fontFamily="sans-serif" fontWeight="600">
            CoreGrid Modular Component Canvas
          </text>
          <text x="164" y="122" fill="#166534" fontSize="9.5" fontFamily="monospace">
            KPI · CHART
          </text>
          <text x="272" y="122" fill="#92400e" fontSize="9.5" fontFamily="monospace">
            FORM · FLOW
          </text>
        </svg>
      );
    }

    return (
      <svg
        viewBox="0 0 400 180"
        className="w-full h-44 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950"
        role="img"
        aria-label={caption}
      >
        <defs>
          <pattern id={`grid_${block.id}`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="400" height="180" fill={`url(#grid_${block.id})`} />
        <rect x="44" y="34" width="140" height="92" rx="8" fill="rgba(37,99,235,0.22)" stroke="#60a5fa" strokeWidth="1.5" />
        <rect x="216" y="54" width="140" height="72" rx="8" fill="rgba(15,118,110,0.25)" stroke="#2dd4bf" strokeWidth="1.5" />
        <path d="M 184 80 L 216 90" stroke="#93c5fd" strokeWidth="2" strokeDasharray="4 3" />
        <circle cx="72" cy="60" r="8" fill="#60a5fa" />
        <circle cx="244" cy="80" r="8" fill="#2dd4bf" />
        <text x="64" y="106" fill="#e2e8f0" fontSize="11" fontFamily="monospace">
          NODE CLUSTER A
        </text>
        <text x="236" y="110" fill="#ccfbf1" fontSize="11" fontFamily="monospace">
          EDGE TELEMETRY
        </text>
      </svg>
    );
  };

  const graphic = safeSrc ? (
    <img src={safeSrc} alt={caption} className="w-full h-44 object-cover" />
  ) : (
    renderPresetSvg()
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="relative group">
        {graphic}
        {previewable && (
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setRot(0);
              setOpenLightbox(true);
            }}
            className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900/75 text-white text-[11px] font-medium opacity-90 hover:bg-slate-900"
          >
            <Maximize2 className="w-3 h-3" />
            Preview
          </button>
        )}
      </div>
      <div className="px-3.5 py-2 text-xs text-slate-600 border-t border-slate-100">{caption}</div>

      {openLightbox && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 flex flex-col items-center justify-center p-4">
          <div className="flex items-center gap-2 mb-3 bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg text-white text-xs">
            <button type="button" onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))} className="p-1 hover:text-blue-300">
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="font-mono tabular-nums">{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => setZoom((z) => Math.min(2, z + 0.2))} className="p-1 hover:text-blue-300">
              <ZoomIn className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setRot((r) => (r + 90) % 360)} className="p-1 hover:text-blue-300">
              <RotateCw className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setOpenLightbox(false)} className="p-1 hover:text-rose-300 ml-2">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div
            style={{ transform: `scale(${zoom}) rotate(${rot}deg)` }}
            className="max-w-2xl w-full rounded-xl overflow-hidden shadow-2xl transition-transform bg-white"
          >
            {graphic}
          </div>
        </div>
      )}
    </div>
  );
};

export const ListWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const boundCol = ctx.workspace.collections.find((c) => c.id === block.collectionId);
  const boundRecords = block.collectionId
    ? filterRecordsByACL(ctx.workspace, ctx.actor, block.collectionId)
    : [];

  const items = useMemo(() => {
    if (boundCol && boundRecords.length > 0) {
      const secondaryField = boundCol.fields.find((f) => f.name !== boundCol.displayField);
      return boundRecords.slice(0, 8).map((r) => ({
        title: String(r[boundCol.displayField] ?? r.id),
        description: secondaryField ? `${secondaryField.label}: ${String(r[secondaryField.name] ?? '—')}` : r.id,
        meta: String(r.status ?? r.tier ?? 'Record'),
      }));
    }
    return Array.isArray(p.items)
      ? (p.items as { title: string; description: string; meta?: string }[])
      : [];
  }, [boundCol, boundRecords, p.items]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <h4 className="text-xs font-semibold text-slate-800">{block.title}</h4>
        <span className="text-[11px] font-mono text-slate-400 tabular-nums">{items.length} items</span>
      </div>
      <div className="divide-y divide-slate-100">
        {items.map((it, idx) => (
          <div key={idx} className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-7 h-7 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold flex items-center justify-center shrink-0">
                {it.title[0]?.toUpperCase() ?? '#'}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 truncate">{it.title}</div>
                <div className="text-[11px] text-slate-500 truncate">{it.description}</div>
              </div>
            </div>
            {it.meta && (
              <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded shrink-0">
                {it.meta}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const PopoverWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const triggerLabel = String(p.triggerLabel ?? 'Inspect Info');
  const popoverTitle = String(p.popoverTitle ?? 'Details');
  const popoverContent = String(p.popoverContent ?? 'Contextual card details');
  const triggerMode = String(p.triggerMode ?? 'click');
  const [open, setOpen] = useState(false);

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => {
        if (triggerMode === 'hover') setOpen(true);
      }}
      onMouseLeave={() => {
        if (triggerMode === 'hover') setOpen(false);
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 hover:bg-slate-50"
      >
        <Info className="w-3.5 h-3.5 text-blue-600" />
        <span>{triggerLabel}</span>
      </button>
      {open && (
        <div className="absolute z-30 left-0 mt-2 w-64 bg-white border border-slate-200 rounded-lg shadow-xl p-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-1.5">
            <span className="text-xs font-semibold text-slate-900">{popoverTitle}</span>
            <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-700">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{popoverContent}</p>
        </div>
      )}
    </div>
  );
};

export const QRCodeWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const value = String(p.value ?? 'COREGRID://ASSET/001');
  const size = Math.max(88, Math.min(200, Number(p.size ?? 128)));
  const fgColor = String(p.fgColor ?? '#0f172a');
  const status = String(p.status ?? 'active');
  const caption = String(p.caption ?? value);

  const gridSize = 21;
  const matrix = useMemo(() => {
    let seed = 2166136261;
    for (let i = 0; i < value.length; i++) {
      seed ^= value.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    const cells: boolean[][] = Array.from({ length: gridSize }, () =>
      Array.from({ length: gridSize }, () => false)
    );
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          cells[r0 + r][c0 + c] = border || inner;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, gridSize - 7);
    drawFinder(gridSize - 7, 0);

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c >= gridSize - 8) || (r >= gridSize - 8 && c < 8);
        if (inFinder) continue;
        seed = Math.imul(seed ^ (r * 31 + c * 17), 16777619);
        cells[r][c] = (seed >>> 28) % 2 === 0;
      }
    }
    return cells;
  }, [value]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center text-center gap-2">
      <div className="relative p-2 bg-white border border-slate-200 rounded-lg">
        <svg width={size} height={size} viewBox={`0 0 ${gridSize} ${gridSize}`} shapeRendering="crispEdges">
          <rect width={gridSize} height={gridSize} fill="#ffffff" />
          {matrix.map((row, r) =>
            row.map((on, c) =>
              on ? <rect key={`${r}_${c}`} x={c} y={r} width={1} height={1} fill={fgColor} /> : null
            )
          )}
        </svg>
        {status !== 'active' && (
          <div className="absolute inset-0 bg-white/85 flex items-center justify-center text-xs font-semibold text-slate-700">
            {status === 'loading' ? 'Generating...' : 'QR Expired'}
          </div>
        )}
      </div>
      <div className="text-[11px] font-mono text-slate-500 break-all max-w-full">{caption}</div>
    </div>
  );
};

export const SegmentedWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const options = Array.isArray(p.options) ? (p.options as string[]) : ['Daily', 'Weekly', 'Monthly'];
  const fullWidth = Boolean(p.block);
  const [val, setVal] = useState(String(p.defaultValue ?? options[0] ?? ''));

  return (
    <div
      className={`inline-flex p-1 bg-slate-100 border border-slate-200 rounded-lg ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      {options.map((opt) => {
        const active = val === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => setVal(opt)}
            className={`${fullWidth ? 'flex-1' : ''} px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
              active ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
};

export const StatisticWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const boundRecords = block.collectionId
    ? filterRecordsByACL(ctx.workspace, ctx.actor, block.collectionId)
    : [];
  const rawValue = block.collectionId ? boundRecords.length : Number(p.value ?? 0);
  const precision = Number(p.precision ?? 0);
  const prefix = String(p.prefix ?? '');
  const suffix = String(p.suffix ?? '');
  const trend = String(p.trend ?? '');
  const dir = String(p.trendDirection ?? 'up');

  const formatted = Number.isFinite(rawValue)
    ? rawValue.toLocaleString('en-US', {
        minimumFractionDigits: precision,
        maximumFractionDigits: precision,
      })
    : String(p.value ?? '0');

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-2 h-full">
      <div className="text-xs font-medium text-slate-500 truncate">{block.title}</div>
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
          {prefix}
          {formatted}
          {suffix && <span className="text-sm font-medium text-slate-500 ml-1">{suffix}</span>}
        </div>
        {trend && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-mono font-semibold tabular-nums ${
              dir === 'down' ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {dir === 'down' ? (
              <ArrowDownRight className="w-3.5 h-3.5" />
            ) : (
              <ArrowUpRight className="w-3.5 h-3.5" />
            )}
            {trend}
          </span>
        )}
      </div>
    </div>
  );
};

export const StaticTableWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const columns = Array.isArray(p.columns) ? (p.columns as string[]) : ['Name', 'Status'];
  const rows = Array.isArray(p.rows) ? (p.rows as Record<string, unknown>[]) : [];
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const sorted = useMemo(() => {
    if (!sortCol) return rows;
    return [...rows].sort((a, b) => {
      const av = String(a[sortCol] ?? '');
      const bv = String(b[sortCol] ?? '');
      return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    });
  }, [rows, sortCol, sortAsc]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <h4 className="text-xs font-semibold text-slate-800">{block.title}</h4>
        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
          {selectedIds.length > 0 ? `${selectedIds.length} selected · ` : ''}
          {rows.length} rows
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-slate-50/70 border-b border-slate-200">
            <tr>
              <th className="px-3 py-2 w-8">
                <input
                  type="checkbox"
                  checked={rows.length > 0 && selectedIds.length === rows.length}
                  onChange={() =>
                    setSelectedIds(
                      selectedIds.length === rows.length
                        ? []
                        : rows.map((r, i) => String(r.id ?? i))
                    )
                  }
                />
              </th>
              {columns.map((col) => (
                <th key={col} className="px-3 py-2 font-semibold text-slate-600">
                  <button
                    type="button"
                    onClick={() => {
                      if (sortCol === col) setSortAsc((s) => !s);
                      else {
                        setSortCol(col);
                        setSortAsc(true);
                      }
                    }}
                    className="hover:text-blue-600"
                  >
                    {col} {sortCol === col ? (sortAsc ? '↑' : '↓') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sorted.map((row, idx) => {
              const rid = String(row.id ?? idx);
              return (
                <tr key={rid} className="hover:bg-slate-50">
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(rid)}
                      onChange={() =>
                        setSelectedIds((prev) =>
                          prev.includes(rid) ? prev.filter((x) => x !== rid) : [...prev, rid]
                        )
                      }
                    />
                  </td>
                  {columns.map((col) => (
                    <td key={col} className="px-3 py-2 text-slate-700 font-mono tabular-nums">
                      {String(row[col] ?? '—')}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const TagWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const closable = p.closable !== false;
  const editable = Boolean(p.editable);
  const tags = Array.isArray(p.tags) ? (p.tags as { text: string; tone?: string }[]) : [];
  const [newTag, setNewTag] = useState('');

  const toneCls = (tone?: string) =>
    tone === 'emerald'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : tone === 'amber'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : tone === 'rose'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : tone === 'blue'
      ? 'bg-blue-50 text-blue-700 border-blue-200'
      : 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center gap-1.5">
      {tags.map((t, idx) => (
        <span
          key={`${t.text}_${idx}`}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-medium ${toneCls(
            t.tone
          )}`}
        >
          <span>{t.text}</span>
          {closable && (
            <button
              type="button"
              onClick={() =>
                ctx.onUpdateBlock({
                  ...block,
                  props: { ...p, tags: tags.filter((_, i) => i !== idx) },
                })
              }
              className="hover:opacity-70"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </span>
      ))}
      {editable && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTag.trim()) return;
            ctx.onUpdateBlock({
              ...block,
              props: { ...p, tags: [...tags, { text: newTag.trim(), tone: 'blue' }] },
            });
            setNewTag('');
          }}
          className="inline-flex items-center"
        >
          <input
            type="text"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            placeholder="+ New tag"
            className="w-24 px-2 py-0.5 text-xs border border-dashed border-slate-300 rounded focus:outline-none focus:border-blue-500"
          />
        </form>
      )}
    </div>
  );
};

export const TimelineWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const bindFlowLogs = Boolean(p.bindFlowLogs);

  const items = useMemo(() => {
    if (bindFlowLogs && ctx.workspace.executionLogs.length > 0) {
      return ctx.workspace.executionLogs.slice(0, 5).map((log) => ({
        time: new Date(log.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        title: `${log.flowName} (${log.status})`,
        detail: `${log.triggerEvent} · record ${log.recordId}`,
        tone: log.status === 'FAILED' ? 'rose' : log.status === 'SUCCESS' ? 'emerald' : 'amber',
      }));
    }
    return Array.isArray(p.items)
      ? (p.items as { time: string; title: string; detail: string; tone?: string }[])
      : [];
  }, [bindFlowLogs, ctx.workspace.executionLogs, p.items]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-slate-800">{block.title}</h4>
        {bindFlowLogs && <span className="text-[10px] font-mono text-blue-600">Live Flow Feed</span>}
      </div>
      <div className="space-y-3">
        {items.map((it, idx) => (
          <div key={idx} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                  it.tone === 'emerald'
                    ? 'bg-emerald-500'
                    : it.tone === 'rose'
                    ? 'bg-rose-500'
                    : it.tone === 'amber'
                    ? 'bg-amber-500'
                    : 'bg-blue-600'
                }`}
              />
              {idx < items.length - 1 && <span className="w-px flex-1 bg-slate-200 my-1" />}
            </div>
            <div className="pb-2 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-900">{it.title}</span>
                <span className="text-[10px] font-mono text-slate-400">{it.time}</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">{it.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const TooltipWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const label = String(p.label ?? 'Hover for details');
  const tooltipText = String(p.tooltipText ?? 'Helpful context');
  const [visible, setVisible] = useState(false);

  return (
    <div
      className="relative inline-flex items-center gap-1.5 text-xs text-slate-700"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      <button
        type="button"
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50"
      >
        <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
        <span>{label}</span>
      </button>
      {visible && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 px-2.5 py-1.5 rounded bg-slate-900 text-white text-[11px] shadow-lg z-30">
          {tooltipText}
        </div>
      )}
    </div>
  );
};

export const TourWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const triggerLabel = String(p.triggerLabel ?? 'Start Guided Tour');
  const steps = Array.isArray(p.steps)
    ? (p.steps as { title: string; description: string }[])
    : [{ title: 'Step 1', description: 'Welcome' }];
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);

  const cur = steps[idx] ?? steps[0];

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setIdx(0);
          setOpen(true);
        }}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
      >
        <Info className="w-3.5 h-3.5" />
        <span>{triggerLabel}</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-semibold text-indigo-600">
                TOUR STEP {idx + 1} / {steps.length}
              </span>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900">{cur.title}</h4>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{cur.description}</p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded disabled:opacity-40"
              >
                Previous
              </button>
              {idx < steps.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setIdx((i) => i + 1)}
                  className="px-3.5 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded hover:bg-indigo-700"
                >
                  Next
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded hover:bg-emerald-700"
                >
                  Finish Tour
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface TreeDataNode {
  id: string;
  label: string;
  children?: TreeDataNode[];
}

function buildOrgTreeNodes(groups: OrgGroup[]): TreeDataNode[] {
  const map = new Map<string, TreeDataNode>();
  groups.forEach((g) => map.set(g.id, { id: g.id, label: `${g.name} (${g.level})`, children: [] }));
  const roots: TreeDataNode[] = [];
  groups.forEach((g) => {
    const n = map.get(g.id)!;
    if (g.parentGroupId && map.has(g.parentGroupId)) map.get(g.parentGroupId)!.children!.push(n);
    else roots.push(n);
  });
  return roots;
}

export const TreeWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const checkable = Boolean(p.checkable);
  const bindOrgGroups = Boolean(p.bindOrgGroups);
  const nodes: TreeDataNode[] = useMemo(() => {
    if (bindOrgGroups && (ctx.workspace.orgGroups?.length ?? 0) > 0) {
      return buildOrgTreeNodes(ctx.workspace.orgGroups ?? []);
    }
    return Array.isArray(p.nodes) ? (p.nodes as TreeDataNode[]) : [];
  }, [bindOrgGroups, ctx.workspace.orgGroups, p.nodes]);

  const [expanded, setExpanded] = useState<string[]>(() => nodes.map((n) => n.id));
  const [checked, setChecked] = useState<string[]>([]);

  const renderNode = (node: TreeDataNode, depth = 0) => {
    const hasKids = Boolean(node.children && node.children.length > 0);
    const isExp = expanded.includes(node.id);
    return (
      <div key={node.id}>
        <div
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          className="flex items-center gap-1.5 py-1 pr-2 rounded hover:bg-slate-50 text-xs"
        >
          {hasKids ? (
            <button
              type="button"
              onClick={() =>
                setExpanded((prev) =>
                  prev.includes(node.id) ? prev.filter((k) => k !== node.id) : [...prev, node.id]
                )
              }
              className="p-0.5 text-slate-400 hover:text-slate-700"
            >
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExp ? '' : '-rotate-90'}`} />
            </button>
          ) : (
            <span className="w-4" />
          )}
          {checkable && (
            <input
              type="checkbox"
              checked={checked.includes(node.id)}
              onChange={() =>
                setChecked((prev) =>
                  prev.includes(node.id) ? prev.filter((k) => k !== node.id) : [...prev, node.id]
                )
              }
              className="rounded border-slate-300 text-blue-600"
            />
          )}
          <span className="text-slate-800 truncate">{node.label}</span>
        </div>
        {hasKids && isExp && node.children!.map((c) => renderNode(c, depth + 1))}
      </div>
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
      <div className="text-xs font-semibold text-slate-800 px-1">{block.title}</div>
      <div>{nodes.map((n) => renderNode(n, 0))}</div>
    </div>
  );
};

export const TreeMapWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const items = Array.isArray(p.items)
    ? (p.items as { label: string; value: number; color: string }[])
    : [];
  const total = Math.max(1, items.reduce((acc, i) => acc + Math.max(1, Number(i.value) || 0), 0));
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-slate-800">{block.title}</h4>
        <span className="text-[11px] font-mono text-slate-500 tabular-nums">
          Total: {total.toLocaleString('en-US')}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 h-44">
        {items.map((item) => {
          const pct = Math.max(12, Math.round((item.value / total) * 100));
          return (
            <div
              key={item.label}
              onMouseEnter={() => setHovered(item.label)}
              onMouseLeave={() => setHovered(null)}
              style={{ flexBasis: `${pct}%`, flexGrow: item.value, backgroundColor: item.color || '#2563eb' }}
              className={`rounded-lg p-2.5 text-white flex flex-col justify-between transition-opacity ${
                hovered && hovered !== item.label ? 'opacity-75' : 'opacity-100'
              }`}
            >
              <span className="text-xs font-semibold truncate">{item.label}</span>
              <span className="text-xs font-mono tabular-nums">
                {item.value.toLocaleString()} ({Math.round((item.value / total) * 100)}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ChartWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const chartType = String(p.chartType ?? 'bar');
  const groupField = String(p.groupField ?? '');
  const valueField = String(p.valueField ?? '');
  const palette = ['#2563eb', '#0f766e', '#4f46e5', '#d97706', '#0284c7', '#64748b'];

  const series = useMemo(() => {
    const boundCol = ctx.workspace.collections.find((c) => c.id === block.collectionId);
    if (boundCol && groupField) {
      const records = filterRecordsByACL(ctx.workspace, ctx.actor, boundCol.id);
      const map = new Map<string, number>();
      records.forEach((r) => {
        const key = String(r[groupField] ?? 'Other');
        const add = valueField ? Number(r[valueField] ?? 0) : 1;
        map.set(key, (map.get(key) ?? 0) + (Number.isFinite(add) ? add : 0));
      });
      const built = Array.from(map.entries()).map(([label, value], i) => ({
        label,
        value,
        color: palette[i % palette.length],
      }));
      if (built.length > 0) return built;
    }
    return Array.isArray(p.series)
      ? (p.series as { label: string; value: number; color?: string }[])
      : [{ label: 'A', value: 40, color: '#2563eb' }];
  }, [block.collectionId, ctx.workspace, ctx.actor, groupField, valueField, p.series]);

  const maxVal = Math.max(1, ...series.map((s) => Number(s.value) || 0));
  const totalVal = Math.max(1, series.reduce((a, s) => a + (Number(s.value) || 0), 0));

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-blue-600" />
          <h4 className="text-xs font-semibold text-slate-900">{block.title}</h4>
        </div>
        <span className="text-[10px] font-mono uppercase text-slate-400">{chartType} chart</span>
      </div>

      {(chartType === 'pie' || chartType === 'donut') ? (
        <div className="flex flex-col sm:flex-row items-center gap-5 py-2">
          <svg viewBox="0 0 120 120" className="w-36 h-36 shrink-0">
            {(() => {
              let acc = 0;
              const radius = 44;
              const circ = 2 * Math.PI * radius;
              return series.map((s, idx) => {
                const frac = Math.max(0, Number(s.value) || 0) / totalVal;
                const dash = frac * circ;
                const offset = -acc * circ;
                acc += frac;
                return (
                  <circle
                    key={s.label}
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="transparent"
                    stroke={s.color || palette[idx % palette.length]}
                    strokeWidth={chartType === 'donut' ? 18 : 44}
                    strokeDasharray={`${dash} ${circ}`}
                    strokeDashoffset={offset}
                    transform="rotate(-90 60 60)"
                  />
                );
              });
            })()}
          </svg>
          <div className="flex-1 w-full space-y-1.5">
            {series.map((s, idx) => (
              <div key={s.label} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-700">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: s.color || palette[idx % palette.length] }}
                  />
                  <span>{s.label}</span>
                </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {s.value.toLocaleString()} ({Math.round((s.value / totalVal) * 100)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : chartType === 'line' || chartType === 'area' ? (
        <div className="space-y-2">
          <svg viewBox="0 0 320 130" className="w-full h-36 overflow-visible">
            <line x1="0" y1="110" x2="320" y2="110" stroke="#e2e8f0" strokeWidth="1" />
            <line x1="0" y1="60" x2="320" y2="60" stroke="#f1f5f9" strokeWidth="1" />
            {(() => {
              const pts = series.map((s, i) => {
                const x = series.length === 1 ? 160 : (i / (series.length - 1)) * 300 + 10;
                const y = 105 - (Math.max(0, Number(s.value) || 0) / maxVal) * 90;
                return { x, y, s };
              });
              const linePath = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
              const areaPath = `${linePath} L ${pts[pts.length - 1].x} 110 L ${pts[0].x} 110 Z`;
              return (
                <>
                  {chartType === 'area' && <path d={areaPath} fill="rgba(37,99,235,0.14)" />}
                  <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" />
                  {pts.map((pt) => (
                    <g key={pt.s.label}>
                      <circle cx={pt.x} cy={pt.y} r="4" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
                      <text x={pt.x} y="125" textAnchor="middle" fontSize="10" fill="#64748b">
                        {pt.s.label}
                      </text>
                    </g>
                  ))}
                </>
              );
            })()}
          </svg>
        </div>
      ) : (
        <div className="space-y-2 pt-1">
          <div className="grid gap-2 items-end h-36" style={{ gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))` }}>
            {series.map((s, idx) => {
              const heightPct = Math.max(8, Math.round((Number(s.value) / maxVal) * 100));
              return (
                <div key={s.label} className="h-full flex flex-col items-center justify-end gap-1">
                  <span className="text-[10px] font-mono font-semibold text-slate-600 tabular-nums">
                    {s.value}
                  </span>
                  <div
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: s.color || palette[idx % palette.length],
                    }}
                    className="w-full max-w-[44px] rounded-t-md transition-all"
                  />
                  <span className="text-[11px] text-slate-600 truncate max-w-full">{s.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const GaugeWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const min = Number(p.min ?? 0);
  const max = Math.max(min + 1, Number(p.max ?? 100));
  const unit = String(p.unit ?? '%');
  const label = String(p.label ?? block.title ?? 'Gauge');
  const boundCount = block.collectionId
    ? filterRecordsByACL(ctx.workspace, ctx.actor, block.collectionId).length
    : null;
  const rawVal = boundCount !== null ? Math.min(max, boundCount) : Number(p.value ?? 72);
  const clamped = Math.max(min, Math.min(max, rawVal));
  const ratio = (clamped - min) / (max - min);
  const warningTh = Number(p.warningThreshold ?? 50);
  const goodTh = Number(p.goodThreshold ?? 80);

  const strokeColor =
    clamped >= goodTh ? '#0f766e' : clamped >= warningTh ? '#d97706' : '#dc2626';

  const r = 56;
  const halfCirc = Math.PI * r;
  const arcLen = ratio * halfCirc;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 h-full flex flex-col items-center justify-between text-center shadow-xs">
      <div className="text-xs font-semibold text-slate-800">{block.title}</div>
      <div className="relative w-40 h-24 mt-2">
        <svg viewBox="0 0 140 80" className="w-full h-full">
          <path
            d="M 14 70 A 56 56 0 0 1 126 70"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M 14 70 A 56 56 0 0 1 126 70"
            fill="none"
            stroke={strokeColor}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${arcLen} ${halfCirc}`}
          />
        </svg>
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
          <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {clamped}
            {unit}
          </span>
        </div>
      </div>
      <div className="text-[11px] text-slate-500 mt-1">{label}</div>
    </div>
  );
};

// ======================== FEEDBACK (11) ========================

export const AlertWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const severity = String(p.severity ?? 'info') as ToastSeverity;
  const message = String(p.message ?? block.title ?? 'Alert');
  const description = String(p.description ?? '');
  const closable = Boolean(p.closable);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const styles: Record<ToastSeverity, { box: string; Icon: React.FC<{ className?: string }> }> = {
    info: { box: 'bg-blue-50 border-blue-200 text-blue-900', Icon: Info },
    success: { box: 'bg-emerald-50 border-emerald-200 text-emerald-900', Icon: CheckCircle2 },
    warning: { box: 'bg-amber-50 border-amber-200 text-amber-900', Icon: AlertTriangle },
    error: { box: 'bg-rose-50 border-rose-200 text-rose-900', Icon: XCircle },
  };
  const cfg = styles[severity] ?? styles.info;
  const Icon = cfg.Icon;

  return (
    <div className={`border rounded-lg px-4 py-3 flex items-start justify-between gap-3 ${cfg.box}`}>
      <div className="flex items-start gap-2.5">
        <Icon className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <div className="text-xs font-semibold">{message}</div>
          {description && <div className="text-[11px] opacity-85 mt-0.5">{description}</div>}
        </div>
      </div>
      {closable && (
        <button type="button" onClick={() => setDismissed(true)} className="opacity-60 hover:opacity-100">
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

export const DrawerWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const triggerLabel = String(p.triggerLabel ?? 'Open Drawer');
  const drawerTitle = String(p.drawerTitle ?? block.title ?? 'Drawer');
  const bodyText = String(p.bodyText ?? '');
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-md hover:bg-slate-50"
      >
        {triggerLabel}
      </button>
      {ctx.uiDesignMode && !open && (
        <div className="mt-2">
          <ContainerDropZone
            parentId={block.id}
            slotLabel="Drawer Content"
            blocks={block.children ?? []}
            layoutHint="vertical"
            ctx={ctx}
            minHeightClass="min-h-[54px]"
          />
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 flex justify-end">
          <div className="bg-white w-full max-w-md h-full border-l border-slate-200 shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-900">{drawerTitle}</h4>
              <button type="button" onClick={() => setOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {bodyText && <p className="text-xs text-slate-600">{bodyText}</p>}
              <ContainerDropZone
                parentId={block.id}
                slotLabel="Drawer Body"
                blocks={block.children ?? []}
                layoutHint="vertical"
                ctx={ctx}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const MessageWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const buttonLabel = String(p.buttonLabel ?? 'Show Message');
  const severity = (p.severity ?? 'success') as ToastSeverity;
  const content = String(p.content ?? 'Message dispatched!');

  return (
    <button
      type="button"
      onClick={() => ctx.actions.onShowMessage(severity, content)}
      className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-md hover:bg-slate-50"
    >
      {buttonLabel}
    </button>
  );
};

export const ModalWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const triggerLabel = String(p.triggerLabel ?? 'Open Modal');
  const modalTitle = String(p.modalTitle ?? block.title ?? 'Confirm');
  const bodyText = String(p.bodyText ?? '');
  const okText = String(p.okText ?? 'Confirm');
  const cancelText = String(p.cancelText ?? 'Cancel');
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="px-3.5 py-2 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700"
      >
        {triggerLabel}
      </button>
      {ctx.uiDesignMode && !open && (
        <div className="mt-2">
          <ContainerDropZone
            parentId={block.id}
            slotLabel="Modal Body"
            blocks={block.children ?? []}
            layoutHint="vertical"
            ctx={ctx}
            minHeightClass="min-h-[54px]"
          />
        </div>
      )}
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h4 className="text-sm font-semibold text-slate-900">{modalTitle}</h4>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 max-h-[65vh] overflow-y-auto">
              {bodyText && <p className="text-xs text-slate-600">{bodyText}</p>}
              <ContainerDropZone
                parentId={block.id}
                slotLabel="Modal Body"
                blocks={block.children ?? []}
                layoutHint="vertical"
                ctx={ctx}
              />
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
              >
                {cancelText}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  ctx.actions.onShowMessage('success', `${modalTitle} confirmed`);
                }}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
              >
                {okText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const NotificationWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const buttonLabel = String(p.buttonLabel ?? 'Push Notification');
  const severity = (p.severity ?? 'info') as ToastSeverity;
  const notifTitle = String(p.notifTitle ?? 'Notification');
  const description = String(p.description ?? 'Event delivered cleanly.');

  return (
    <button
      type="button"
      onClick={() => ctx.actions.onShowNotification(severity, notifTitle, description)}
      className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-md hover:bg-slate-50"
    >
      {buttonLabel}
    </button>
  );
};

export const PopconfirmWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const buttonLabel = String(p.buttonLabel ?? 'Delete Entry');
  const confirmTitle = String(p.confirmTitle ?? 'Are you sure?');
  const okText = String(p.okText ?? 'Yes');
  const cancelText = String(p.cancelText ?? 'No');
  const danger = Boolean(p.danger);
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`px-3.5 py-2 text-xs font-medium rounded-md border ${
          danger
            ? 'bg-white border-rose-300 text-rose-700 hover:bg-rose-50'
            : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
        }`}
      >
        {buttonLabel}
      </button>
      {open && (
        <div className="absolute z-30 left-0 mt-2 w-56 bg-white border border-slate-200 rounded-lg shadow-xl p-3 space-y-2.5">
          <div className="flex items-start gap-2 text-xs text-slate-800 font-medium">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>{confirmTitle}</span>
          </div>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-2 py-1 text-[11px] border border-slate-300 rounded text-slate-700"
            >
              {cancelText}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                ctx.actions.onShowMessage('success', `${buttonLabel} confirmed`);
              }}
              className="px-2 py-1 text-[11px] rounded bg-blue-600 text-white font-medium"
            >
              {okText}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const ProgressWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const variant = String(p.variant ?? 'line');
  const status = String(p.status ?? 'active');
  const label = String(p.label ?? block.title ?? 'Progress');
  const [percent, setPercent] = useState<number>(Math.max(0, Math.min(100, Number(p.percent ?? 70))));

  const stroke =
    status === 'exception' ? '#dc2626' : status === 'success' || percent >= 100 ? '#059669' : '#2563eb';

  if (variant === 'circle' || variant === 'dashboard') {
    const r = 34;
    const circ = 2 * Math.PI * r;
    const maxRatio = variant === 'dashboard' ? 0.75 : 1;
    const dash = (percent / 100) * circ * maxRatio;
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-slate-800">{label}</div>
          <div className="flex items-center gap-1 mt-2">
            <button
              type="button"
              onClick={() => setPercent((c) => Math.max(0, c - 10))}
              className="px-2 py-0.5 text-xs border border-slate-200 rounded hover:bg-slate-50"
            >
              -10%
            </button>
            <button
              type="button"
              onClick={() => setPercent((c) => Math.min(100, c + 10))}
              className="px-2 py-0.5 text-xs border border-slate-200 rounded hover:bg-slate-50"
            >
              +10%
            </button>
          </div>
        </div>
        <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
          <svg viewBox="0 0 84 84" className="w-full h-full">
            <circle
              cx="42"
              cy="42"
              r={r}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="8"
              strokeDasharray={`${circ * maxRatio} ${circ}`}
              strokeLinecap="round"
              transform={`rotate(${variant === 'dashboard' ? 135 : -90} 42 42)`}
            />
            <circle
              cx="42"
              cy="42"
              r={r}
              fill="none"
              stroke={stroke}
              strokeWidth="8"
              strokeDasharray={`${dash} ${circ}`}
              strokeLinecap="round"
              transform={`rotate(${variant === 'dashboard' ? 135 : -90} 42 42)`}
            />
          </svg>
          <span className="absolute text-xs font-mono font-bold text-slate-900 tabular-nums">
            {percent}%
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-800">{label}</span>
        <span className="font-mono font-semibold text-slate-900 tabular-nums">{percent}%</span>
      </div>
      <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
        <div
          style={{ width: `${percent}%`, backgroundColor: stroke }}
          className="h-full rounded-full transition-all"
        />
      </div>
    </div>
  );
};

export const ResultWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const status = String(p.status ?? 'success');
  const heading = String(p.heading ?? block.title ?? 'Operation Complete');
  const subTitle = String(p.subTitle ?? '');
  const primaryAction = String(p.primaryAction ?? 'Back to Home');

  const Icon =
    status === 'error' || status === '500'
      ? XCircle
      : status === 'warning' || status === '403' || status === '404'
      ? ShieldAlert
      : status === 'info'
      ? Info
      : CheckCircle2;

  const iconColor =
    status === 'error' || status === '500'
      ? 'text-rose-600'
      : status === 'warning' || status === '403' || status === '404'
      ? 'text-amber-500'
      : status === 'info'
      ? 'text-blue-600'
      : 'text-emerald-600';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 h-full flex flex-col items-center justify-center text-center space-y-2.5 shadow-xs">
      <Icon className={`w-10 h-10 mx-auto ${iconColor}`} />
      <h4 className="text-base font-semibold text-slate-900">{heading}</h4>
      {subTitle && <p className="text-xs text-slate-500 max-w-md mx-auto">{subTitle}</p>}
      {primaryAction && (
        <div className="pt-2">
          <button
            type="button"
            onClick={() => ctx.actions.onShowMessage('info', `${primaryAction} triggered`)}
            className="px-4 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            {primaryAction}
          </button>
        </div>
      )}
    </div>
  );
};

export const SkeletonWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const [loading, setLoading] = useState(p.loading !== false);
  const avatar = p.avatar !== false;
  const rows = Math.max(1, Math.min(6, Number(p.rows ?? 3)));
  const loadedText = String(p.loadedText ?? 'Content ready.');

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">{block.title}</span>
        <button
          type="button"
          onClick={() => setLoading((l) => !l)}
          className="text-[11px] font-medium text-blue-600 hover:underline"
        >
          {loading ? 'Preview Loaded' : 'Show Skeleton'}
        </button>
      </div>
      {loading ? (
        <div className="flex items-start gap-3 animate-pulse">
          {avatar && <div className="w-10 h-10 rounded-full bg-slate-200 shrink-0" />}
          <div className="flex-1 space-y-2">
            <div className="h-3.5 bg-slate-200 rounded w-1/3" />
            {Array.from({ length: rows }).map((_, i) => (
              <div
                key={i}
                className="h-3 bg-slate-200 rounded"
                style={{ width: i === rows - 1 ? '65%' : '100%' }}
              />
            ))}
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-700">{loadedText}</p>
      )}
    </div>
  );
};

export const SpinWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const [spinning, setSpinning] = useState(p.spinning !== false);
  const tip = String(p.tip ?? 'Loading...');

  return (
    <div className="relative bg-white border border-slate-200 rounded-xl p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">{block.title}</span>
        <button
          type="button"
          onClick={() => setSpinning((s) => !s)}
          className="text-[11px] font-medium text-blue-600 hover:underline"
        >
          {spinning ? 'Stop Spin' : 'Start Spin'}
        </button>
      </div>
      <div className="relative min-h-[72px]">
        <ContainerDropZone
          parentId={block.id}
          slotLabel="Spin Content"
          blocks={block.children ?? []}
          layoutHint="vertical"
          ctx={ctx}
          minHeightClass="min-h-[60px]"
        />
        {spinning && (
          <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px] rounded-lg flex flex-col items-center justify-center gap-1.5 z-10">
            <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
            <span className="text-[11px] font-medium text-blue-700">{tip}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export const WatermarkWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const text = String(p.text ?? 'INTERNAL ONLY');
  const bodyText = String(p.bodyText ?? 'Protected container');

  return (
    <div className="relative bg-white border border-slate-200 rounded-xl p-4 overflow-hidden min-h-[120px]">
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 grid grid-cols-3 gap-6 items-center justify-items-center opacity-[0.07] -rotate-12"
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <span key={i} className="text-xs font-mono font-bold tracking-widest text-slate-900">
            {text}
          </span>
        ))}
      </div>
      <div className="relative z-10 space-y-2">
        <div className="text-xs font-semibold text-slate-800">{block.title}</div>
        <p className="text-xs text-slate-500">{bodyText}</p>
        <ContainerDropZone
          parentId={block.id}
          slotLabel="Watermarked Region"
          blocks={block.children ?? []}
          layoutHint="vertical"
          ctx={ctx}
          minHeightClass="min-h-[60px]"
        />
      </div>
    </div>
  );
};
