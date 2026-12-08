import React, { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  Plus,
} from 'lucide-react';
import { PageBlock } from '../../../types/coregrid';
import { getLucideIcon, triggerWidgetAction, WidgetRuntimeContext } from './sharedWidgetTypes';

interface DropSlotBoxProps {
  parentId: string;
  slotKey?: string;
  slotLabel: string;
  blocks: PageBlock[];
  layoutHint?: 'grid24' | 'flex' | 'masonry' | 'vertical' | 'horizontal';
  ctx: WidgetRuntimeContext;
  className?: string;
  minHeightClass?: string;
}

export const ContainerDropZone: React.FC<DropSlotBoxProps> = ({
  parentId,
  slotKey,
  slotLabel,
  blocks,
  layoutHint = 'vertical',
  ctx,
  className = '',
  minHeightClass = 'min-h-[68px]',
}) => {
  const [isOver, setIsOver] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsOver(false);
    const raw = e.dataTransfer.getData('application/coregrid-widget');
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      ctx.onDropIntoSlot(parentId, slotKey, parsed);
    } catch {
      // ignore invalid payload
    }
  };

  return (
    <div
      onDragOver={(e) => {
        if (!ctx.uiDesignMode) return;
        e.preventDefault();
        e.stopPropagation();
        setIsOver(true);
      }}
      onDragLeave={(e) => {
        e.stopPropagation();
        setIsOver(false);
      }}
      onDrop={handleDrop}
      className={`${className} ${
        ctx.uiDesignMode
          ? `rounded-lg border border-dashed p-2 transition-colors ${minHeightClass} ${
              isOver ? 'border-blue-500 bg-blue-50/70' : 'border-slate-300/90 bg-slate-50/40'
            }`
          : ''
      }`}
    >
      {blocks.length > 0 ? (
        ctx.renderSlotBlocks(blocks, parentId, slotKey, layoutHint)
      ) : ctx.uiDesignMode ? (
        <div className="h-full flex flex-col items-center justify-center py-3 px-2 text-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-400">
            Drop widgets into {slotLabel}
          </span>
          {ctx.actions.onOpenQuickAdd && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                ctx.actions.onOpenQuickAdd?.(parentId, slotKey);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-blue-600 bg-white border border-blue-200 rounded hover:bg-blue-50"
            >
              <Plus className="w-3 h-3" />
              Place Widget Here
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
};

// ======================== GENERAL (4) ========================

export const ButtonWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const text = String(p.text ?? block.title ?? 'Action');
  const variant = String(p.variant ?? 'primary');
  const size = String(p.size ?? 'md');
  const danger = Boolean(p.danger);
  const disabled = Boolean(p.disabled);
  const fullWidth = Boolean(p.block);
  const Icon = getLucideIcon(String(p.iconName ?? 'Zap'));

  const sizeCls =
    size === 'sm'
      ? 'px-2.5 py-1 text-xs'
      : size === 'lg'
      ? 'px-5 py-2.5 text-sm'
      : 'px-3.5 py-2 text-xs';

  const variantCls = danger
    ? variant === 'primary'
      ? 'bg-rose-600 text-white hover:bg-rose-700 border border-rose-600'
      : 'bg-white text-rose-600 border border-rose-300 hover:bg-rose-50'
    : variant === 'primary'
    ? 'bg-blue-600 text-white hover:bg-blue-700 border border-blue-600 shadow-xs'
    : variant === 'dashed'
    ? 'bg-white text-slate-700 border border-dashed border-slate-400 hover:border-blue-500 hover:text-blue-600'
    : variant === 'text' || variant === 'link'
    ? 'bg-transparent text-blue-600 hover:bg-blue-50 border border-transparent'
    : 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 shadow-xs';

  return (
    <div className={fullWidth ? 'w-full' : 'inline-flex'}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => triggerWidgetAction(p, ctx)}
        style={
          variant === 'primary' && !danger
            ? { backgroundColor: 'var(--cg-primary, #2563eb)', borderColor: 'var(--cg-primary, #2563eb)' }
            : undefined
        }
        className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors whitespace-nowrap disabled:opacity-50 ${sizeCls} ${variantCls} ${
          fullWidth ? 'w-full' : ''
        }`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span>{text}</span>
      </button>
    </div>
  );
};

export const FloatButtonWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const tooltip = String(p.tooltip ?? 'Quick Action');
  const badgeCount = Number(p.badgeCount ?? 0);
  const shape = String(p.shape ?? 'circle');
  const variant = String(p.variant ?? 'primary');
  const Icon = getLucideIcon(String(p.iconName ?? 'Plus'));

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-2.5 overflow-hidden">
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-slate-800 truncate">{block.title}</div>
        <div className="text-[11px] text-slate-500 truncate">FloatButton · {tooltip}</div>
      </div>
      <div className="relative inline-flex shrink-0 mr-1 mt-1">
        <button
          type="button"
          title={tooltip}
          onClick={() => triggerWidgetAction(p, ctx)}
          style={
            variant === 'primary'
              ? { backgroundColor: 'var(--cg-primary, #2563eb)' }
              : undefined
          }
          className={`w-10 h-10 flex items-center justify-center shadow-md transition-transform hover:scale-105 ${
            shape === 'square' ? 'rounded-xl' : 'rounded-full'
          } ${
            variant === 'primary'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-800 border border-slate-200'
          }`}
        >
          <Icon className="w-4 h-4" />
        </button>
        {badgeCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums">
            {badgeCount}
          </span>
        )}
      </div>
    </div>
  );
};

export const IconWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const Icon = getLucideIcon(String(p.iconName ?? 'ShieldCheck'));
  const size = Math.max(14, Math.min(64, Number(p.size ?? 28)));
  const color = String(p.color ?? '#2563eb');
  const label = String(p.label ?? '');
  const spin = Boolean(p.spin);
  const withFrame = p.withFrame !== false;

  return (
    <button
      type="button"
      onClick={() => ctx.actions.onShowMessage('info', `${label || block.title} icon clicked`)}
      className="inline-flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-500/10 transition-colors text-left"
    >
      <span
        className={`inline-flex items-center justify-center shrink-0 ${
          withFrame ? 'p-2.5 rounded-lg bg-slate-100 border border-slate-200' : ''
        }`}
      >
        <Icon
          className={spin ? 'animate-spin' : ''}
          style={{ width: size, height: size, color }}
        />
      </span>
      {label && <span className="text-xs font-medium text-inherit">{label}</span>}
    </button>
  );
};

export const TypographyWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const variant = String(p.variant ?? 'h3');
  const text = String(p.text ?? block.title ?? 'Typography Text');
  const subText = String(p.subText ?? '');
  const copyable = Boolean(p.copyable);
  const editable = Boolean(p.editable);
  const ellipsis = Boolean(p.ellipsis);
  const href = String(p.href ?? '');
  const tone = String(p.tone ?? 'default');

  const [copied, setCopied] = useState(false);
  const [editingInline, setEditingInline] = useState(false);
  const [draftText, setDraftText] = useState(text);

  const toneClass =
    tone === 'muted'
      ? 'text-slate-500'
      : tone === 'success'
      ? 'text-emerald-700'
      : tone === 'warning'
      ? 'text-amber-700'
      : tone === 'danger'
      ? 'text-rose-700'
      : 'text-slate-900';

  const variantClass =
    variant === 'h1'
      ? 'text-3xl font-bold tracking-tight font-display'
      : variant === 'h2'
      ? 'text-2xl font-semibold tracking-tight font-display'
      : variant === 'h3'
      ? 'text-lg font-semibold tracking-tight'
      : variant === 'h4'
      ? 'text-base font-semibold'
      : variant === 'caption'
      ? 'text-xs'
      : variant === 'code'
      ? 'text-xs font-mono bg-slate-100 border border-slate-200 px-2 py-1 rounded inline-block'
      : 'text-sm leading-relaxed';

  const commitInlineEdit = () => {
    setEditingInline(false);
    if (draftText !== text) {
      ctx.onUpdateBlock({
        ...block,
        props: { ...p, text: draftText },
      });
    }
  };

  return (
    <div className="space-y-1">
      {editingInline ? (
        <input
          type="text"
          autoFocus
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          onBlur={commitInlineEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitInlineEdit();
            if (e.key === 'Escape') {
              setDraftText(text);
              setEditingInline(false);
            }
          }}
          className="w-full px-2.5 py-1.5 text-sm border border-blue-500 rounded bg-white text-slate-900 focus:outline-none"
        />
      ) : (
        <div
          onDoubleClick={() => {
            if (editable || ctx.uiDesignMode) {
              setDraftText(text);
              setEditingInline(true);
            }
          }}
          className="group flex items-start gap-2"
        >
          {variant === 'link' && href ? (
            <button
              type="button"
              onClick={() => ctx.actions.onShowMessage('info', `Link target: ${href}`)}
              className="text-sm font-medium text-blue-600 hover:underline text-left"
            >
              {text}
            </button>
          ) : (
            <div className={`${variantClass} ${toneClass} ${ellipsis ? 'truncate max-w-full' : ''}`}>
              {text}
            </div>
          )}

          {copyable && (
            <button
              type="button"
              title="Copy text"
              onClick={() => {
                navigator.clipboard?.writeText(text).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="p-1 text-slate-400 hover:text-blue-600 rounded shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          )}
          {(editable || ctx.uiDesignMode) && (
            <button
              type="button"
              title="Edit text inline"
              onClick={() => {
                setDraftText(text);
                setEditingInline(true);
              }}
              className="p-1 text-slate-400 hover:text-blue-600 rounded opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
            >
              <Pencil className="w-3 h-3" />
            </button>
          )}
        </div>
      )}
      {subText && <p className="text-xs text-slate-500">{subText}</p>}
    </div>
  );
};

// ======================== LAYOUT (7) ========================

export const DividerWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const orientation = String(p.orientation ?? 'horizontal');
  const text = String(p.text ?? '');
  const textAlign = String(p.textAlign ?? 'left');
  const dashed = Boolean(p.dashed);

  if (orientation === 'vertical') {
    return (
      <div className="flex items-center justify-center py-2">
        <div className={`h-8 border-l ${dashed ? 'border-dashed' : ''} border-slate-300`} />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 py-2">
      {text ? (
        <>
          {textAlign !== 'left' && (
            <div className={`flex-1 border-t ${dashed ? 'border-dashed' : ''} border-slate-200`} />
          )}
          <span className="text-xs font-medium text-slate-500 shrink-0">{text}</span>
          {textAlign !== 'right' && (
            <div className={`flex-1 border-t ${dashed ? 'border-dashed' : ''} border-slate-200`} />
          )}
        </>
      ) : (
        <div className={`w-full border-t ${dashed ? 'border-dashed' : ''} border-slate-200`} />
      )}
    </div>
  );
};

export const FlexWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const direction = String(p.direction ?? 'row');
  return (
    <ContainerDropZone
      parentId={block.id}
      slotLabel={block.title || 'Flex Container'}
      blocks={block.children ?? []}
      layoutHint={direction === 'column' ? 'vertical' : 'flex'}
      ctx={ctx}
    />
  );
};

export const GridWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => (
  <ContainerDropZone
    parentId={block.id}
    slotLabel={block.title || '24-Col Grid'}
    blocks={block.children ?? []}
    layoutHint="grid24"
    ctx={ctx}
  />
);

export const LayoutShellWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const showHeader = p.showHeader !== false;
  const showSider = p.showSider !== false;
  const showFooter = p.showFooter !== false;
  const siderWidth = Number(p.siderWidth ?? 200);
  const slots = block.slots ?? {};

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
      {showHeader && (
        <div className="bg-slate-900 text-white px-4 py-2.5 border-b border-slate-800">
          {ctx.uiDesignMode && (
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
              Layout Header
            </div>
          )}
          <ContainerDropZone
            parentId={block.id}
            slotKey="header"
            slotLabel="Header"
            blocks={slots.header ?? []}
            layoutHint="flex"
            ctx={ctx}
            minHeightClass="min-h-[42px]"
          />
        </div>
      )}
      <div className="flex flex-col md:flex-row min-h-[180px]">
        {showSider && (
          <div
            style={{ width: undefined }}
            className="md:w-52 shrink-0 bg-slate-50 border-b md:border-b-0 md:border-r border-slate-200 p-3"
          >
            {ctx.uiDesignMode && (
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                Sider ({siderWidth}px)
              </div>
            )}
            <ContainerDropZone
              parentId={block.id}
              slotKey="sider"
              slotLabel="Sider"
              blocks={slots.sider ?? []}
              layoutHint="vertical"
              ctx={ctx}
            />
          </div>
        )}
        <div className="flex-1 p-4 bg-white">
          {ctx.uiDesignMode && (
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
              Main Content
            </div>
          )}
          <ContainerDropZone
            parentId={block.id}
            slotKey="content"
            slotLabel="Content"
            blocks={slots.content ?? []}
            layoutHint="grid24"
            ctx={ctx}
            minHeightClass="min-h-[140px]"
          />
        </div>
      </div>
      {showFooter && (
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5">
          {ctx.uiDesignMode && (
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
              Layout Footer
            </div>
          )}
          <ContainerDropZone
            parentId={block.id}
            slotKey="footer"
            slotLabel="Footer"
            blocks={slots.footer ?? []}
            layoutHint="flex"
            ctx={ctx}
            minHeightClass="min-h-[40px]"
          />
        </div>
      )}
    </div>
  );
};

export const MasonryWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => (
  <ContainerDropZone
    parentId={block.id}
    slotLabel={block.title || 'Masonry Layout'}
    blocks={block.children ?? []}
    layoutHint="masonry"
    ctx={ctx}
  />
);

export const SpaceWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const direction = String(p.direction ?? 'horizontal');
  return (
    <ContainerDropZone
      parentId={block.id}
      slotLabel={block.title || 'Space'}
      blocks={block.children ?? []}
      layoutHint={direction === 'vertical' ? 'vertical' : 'horizontal'}
      ctx={ctx}
    />
  );
};

export const SplitterWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const orientation = String(p.orientation ?? 'horizontal');
  const [splitPct, setSplitPct] = useState<number>(Number(p.initialSplitPct ?? 45));
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const slots = block.slots ?? {};

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (orientation === 'vertical') {
      const pct = ((e.clientY - rect.top) / rect.height) * 100;
      setSplitPct(Math.max(20, Math.min(80, Math.round(pct))));
    } else {
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(20, Math.min(80, Math.round(pct))));
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerLeave={() => {
        draggingRef.current = false;
      }}
      className={`border border-slate-200 rounded-xl bg-white overflow-hidden flex ${
        orientation === 'vertical' ? 'flex-col min-h-[340px]' : 'flex-col md:flex-row min-h-[260px]'
      }`}
    >
      <div
        style={orientation === 'vertical' ? { height: `${splitPct}%` } : { width: `${splitPct}%` }}
        className="p-3 bg-slate-50/40 overflow-auto min-w-0"
      >
        <ContainerDropZone
          parentId={block.id}
          slotKey="pane1"
          slotLabel="Left / Top Pane"
          blocks={slots.pane1 ?? []}
          layoutHint="vertical"
          ctx={ctx}
          minHeightClass="min-h-[160px]"
        />
      </div>
      <div
        role="separator"
        onPointerDown={() => {
          draggingRef.current = true;
        }}
        title="Drag to resize split panes"
        className={`shrink-0 bg-slate-200 hover:bg-blue-400 transition-colors flex items-center justify-center select-none ${
          orientation === 'vertical' ? 'h-2 w-full cursor-row-resize' : 'w-full h-2 md:h-auto md:w-2 cursor-col-resize'
        }`}
      >
        <span className="w-1 h-4 rounded-full bg-slate-400" />
      </div>
      <div className="flex-1 p-3 bg-white overflow-auto min-w-0">
        <ContainerDropZone
          parentId={block.id}
          slotKey="pane2"
          slotLabel="Right / Bottom Pane"
          blocks={slots.pane2 ?? []}
          layoutHint="vertical"
          ctx={ctx}
          minHeightClass="min-h-[160px]"
        />
      </div>
    </div>
  );
};

// ======================== NAVIGATION (7) ========================

export const AnchorWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const items = Array.isArray(p.items)
    ? (p.items as { key: string; title: string; href: string }[])
    : [];
  const [activeKey, setActiveKey] = useState(items[0]?.key ?? '');

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3">
      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
        On This Page
      </div>
      <div className="border-l border-slate-200 space-y-1">
        {items.map((item) => {
          const active = activeKey === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setActiveKey(item.key);
                const el = item.href.startsWith('#') ? document.getElementById(item.href.slice(1)) : null;
                if (el) el.scrollIntoView({ behavior: 'smooth' });
                ctx.actions.onShowMessage('info', `Jumped to ${item.title}`);
              }}
              className={`block w-full text-left pl-3 pr-2 py-1 text-xs -ml-px border-l-2 transition-colors ${
                active
                  ? 'border-blue-600 text-blue-700 font-medium bg-blue-50/40'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.title}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const BreadcrumbWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const separator = String(p.separator ?? '/');
  const items = Array.isArray(p.items)
    ? (p.items as { label: string; targetPageId?: string }[])
    : [];

  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={`${item.label}_${idx}`}>
            {idx > 0 && <span className="text-slate-300 select-none">{separator}</span>}
            {isLast ? (
              <span className="font-semibold text-slate-900">{item.label}</span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (item.targetPageId) ctx.actions.onNavigatePage(item.targetPageId);
                  else ctx.actions.onShowMessage('info', `Breadcrumb: ${item.label}`);
                }}
                className="hover:text-blue-600 transition-colors"
              >
                {item.label}
              </button>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};

export const DropdownWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const label = String(p.buttonLabel ?? 'Actions');
  const trigger = String(p.trigger ?? 'click');
  const items = Array.isArray(p.items)
    ? (p.items as { key: string; label: string; danger?: boolean }[])
    : [];
  const [open, setOpen] = useState(false);

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => {
        if (trigger === 'hover') setOpen(true);
      }}
      onMouseLeave={() => {
        if (trigger === 'hover') setOpen(false);
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-md hover:bg-slate-50"
      >
        <span>{label}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>
      {open && (
        <div className="absolute left-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-30">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setOpen(false);
                ctx.actions.onShowMessage(item.danger ? 'warning' : 'success', `Selected "${item.label}"`);
              }}
              className={`w-full text-left px-3 py-1.5 text-xs transition-colors ${
                item.danger ? 'text-rose-600 hover:bg-rose-50' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const MenuWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const mode = String(p.mode ?? 'horizontal');
  const syncWithPages = Boolean(p.syncWithPages);
  const items = syncWithPages
    ? ctx.workspace.pages.map((pg) => ({ key: pg.id, label: pg.title, iconName: pg.icon }))
    : Array.isArray(p.items)
    ? (p.items as { key: string; label: string; iconName?: string }[])
    : [];
  const [activeKey, setActiveKey] = useState(items[0]?.key ?? '');

  return (
    <div
      className={`bg-white border border-slate-200 rounded-lg p-1.5 ${
        mode === 'horizontal' ? 'flex flex-wrap items-center gap-1' : 'flex flex-col gap-1'
      }`}
    >
      {items.map((item) => {
        const Icon = getLucideIcon(item.iconName);
        const active = activeKey === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setActiveKey(item.key);
              if (syncWithPages) {
                ctx.actions.onNavigatePage(item.key);
              } else {
                ctx.actions.onShowMessage('info', `Menu: ${item.label}`);
              }
            }}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              active
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export const PaginationWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const total = Math.max(1, Number(p.total ?? 100));
  const [pageSize, setPageSize] = useState(Math.max(1, Number(p.pageSize ?? 10)));
  const [page, setPage] = useState(1);
  const [jumpInput, setJumpInput] = useState('');
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const showSizeChanger = p.showSizeChanger !== false;
  const showQuickJumper = Boolean(p.showQuickJumper);

  const visiblePages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
    return start + i;
  }).filter((n) => n >= 1 && n <= totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs">
      <span className="text-slate-500 font-mono tabular-nums">
        Page {page} of {totalPages} · {total} items
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage((c) => Math.max(1, c - 1))}
          className="p-1.5 border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        {visiblePages.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => setPage(num)}
            className={`min-w-[28px] h-7 px-2 rounded font-mono tabular-nums border transition-colors ${
              page === num
                ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {num}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((c) => Math.min(totalPages, c + 1))}
          className="p-1.5 border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        {showSizeChanger && (
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="ml-1 px-2 py-1 border border-slate-200 rounded bg-white text-xs"
          >
            {[10, 20, 50].map((sz) => (
              <option key={sz} value={sz}>
                {sz} / page
              </option>
            ))}
          </select>
        )}
        {showQuickJumper && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseInt(jumpInput, 10);
              if (!Number.isNaN(parsed)) {
                setPage(Math.max(1, Math.min(totalPages, parsed)));
                setJumpInput('');
              }
            }}
            className="inline-flex items-center gap-1 ml-1"
          >
            <span className="text-slate-500">Go to</span>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              className="w-12 px-1.5 py-1 border border-slate-200 rounded text-xs font-mono"
            />
          </form>
        )}
      </div>
    </div>
  );
};

