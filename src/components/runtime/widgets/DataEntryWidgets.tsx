import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Heart,
  Minus,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { OrgGroup, PageBlock } from '../../../types/coregrid';
import { ContainerDropZone } from './GeneralLayoutNavWidgets';
import { WidgetRuntimeContext } from './sharedWidgetTypes';

interface CascaderNode {
  value: string;
  label: string;
  children?: CascaderNode[];
}

function buildOrgGroupTree(groups: OrgGroup[]): CascaderNode[] {
  const map = new Map<string, CascaderNode>();
  groups.forEach((g) => map.set(g.id, { value: g.id, label: g.name, children: [] }));
  const roots: CascaderNode[] = [];
  groups.forEach((g) => {
    const node = map.get(g.id)!;
    if (g.parentGroupId && map.has(g.parentGroupId)) {
      map.get(g.parentGroupId)!.children!.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

export const AutoCompleteWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'AutoComplete');
  const placeholder = String(p.placeholder ?? 'Type to search...');
  const boundRecords = block.collectionId ? ctx.workspace.records[block.collectionId] ?? [] : [];
  const boundCol = ctx.workspace.collections.find((c) => c.id === block.collectionId);

  const options = useMemo(() => {
    if (boundCol && boundRecords.length > 0) {
      return boundRecords
        .map((r) => String(r[boundCol.displayField] ?? r.id))
        .filter(Boolean);
    }
    return Array.isArray(p.options) ? (p.options as string[]) : [];
  }, [boundCol, boundRecords, p.options]);

  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const filtered = options.filter((opt) => opt.toLowerCase().includes(value.toLowerCase()));

  return (
    <div className="relative space-y-1.5">
      <label className="block text-xs font-medium text-slate-700">{label}</label>
      <div className="relative">
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600"
        />
        {value && (
          <button
            type="button"
            onClick={() => setValue('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {open && filtered.length > 0 && (
        <div className="absolute z-30 left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-white border border-slate-200 rounded-md shadow-lg py-1">
          {filtered.map((opt) => (
            <button
              key={opt}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                setValue(opt);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-blue-50 hover:text-blue-700"
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const CascaderWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Cascader');
  const placeholder = String(p.placeholder ?? 'Select hierarchy...');
  const bindOrgGroups = Boolean(p.bindOrgGroups);
  const tree: CascaderNode[] = useMemo(() => {
    if (bindOrgGroups && (ctx.workspace.orgGroups?.length ?? 0) > 0) {
      return buildOrgGroupTree(ctx.workspace.orgGroups ?? []);
    }
    return Array.isArray(p.options) ? (p.options as CascaderNode[]) : [];
  }, [bindOrgGroups, ctx.workspace.orgGroups, p.options]);

  const [open, setOpen] = useState(false);
  const [selectedPath, setSelectedPath] = useState<CascaderNode[]>([]);
  const [hoverPath, setHoverPath] = useState<CascaderNode[]>([]);

  const activeColumns: CascaderNode[][] = [tree];
  hoverPath.forEach((node) => {
    if (node.children && node.children.length > 0) {
      activeColumns.push(node.children);
    }
  });

  return (
    <div className="relative space-y-1.5">
      <label className="block text-xs font-medium text-slate-700">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-3 py-2 text-xs border border-slate-300 rounded-md bg-white hover:border-blue-500 text-left"
      >
        <span className={selectedPath.length ? 'text-slate-900 font-medium' : 'text-slate-400'}>
          {selectedPath.length ? selectedPath.map((n) => n.label).join(' / ') : placeholder}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>
      {open && (
        <div className="absolute z-30 left-0 mt-1 flex bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden max-w-full overflow-x-auto">
          {activeColumns.map((colNodes, depth) => (
            <div
              key={depth}
              className="min-w-[140px] max-h-48 overflow-y-auto border-r last:border-r-0 border-slate-100 py-1"
            >
              {colNodes.map((node) => {
                const isActive = hoverPath[depth]?.value === node.value;
                const hasKids = Boolean(node.children && node.children.length > 0);
                return (
                  <button
                    key={node.value}
                    type="button"
                    onClick={() => {
                      const nextPath = [...hoverPath.slice(0, depth), node];
                      setHoverPath(nextPath);
                      setSelectedPath(nextPath);
                      if (!hasKids) setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 text-xs text-left ${
                      isActive ? 'bg-blue-50 text-blue-700 font-medium' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{node.label}</span>
                    {hasKids && <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const CheckboxWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Checkbox Group');
  const options = Array.isArray(p.options) ? (p.options as string[]) : ['Option A', 'Option B'];
  const showSelectAll = Boolean(p.showSelectAll);
  const direction = String(p.direction ?? 'vertical');
  const [checked, setChecked] = useState<string[]>(
    Array.isArray(p.defaultChecked) ? (p.defaultChecked as string[]) : []
  );

  const allChecked = options.length > 0 && checked.length === options.length;
  const indeterminate = checked.length > 0 && checked.length < options.length;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-800">{label}</span>
        {showSelectAll && (
          <label className="inline-flex items-center gap-1.5 text-[11px] text-blue-600 cursor-pointer">
            <input
              type="checkbox"
              checked={allChecked}
              ref={(el) => {
                if (el) el.indeterminate = indeterminate;
              }}
              onChange={() => setChecked(allChecked ? [] : [...options])}
              className="rounded border-slate-300 text-blue-600"
            />
            <span>Select All</span>
          </label>
        )}
      </div>
      <div className={direction === 'horizontal' ? 'flex flex-wrap gap-3' : 'space-y-1.5'}>
        {options.map((opt) => {
          const isChecked = checked.includes(opt);
          return (
            <label key={opt} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() =>
                  setChecked((prev) =>
                    prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt]
                  )
                }
                className="rounded border-slate-300 text-blue-600"
              />
              <span>{opt}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
};

export const ColorPickerWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Color');
  const presets = Array.isArray(p.presets)
    ? (p.presets as string[])
    : ['#2563eb', '#0f766e', '#7c3aed', '#ea580c', '#dc2626', '#0f172a'];
  const [color, setColor] = useState(String(p.defaultColor ?? '#2563eb'));

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        <span className="text-[11px] font-mono text-slate-500 uppercase">{color}</span>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="w-8 h-8 rounded border border-slate-200 cursor-pointer bg-white p-0.5"
        />
        {presets.map((sw) => (
          <button
            key={sw}
            type="button"
            onClick={() => setColor(sw)}
            style={{ backgroundColor: sw }}
            title={sw}
            className={`w-5 h-5 rounded-md border transition-transform ${
              color.toLowerCase() === sw.toLowerCase()
                ? 'border-slate-900 scale-110 ring-1 ring-slate-400'
                : 'border-slate-200'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export const DatePickerWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Date');
  const mode = String(p.pickerMode ?? 'date');
  const [val, setVal] = useState('');
  const [endVal, setEndVal] = useState('');

  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
        <Calendar className="w-3.5 h-3.5 text-slate-400" />
        <span>{label}</span>
        <span className="text-[10px] font-mono text-slate-400">({mode})</span>
      </label>
      {mode === 'range' ? (
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            value={val}
            onChange={(e) => setVal(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
          />
          <input
            type="date"
            value={endVal}
            onChange={(e) => setEndVal(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
          />
        </div>
      ) : (
        <input
          type={mode === 'month' ? 'month' : mode === 'week' ? 'week' : 'date'}
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white"
        />
      )}
    </div>
  );
};

export const CustomContainerFormWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const submitLabel = String(p.submitLabel ?? 'Submit Form');
  const showReset = p.showReset !== false;
  const [submittedCount, setSubmittedCount] = useState(0);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSubmittedCount((c) => c + 1);
        ctx.actions.onShowMessage('success', `${block.title || 'Form'} submitted cleanly.`);
      }}
      className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <span className="text-sm font-semibold text-slate-900">{block.title || 'Custom Form'}</span>
        {submittedCount > 0 && (
          <span className="text-[11px] font-mono text-emerald-700">
            Submitted ({submittedCount})
          </span>
        )}
      </div>
      <ContainerDropZone
        parentId={block.id}
        slotLabel={block.title || 'Form Fields'}
        blocks={block.children ?? []}
        layoutHint="grid24"
        ctx={ctx}
        minHeightClass="min-h-[90px]"
      />
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
        {showReset && (
          <button
            type="reset"
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            Reset
          </button>
        )}
        <button
          type="submit"
          style={{ backgroundColor: 'var(--cg-primary, #2563eb)' }}
          className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:opacity-95"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
};

export const InputWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Input');
  const inputMode = String(p.inputMode ?? 'text');
  const placeholder = String(p.placeholder ?? 'Enter value...');
  const prefix = String(p.prefix ?? '');
  const suffix = String(p.suffix ?? '');
  const maxLength = Number(p.maxLength ?? 120);
  const otpLength = Math.max(4, Math.min(8, Number(p.otpLength ?? 6)));

  const [val, setVal] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(Array.from({ length: otpLength }, () => ''));

  if (inputMode === 'otp') {
    return (
      <div className="space-y-1.5">
        <label className="block text-xs font-medium text-slate-700">{label}</label>
        <div className="flex items-center gap-1.5">
          {Array.from({ length: otpLength }).map((_, idx) => (
            <input
              key={idx}
              type="text"
              maxLength={1}
              value={otpDigits[idx] ?? ''}
              onChange={(e) => {
                const next = [...otpDigits];
                next[idx] = e.target.value.slice(-1);
                setOtpDigits(next);
              }}
              className="w-9 h-9 text-center font-mono text-sm font-semibold border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600"
            />
          ))}
        </div>
      </div>
    );
  }

  if (inputMode === 'textarea') {
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs">
          <label className="font-medium text-slate-700">{label}</label>
          <span className="font-mono text-[10px] text-slate-400 tabular-nums">
            {val.length}/{maxLength}
          </span>
        </div>
        <textarea
          rows={3}
          maxLength={maxLength}
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600"
        />
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-slate-700">{label}</label>
      <div className="flex items-center border border-slate-300 rounded-md bg-white overflow-hidden focus-within:border-blue-600">
        {prefix && (
          <span className="px-2.5 py-2 text-xs text-slate-500 bg-slate-50 border-r border-slate-200">
            {prefix}
          </span>
        )}
        <input
          type={inputMode === 'password' && !showPwd ? 'password' : 'text'}
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder={placeholder}
          className="flex-1 min-w-0 px-3 py-2 text-xs focus:outline-none"
        />
        {inputMode === 'password' && (
          <button
            type="button"
            onClick={() => setShowPwd((s) => !s)}
            className="px-2.5 text-slate-400 hover:text-slate-700"
          >
            {showPwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        )}
        {inputMode === 'search' && (
          <button
            type="button"
            onClick={() => ctx.actions.onShowMessage('info', `Searched: "${val || '*'}"`)}
            className="px-2.5 py-2 bg-slate-50 border-l border-slate-200 text-slate-600 hover:text-blue-600"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        )}
        {suffix && (
          <span className="px-2.5 py-2 text-xs text-slate-500 bg-slate-50 border-l border-slate-200">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
};

export const InputNumberWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Number');
  const min = Number(p.min ?? 0);
  const max = Number(p.max ?? 999999);
  const step = Number(p.step ?? 1);
  const prefix = String(p.prefix ?? '');
  const suffix = String(p.suffix ?? '');
  const [num, setNum] = useState<number>(Number(p.defaultValue ?? 0));

  const clamp = (v: number) => Math.max(min, Math.min(max, v));

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-slate-700">{label}</label>
      <div className="flex items-center border border-slate-300 rounded-md bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => setNum((n) => clamp(n - step))}
          className="px-2.5 py-2 bg-slate-50 border-r border-slate-200 text-slate-600 hover:bg-slate-100"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        {prefix && <span className="pl-2 text-xs text-slate-400 font-mono">{prefix}</span>}
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={num}
          onChange={(e) => setNum(clamp(Number(e.target.value) || 0))}
          className="flex-1 min-w-0 px-2.5 py-2 text-xs font-mono text-center tabular-nums focus:outline-none"
        />
        {suffix && <span className="pr-2 text-xs text-slate-400">{suffix}</span>}
        <button
          type="button"
          onClick={() => setNum((n) => clamp(n + step))}
          className="px-2.5 py-2 bg-slate-50 border-l border-slate-200 text-slate-600 hover:bg-slate-100"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const MentionsWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Mentions');
  const placeholder = String(p.placeholder ?? 'Type @ to mention someone...');
  const bindMembers = Boolean(p.bindOrgMembers);
  const handles = useMemo(() => {
    if (bindMembers && (ctx.workspace.orgMembers?.length ?? 0) > 0) {
      return (ctx.workspace.orgMembers ?? []).map((m) =>
        m.employeeName.toLowerCase().replace(/\s+/g, '.')
      );
    }
    return Array.isArray(p.suggestions) ? (p.suggestions as string[]) : ['admin', 'finance'];
  }, [bindMembers, ctx.workspace.orgMembers, p.suggestions]);

  const [text, setText] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  const handleChange = (next: string) => {
    setText(next);
    setShowDropdown(/@[a-zA-Z0-9._-]*$/.test(next));
  };

  return (
    <div className="relative space-y-1.5">
      <label className="block text-xs font-medium text-slate-700">{label}</label>
      <textarea
        rows={3}
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600"
      />
      {showDropdown && (
        <div className="absolute z-30 left-0 mt-1 w-56 bg-white border border-slate-200 rounded-lg shadow-lg py-1">
          <div className="px-2.5 py-1 text-[10px] font-semibold text-slate-400 uppercase">
            Mention Member
          </div>
          {handles.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => {
                setText((prev) => prev.replace(/@[a-zA-Z0-9._-]*$/, `@${h} `));
                setShowDropdown(false);
              }}
              className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-blue-50 hover:text-blue-700 font-mono"
            >
              @{h}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const RadioWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Radio');
  const optionStyle = String(p.optionStyle ?? 'button');
  const options = Array.isArray(p.options) ? (p.options as string[]) : ['Option A', 'Option B'];
  const [selected, setSelected] = useState(String(p.defaultValue ?? options[0] ?? ''));

  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-medium text-slate-700">{label}</span>
      {optionStyle === 'button' ? (
        <div className="inline-flex flex-wrap rounded-md border border-slate-300 bg-white overflow-hidden">
          {options.map((opt, idx) => {
            const active = selected === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setSelected(opt)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                  idx > 0 ? 'border-l border-slate-200' : ''
                } ${active ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {options.map((opt) => (
            <label key={opt} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="radio"
                name={`radio_${block.id}`}
                checked={selected === opt}
                onChange={() => setSelected(opt)}
                className="text-blue-600 border-slate-300"
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
};

export const RateWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Rating');
  const count = Math.max(3, Math.min(10, Number(p.count ?? 5)));
  const iconKind = String(p.iconKind ?? 'star');
  const [val, setVal] = useState<number>(Number(p.defaultValue ?? 4));
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? val;
  const Icon = iconKind === 'heart' ? Heart : Star;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-3">
      <div>
        <div className="text-xs font-medium text-slate-700">{label}</div>
        <div className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
          {val} / {count}
        </div>
      </div>
      <div className="flex items-center gap-1">
        {Array.from({ length: count }, (_, idx) => {
          const score = idx + 1;
          const active = score <= shown;
          return (
            <button
              key={score}
              type="button"
              onMouseEnter={() => setHover(score)}
              onMouseLeave={() => setHover(null)}
              onClick={() => setVal(score)}
              className="p-0.5 transition-transform hover:scale-110"
            >
              <Icon
                className={`w-4 h-4 ${
                  active
                    ? iconKind === 'heart'
                      ? 'text-rose-500 fill-rose-500'
                      : 'text-amber-400 fill-amber-400'
                    : 'text-slate-300'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const SelectWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Select');
  const multiple = Boolean(p.multiple);
  const searchable = p.searchable !== false;
  const placeholder = String(p.placeholder ?? 'Choose option...');
  const boundCol = ctx.workspace.collections.find((c) => c.id === block.collectionId);
  const boundRecords = block.collectionId ? ctx.workspace.records[block.collectionId] ?? [] : [];

  const options = useMemo(() => {
    if (boundCol && boundRecords.length > 0) {
      return boundRecords.map((r) => String(r[boundCol.displayField] ?? r.id));
    }
    return Array.isArray(p.options) ? (p.options as string[]) : ['Option 1', 'Option 2'];
  }, [boundCol, boundRecords, p.options]);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);

  const filtered = options.filter((o) => o.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="relative space-y-1.5">
      <label className="block text-xs font-medium text-slate-700">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full min-h-[34px] flex items-center justify-between gap-2 px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white text-left"
      >
        <span className="flex flex-wrap gap-1 truncate">
          {selected.length === 0 ? (
            <span className="text-slate-400">{placeholder}</span>
          ) : multiple ? (
            selected.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[11px]"
              >
                {item}
              </span>
            ))
          ) : (
            <span className="text-slate-900 font-medium">{selected[0]}</span>
          )}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
          {searchable && (
            <div className="p-2 border-b border-slate-100">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter options..."
                className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:border-blue-500"
              />
            </div>
          )}
          <div className="max-h-44 overflow-y-auto py-1">
            {filtered.map((opt) => {
              const isSel = selected.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    if (multiple) {
                      setSelected((prev) =>
                        prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt]
                      );
                    } else {
                      setSelected([opt]);
                      setOpen(false);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3 py-1.5 text-xs text-left ${
                    isSel ? 'bg-blue-50 text-blue-700 font-medium' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{opt}</span>
                  {isSel && <Check className="w-3.5 h-3.5 text-blue-600" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const SliderWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Slider');
  const min = Number(p.min ?? 0);
  const max = Number(p.max ?? 100);
  const step = Number(p.step ?? 1);
  const range = Boolean(p.range);
  const unit = String(p.unit ?? '');
  const [val, setVal] = useState(Number(p.defaultValue ?? 50));
  const [rangeVals, setRangeVals] = useState<[number, number]>(
    Array.isArray(p.defaultRange) && p.defaultRange.length === 2
      ? [Number(p.defaultRange[0]), Number(p.defaultRange[1])]
      : [20, 75]
  );

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-mono font-semibold text-blue-700 tabular-nums">
          {range ? `${rangeVals[0]}${unit} – ${rangeVals[1]}${unit}` : `${val}${unit}`}
        </span>
      </div>
      {range ? (
        <div className="grid grid-cols-2 gap-2">
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={rangeVals[0]}
            onChange={(e) => {
              const v = Math.min(Number(e.target.value), rangeVals[1]);
              setRangeVals([v, rangeVals[1]]);
            }}
            className="w-full accent-blue-600"
          />
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={rangeVals[1]}
            onChange={(e) => {
              const v = Math.max(Number(e.target.value), rangeVals[0]);
              setRangeVals([rangeVals[0], v]);
            }}
            className="w-full accent-blue-600"
          />
        </div>
      ) : (
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={val}
          onChange={(e) => setVal(Number(e.target.value))}
          className="w-full accent-blue-600"
        />
      )}
    </div>
  );
};

export const SwitchWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Toggle');
  const checkedLabel = String(p.checkedLabel ?? 'ON');
  const uncheckedLabel = String(p.uncheckedLabel ?? 'OFF');
  const [checked, setChecked] = useState(Boolean(p.defaultChecked ?? true));

  return (
    <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3">
      <span className="text-xs font-medium text-slate-800">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => setChecked((c) => !c)}
        className={`relative inline-flex items-center h-6 w-12 rounded-full transition-colors px-1 ${
          checked ? 'bg-blue-600' : 'bg-slate-300'
        }`}
      >
        <span
          className={`text-[9px] font-mono font-bold text-white uppercase ${
            checked ? 'ml-1' : 'ml-auto mr-1'
          }`}
        >
          {checked ? checkedLabel : uncheckedLabel}
        </span>
        <span
          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
};

export const TimePickerWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'TimePicker');
  const isRange = Boolean(p.isRange);
  const [time, setTime] = useState(String(p.defaultTime ?? '09:00'));
  const [endTime, setEndTime] = useState('17:00');

  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
        <Clock className="w-3.5 h-3.5 text-slate-400" />
        <span>{label}</span>
      </label>
      <div className={isRange ? 'grid grid-cols-2 gap-2' : ''}>
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md bg-white"
        />
        {isRange && (
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md bg-white"
          />
        )}
      </div>
    </div>
  );
};

export const TransferWidget: React.FC<{ block: PageBlock }> = ({ block }) => {
  const p = block.props ?? {};
  const sourceTitle = String(p.sourceTitle ?? 'Available');
  const targetTitle = String(p.targetTitle ?? 'Assigned');
  const items = Array.isArray(p.items)
    ? (p.items as { key: string; label: string }[])
    : [];
  const [targetKeys, setTargetKeys] = useState<string[]>(
    Array.isArray(p.initialTargetKeys) ? (p.initialTargetKeys as string[]) : []
  );
  const [leftSelected, setLeftSelected] = useState<string[]>([]);
  const [rightSelected, setRightSelected] = useState<string[]>([]);

  const leftItems = items.filter((i) => !targetKeys.includes(i.key));
  const rightItems = items.filter((i) => targetKeys.includes(i.key));

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3 grid grid-cols-[1fr_auto_1fr] gap-2.5 items-center">
      <div className="border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-2.5 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-700">
          <span>{sourceTitle}</span>
          <span className="font-mono text-slate-400 tabular-nums">{leftItems.length}</span>
        </div>
        <div className="h-36 overflow-y-auto p-1.5 space-y-1">
          {leftItems.map((it) => (
            <label key={it.key} className="flex items-center gap-2 px-1.5 py-1 rounded hover:bg-slate-50 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={leftSelected.includes(it.key)}
                onChange={() =>
                  setLeftSelected((prev) =>
                    prev.includes(it.key) ? prev.filter((k) => k !== it.key) : [...prev, it.key]
                  )
                }
              />
              <span className="truncate">{it.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          disabled={leftSelected.length === 0}
          onClick={() => {
            setTargetKeys((prev) => [...prev, ...leftSelected]);
            setLeftSelected([]);
          }}
          className="p-1.5 rounded border border-slate-300 bg-white hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40"
        >
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={rightSelected.length === 0}
          onClick={() => {
            setTargetKeys((prev) => prev.filter((k) => !rightSelected.includes(k)));
            setRightSelected([]);
          }}
          className="p-1.5 rounded border border-slate-300 bg-white hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-2.5 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-700">
          <span>{targetTitle}</span>
          <span className="font-mono text-slate-400 tabular-nums">{rightItems.length}</span>
        </div>
        <div className="h-36 overflow-y-auto p-1.5 space-y-1">
          {rightItems.map((it) => (
            <label key={it.key} className="flex items-center gap-2 px-1.5 py-1 rounded hover:bg-slate-50 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={rightSelected.includes(it.key)}
                onChange={() =>
                  setRightSelected((prev) =>
                    prev.includes(it.key) ? prev.filter((k) => k !== it.key) : [...prev, it.key]
                  )
                }
              />
              <span className="truncate">{it.label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};

export const TreeSelectWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'TreeSelect');
  const placeholder = String(p.placeholder ?? 'Pick node...');
  const nodes = useMemo(() => {
    if ((ctx.workspace.orgGroups?.length ?? 0) > 0) {
      return buildOrgGroupTree(ctx.workspace.orgGroups ?? []);
    }
    return [
      {
        value: 'corp',
        label: 'Headquarters',
        children: [
          { value: 'fin', label: 'Finance Division' },
          { value: 'ops', label: 'Operations Division' },
        ],
      },
    ];
  }, [ctx.workspace.orgGroups]);

  const [open, setOpen] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState('');

  const renderNodes = (list: CascaderNode[], depth = 0) =>
    list.map((n) => (
      <div key={n.value}>
        <button
          type="button"
          onClick={() => {
            setSelectedLabel(n.label);
            setOpen(false);
          }}
          style={{ paddingLeft: `${12 + depth * 14}px` }}
          className="w-full text-left py-1.5 pr-3 text-xs text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-1.5"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" />
          <span className="truncate">{n.label}</span>
        </button>
        {n.children && n.children.length > 0 && renderNodes(n.children, depth + 1)}
      </div>
    ));

  return (
    <div className="relative space-y-1.5">
      <label className="block text-xs font-medium text-slate-700">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-3 py-2 text-xs border border-slate-300 rounded-md bg-white text-left"
      >
        <span className={selectedLabel ? 'text-slate-900 font-medium' : 'text-slate-400'}>
          {selectedLabel || placeholder}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>
      {open && (
        <div className="absolute z-30 left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-xl py-1">
          {renderNodes(nodes)}
        </div>
      )}
    </div>
  );
};

interface StagedFile {
  id: string;
  name: string;
  size: number;
  type: string;
}

export const UploadWidget: React.FC<{ block: PageBlock; ctx: WidgetRuntimeContext }> = ({
  block,
  ctx,
}) => {
  const p = block.props ?? {};
  const label = String(p.label ?? block.title ?? 'Upload Files');
  const multiple = p.multiple !== false;
  const accept = String(p.accept ?? '*/*');
  const hint = String(p.hint ?? 'Click or drag files here');
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<StagedFile[]>([]);
  const [dragOver, setDragOver] = useState(false);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const mapped: StagedFile[] = Array.from(list).map((f, i) => ({
      id: `${f.name}_${Date.now()}_${i}`,
      name: f.name,
      size: f.size,
      type: f.type || 'application/octet-stream',
    }));
    setFiles((prev) => (multiple ? [...prev, ...mapped] : mapped.slice(0, 1)));
    ctx.actions.onShowMessage('success', `Staged ${mapped.length} file(s)`);
  };

  return (
    <div className="space-y-2">
      <span className="block text-xs font-medium text-slate-700">{label}</span>
      <input
        ref={inputRef}
        type="file"
        multiple={multiple}
        accept={accept}
        onChange={(e) => addFiles(e.target.files)}
        className="hidden"
      />
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
        className={`border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition-colors ${
          dragOver
            ? 'border-blue-500 bg-blue-50/70'
            : 'border-slate-300 bg-slate-50/50 hover:border-blue-400 hover:bg-slate-50'
        }`}
      >
        <Upload className="w-6 h-6 text-blue-600 mx-auto mb-1.5" />
        <p className="text-xs font-medium text-slate-700">{hint}</p>
        <p className="text-[11px] text-slate-400 mt-0.5 font-mono">{accept}</p>
      </div>
      {files.length > 0 && (
        <div className="space-y-1">
          {files.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate font-medium text-slate-800">{f.name}</span>
                <span className="font-mono text-[10px] text-slate-400 shrink-0">
                  {(f.size / 1024).toFixed(1)} KB
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFiles((prev) => prev.filter((x) => x.id !== f.id))}
                className="text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
