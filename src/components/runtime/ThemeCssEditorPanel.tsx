import React, { useState } from 'react';
import { Palette, RotateCcw, X } from 'lucide-react';
import { AppRuntimeTheme } from '../../types/coregrid';
import { LightCodeEditor } from '../common/LightCodeEditor';
import { APP_THEME_PRESETS, DEFAULT_APP_THEME } from './widgetCatalog';

interface ThemeCssEditorPanelProps {
  theme: AppRuntimeTheme;
  onChangeTheme: (next: AppRuntimeTheme) => void;
  onClose: () => void;
}

export const ThemeCssEditorPanel: React.FC<ThemeCssEditorPanelProps> = ({
  theme,
  onChangeTheme,
  onClose,
}) => {
  const [draft, setDraft] = useState<AppRuntimeTheme>(theme);

  const update = (patch: Partial<AppRuntimeTheme>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    onChangeTheme(next);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/35 flex justify-end">
      <div className="bg-white w-full max-w-lg h-full border-l border-slate-200 shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-blue-600" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Theme &amp; Scoped CSS Studio</h3>
              <p className="text-[11px] text-slate-500">
                Design tokens &amp; custom CSS applied across App Runtime
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Theme Presets */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-800">Theme Presets</label>
              <button
                type="button"
                onClick={() => update(DEFAULT_APP_THEME)}
                className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Default
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {APP_THEME_PRESETS.map((preset) => {
                const active = draft.presetId === preset.presetId;
                return (
                  <button
                    key={preset.presetId}
                    type="button"
                    onClick={() =>
                      update({
                        ...preset,
                        customCss: draft.customCss,
                      })
                    }
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800">{preset.name}</span>
                      <div className="flex items-center gap-1">
                        <span
                          className="w-3 h-3 rounded-full border border-slate-200"
                          style={{ backgroundColor: preset.primaryColor }}
                        />
                        <span
                          className="w-3 h-3 rounded-full border border-slate-200"
                          style={{ backgroundColor: preset.accentColor }}
                        />
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 mt-1">
                      {preset.density} · {preset.fontFamily} · {preset.borderRadiusPx}px
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color & Surface Tokens */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-800">Design Tokens</h4>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { key: 'primaryColor', label: 'Primary Color' },
                  { key: 'accentColor', label: 'Accent Color' },
                  { key: 'canvasBg', label: 'Canvas Background' },
                  { key: 'surfaceBg', label: 'Surface Card Bg' },
                  { key: 'borderColor', label: 'Border Color' },
                  { key: 'textColor', label: 'Primary Text' },
                ] as const
              ).map((item) => (
                <div key={item.key} className="space-y-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    {item.label}
                  </label>
                  <div className="flex items-center gap-2 border border-slate-200 rounded-md px-2 py-1 bg-white">
                    <input
                      type="color"
                      value={draft[item.key]}
                      onChange={(e) => update({ [item.key]: e.target.value })}
                      className="w-6 h-6 rounded border-0 cursor-pointer bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={draft[item.key]}
                      onChange={(e) => update({ [item.key]: e.target.value })}
                      className="flex-1 min-w-0 text-xs font-mono text-slate-700 focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Radius ({draft.borderRadiusPx}px)
                </label>
                <input
                  type="range"
                  min={0}
                  max={20}
                  value={draft.borderRadiusPx}
                  onChange={(e) => update({ borderRadiusPx: Number(e.target.value) })}
                  className="w-full accent-blue-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Density</label>
                <select
                  value={draft.density}
                  onChange={(e) =>
                    update({ density: e.target.value as AppRuntimeTheme['density'] })
                  }
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="compact">Compact</option>
                  <option value="comfortable">Comfortable</option>
                  <option value="spacious">Spacious</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Font</label>
                <select
                  value={draft.fontFamily}
                  onChange={(e) =>
                    update({ fontFamily: e.target.value as AppRuntimeTheme['fontFamily'] })
                  }
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="inter">Inter / Display</option>
                  <option value="system">System UI</option>
                  <option value="mono">Monospace</option>
                  <option value="serif">Editorial Serif</option>
                </select>
              </div>
            </div>
          </div>

          {/* Scoped Custom CSS Section */}
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <LightCodeEditor
              label="Custom Scoped CSS (Light Editor + Linter)"
              language="css"
              value={draft.customCss}
              onChange={(nextCss) => update({ customCss: nextCss })}
              heightClass="h-[220px]"
              placeholder={`.cg-card-elevated {\n  border-color: #cbd5e1;\n}`}
            />
            <p className="text-[11px] text-slate-500">
              All selectors are automatically scoped to the App Runtime canvas. Unsafe directives like{' '}
              <span className="font-mono">@import</span> or external URLs are sanitized.
            </p>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