export const StepsWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const direction = String(p.direction ?? 'horizontal');
  const items = Array.isArray(p.items)
    ? (p.items as { title: string; description?: string }[])
    : [];
  const [current, setCurrent] = useState<number>(Number(p.current ?? 0));

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div
        className={`flex ${
          direction === 'vertical' ? 'flex-col gap-3' : 'flex-col sm:flex-row items-start sm:items-center gap-3'
        }`}
      >
        {items.map((step, idx) => {
          const done = idx < current;
          const active = idx === current;
          return (
            <React.Fragment key={`${step.title}_${idx}`}>
              <button
                type="button"
                onClick={() => setCurrent(idx)}
                className="flex items-start gap-2.5 text-left group shrink-0"
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-semibold shrink-0 border transition-colors ${
                    done
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-100 text-slate-500 border-slate-200 group-hover:border-blue-400'
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                </span>
                <div>
                  <div
                    className={`text-xs font-semibold ${
                      active ? 'text-blue-700' : done ? 'text-slate-800' : 'text-slate-500'
                    }`}
                  >
                    {step.title}
                  </div>
                  {step.description && (
                    <div className="text-[11px] text-slate-400">{step.description}</div>
                  )}
                </div>
              </button>
              {direction !== 'vertical' && idx < items.length - 1 && (
                <div
                  className={`hidden sm:block flex-1 h-px min-w-[24px] ${
                    done ? 'bg-emerald-400' : 'bg-slate-200'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export const TabsWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const variant = String(p.variant ?? 'line');
  const tabs = Array.isArray(p.tabs)
    ? (p.tabs as { key: string; label: string }[])
    : [{ key: 'tab_1', label: 'Tab 1' }];
  const [activeKey, setActiveKey] = useState(tabs[0]?.key ?? 'tab_1');
  const effectiveKey = tabs.some((t) => t.key === activeKey) ? activeKey : tabs[0]?.key ?? 'tab_1';
  const slotBlocks = block.slots?.[effectiveKey] ?? [];

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div
        className={`flex items-center gap-1 px-4 pt-2 ${
          variant === 'card' ? 'bg-slate-50 border-b border-slate-200' : 'border-b border-slate-200'
        }`}
      >
        {tabs.map((tab) => {
          const active = tab.key === effectiveKey;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveKey(tab.key)}
              className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                variant === 'card'
                  ? active
                    ? 'bg-white border-t border-l border-r border-slate-200 rounded-t-md -mb-px text-blue-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                  : active
                  ? 'border-b-2 border-blue-600 text-blue-700 font-semibold -mb-px'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div className="p-4">
        <ContainerDropZone
          parentId={block.id}
          slotKey={effectiveKey}
          slotLabel={`Tab "${tabs.find((t) => t.key === effectiveKey)?.label ?? effectiveKey}"`}
          blocks={slotBlocks}
          layoutHint="grid24"
          ctx={ctx}
          minHeightClass="min-h-[110px]"
        />
      </div>
    </div>
  );
};
