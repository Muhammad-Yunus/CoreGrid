import React, { useMemo, useRef } from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  CodeEditorLanguage,
  CodeLintContext,
  HighlightTokenKind,
  lintCodeByLanguage,
  tokenizeCodeLine,
} from '../../engine/codeLinter';
import { ScriptLintDiagnostic } from '../../engine/flowRuntime';

interface LightCodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  language: CodeEditorLanguage;
  lintContext?: CodeLintContext;
  label?: React.ReactNode;
  placeholder?: string;
  heightClass?: string;
  showLineNumbers?: boolean;
  showLintPanel?: boolean;
  compact?: boolean;
  wrapLines?: boolean;
  extraDiagnostics?: ScriptLintDiagnostic[];
  headerRight?: React.ReactNode;
}

const TOKEN_CLASSES: Record<HighlightTokenKind, string> = {
  comment: 'text-slate-400 italic',
  string: 'text-emerald-700',
  number: 'text-amber-700',
  boolean: 'text-indigo-600 font-semibold',
  keyword: 'text-purple-700 font-semibold',
  key: 'text-blue-700 font-medium',
  variable: 'text-sky-700 font-semibold',
  operator: 'text-slate-600',
  plain: 'text-slate-800',
};

export const LightCodeEditor: React.FC<LightCodeEditorProps> = ({
  value,
  onChange,
  language,
  lintContext,
  label,
  placeholder,
  heightClass,
  showLineNumbers = true,
  showLintPanel = true,
  compact = false,
  wrapLines = false,
  extraDiagnostics,
  headerRight,
}) => {
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const diagnostics = useMemo(() => {
    const base = lintCodeByLanguage(value, language, lintContext);
    return extraDiagnostics && extraDiagnostics.length > 0
      ? [...base, ...extraDiagnostics]
      : base;
  }, [value, language, lintContext, extraDiagnostics]);

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warnCount = diagnostics.filter((d) => d.severity === 'warning').length;
  const lines = useMemo(() => (value ?? '').split('\n'), [value]);

  const diagByLine = useMemo(() => {
    const map = new Map<number, ScriptLintDiagnostic['severity']>();
    diagnostics.forEach((d) => {
      const prev = map.get(d.line);
      if (prev !== 'error') {
        map.set(d.line, d.severity);
      }
    });
    return map;
  }, [diagnostics]);

  const handleScroll = () => {
    if (!textareaRef.current) return;
    const { scrollTop, scrollLeft } = textareaRef.current;
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop;
      preRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  };

  const resolvedHeight =
    heightClass ?? (compact ? 'h-[36px]' : 'h-[160px]');

  const padClass = compact ? 'px-2 py-1.5' : 'p-2.5';
  const wrapClass = wrapLines
    ? 'whitespace-pre-wrap break-words'
    : 'whitespace-pre';

  return (
    <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
      {(label || headerRight || !compact) && (
        <div className="flex items-center justify-between gap-2">
          {label ? (
            <div className="text-[11px] font-medium text-slate-700">{label}</div>
          ) : (
            <span className="text-[10px] font-mono uppercase text-slate-400">
              {language}
            </span>
          )}
          <div className="flex items-center gap-2 shrink-0">
            {headerRight}
            {errorCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                <AlertOctagon className="w-3 h-3" />
                {errorCount} Error{errorCount > 1 ? 's' : ''}
              </span>
            ) : warnCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                <AlertTriangle className="w-3 h-3" />
                {warnCount} Warn
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                <CheckCircle2 className="w-3 h-3" />
                Lint OK
              </span>
            )}
          </div>
        </div>
      )}

      <div
        className={`relative flex rounded-md border bg-white overflow-hidden ${resolvedHeight} ${
          errorCount > 0
            ? 'border-rose-400 ring-1 ring-rose-200'
            : warnCount > 0
            ? 'border-amber-300'
            : 'border-slate-300 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-200'
        }`}
      >
        {showLineNumbers && !compact && (
          <div
            ref={gutterRef}
            className="w-9 shrink-0 bg-slate-50 border-r border-slate-200 py-2.5 overflow-hidden select-none text-right font-mono text-[11px] leading-5"
          >
            {lines.map((_, idx) => {
              const lineNo = idx + 1;
              const sev = diagByLine.get(lineNo);
              return (
                <div
                  key={lineNo}
                  className={`px-1.5 ${
                    sev === 'error'
                      ? 'bg-rose-100 text-rose-700 font-semibold'
                      : sev === 'warning'
                      ? 'bg-amber-100 text-amber-700 font-semibold'
                      : 'text-slate-400'
                  }`}
                >
                  {lineNo}
                </div>
              );
            })}
          </div>
        )}

        <div className="relative flex-1 overflow-hidden bg-white">
          {!value && placeholder && (
            <div
              aria-hidden="true"
              className={`absolute inset-0 ${padClass} font-mono text-[11px] leading-5 text-slate-400 pointer-events-none truncate`}
            >
              {placeholder}
            </div>
          )}
          <pre
            ref={preRef}
            aria-hidden="true"
            className={`absolute inset-0 m-0 ${padClass} font-mono text-[11px] leading-5 overflow-hidden pointer-events-none ${wrapClass}`}
          >
            {lines.map((line, lineIdx) => {
              const tokens = tokenizeCodeLine(line, language);
              return (
                <div key={lineIdx} className="min-h-[20px]">
                  {tokens.length === 0
                    ? '\u00A0'
                    : tokens.map((tok, tIdx) => (
                        <span key={tIdx} className={TOKEN_CLASSES[tok.kind]}>
                          {tok.text}
                        </span>
                      ))}
                </div>
              );
            })}
          </pre>
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={(e) => {
              if (e.key === 'Tab' && !compact) {
                e.preventDefault();
                const el = e.currentTarget;
                const start = el.selectionStart;
                const end = el.selectionEnd;
                const nextVal = `${value.slice(0, start)}  ${value.slice(end)}`;
                onChange(nextVal);
                requestAnimationFrame(() => {
                  el.selectionStart = el.selectionEnd = start + 2;
                });
              }
            }}
            spellCheck={false}
            wrap={wrapLines ? 'soft' : 'off'}
            className={`relative z-10 w-full h-full ${padClass} font-mono text-[11px] leading-5 bg-transparent text-transparent caret-slate-900 focus:outline-none resize-none overflow-auto ${wrapClass} selection:bg-blue-200/50`}
          />
        </div>

        {compact && (
          <div className="flex items-center px-1.5 bg-slate-50 border-l border-slate-200 shrink-0">
            {errorCount > 0 ? (
              <span title={diagnostics[0]?.message} className="text-rose-600">
                <AlertOctagon className="w-3.5 h-3.5" />
              </span>
            ) : warnCount > 0 ? (
              <span title={diagnostics[0]?.message} className="text-amber-600">
                <AlertTriangle className="w-3.5 h-3.5" />
              </span>
            ) : (
              <span title="Syntax & structure valid" className="text-emerald-600">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
            )}
          </div>
        )}
      </div>

      {showLintPanel && diagnostics.length > 0 && (
        <div className="space-y-1 max-h-28 overflow-y-auto">
          {diagnostics.slice(0, 6).map((d, idx) => (
            <div
              key={`${d.line}_${d.rule}_${idx}`}
              className={`px-2 py-1 rounded border text-[10px] flex items-start gap-1.5 ${
                d.severity === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {d.severity === 'error' ? (
                <AlertOctagon className="w-3 h-3 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <span className="font-mono font-semibold">Line {d.line}</span>{' '}
                <span className="font-mono text-[9px] opacity-75">[{d.rule}]</span>: {d.message}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
