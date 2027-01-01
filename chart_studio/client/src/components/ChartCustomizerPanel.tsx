import React, { useState } from 'react';
import { Palette, Plus, Trash2 } from 'lucide-react';
import type {
  ChartCustomizationConfig,
  ColorPalette,
  DatasetColumn,
} from '../types';

interface ChartCustomizerPanelProps {
  title: string;
  subtitle: string;
  config: ChartCustomizationConfig;
  columns: DatasetColumn[];
  palettes: ColorPalette[];
  onTitleChange: (title: string) => void;
  onSubtitleChange: (subtitle: string) => void;
  onConfigChange: (next: ChartCustomizationConfig) => void;
  onSavePalette: (palette: ColorPalette) => void;
}

export const ChartCustomizerPanel: React.FC<ChartCustomizerPanelProps> = ({
  title,
  subtitle,
  config,
  columns,
  palettes,
  onTitleChange,
  onSubtitleChange,
  onConfigChange,
  onSavePalette,
}) => {
  const [tab, setTab] = useState<'data' | 'style' | 'axes' | 'overlays'>('data');
  const [newPaletteName, setNewPaletteName] = useState('');
  const [newRefLabel, setNewRefLabel] = useState('Target');
  const [newRefValue, setNewRefValue] = useState('55000');
  const [newAnnLabel, setNewAnnLabel] = useState('Peak');
  const [newAnnX, setNewAnnX] = useState('');
  const [newAnnY, setNewAnnY] = useState('');

  const numericColumns = columns.filter((c) => c.type === 'number');
  const update = (patch: Partial<ChartCustomizationConfig>) => {
    onConfigChange({ ...config, ...patch });
  };

  const toggleYField = (key: string) => {
    const exists = config.yFields.includes(key);
    const next = exists
      ? config.yFields.filter((k) => k !== key)
      : [...config.yFields, key];
    if (next.length > 0) update({ yFields: next });
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="grid grid-cols-4 border-b border-slate-200 p-1.5 text-xs font-semibold dark:border-slate-800">
        {(['data', 'style', 'axes', 'overlays'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg py-2 capitalize transition ${
              tab === t
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        {tab === 'data' && (
          <>
            <div>
              <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                Chart Title
              </label>
              <input
                value={title}
                onChange={(e) => onTitleChange(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                Subtitle
              </label>
              <input
                value={subtitle}
                onChange={(e) => onSubtitleChange(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                X-Axis / Category Field
              </label>
              <select
                value={config.xField}
                onChange={(e) => update({ xField: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {columns.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label} ({c.type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block font-semibold text-slate-600 dark:text-slate-300">
                Y-Axis / Metric Series
              </label>
              <div className="space-y-1.5">
                {numericColumns.map((col) => {
                  const active = config.yFields.includes(col.key);
                  return (
                    <label
                      key={col.key}
                      className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 ${
                        active
                          ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span className="font-medium">{col.label}</span>
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleYField(col.key)}
                        className="h-4 w-4 accent-indigo-600"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block font-semibold">Orientation</label>
                <select
                  value={config.orientation}
                  onChange={(e) =>
                    update({ orientation: e.target.value as 'vertical' | 'horizontal' })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="vertical">Vertical</option>
                  <option value="horizontal">Horizontal</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold">Render Engine</label>
                <select
                  value={config.engineOverride || ''}
                  onChange={(e) =>
                    update({
                      engineOverride: e.target.value
                        ? (e.target.value as ChartCustomizationConfig['engineOverride'])
                        : undefined,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="">Auto (Recommended)</option>
                  <option value="echarts">Apache ECharts</option>
                  <option value="chartjs">Chart.js</option>
                  <option value="plotly">Plotly.js</option>
                </select>
              </div>
            </div>
          </>
        )}

        {tab === 'style' && (
          <>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 font-semibold">
                <Palette className="h-3.5 w-3.5 text-indigo-500" /> Color Palette
              </label>
              <div className="space-y-2">
                {palettes.map((pal) => (
                  <button
                    key={pal.id}
                    onClick={() => update({ paletteId: pal.id, customColors: pal.colors })}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
                      config.paletteId === pal.id
                        ? 'border-indigo-500 bg-indigo-500/10'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="font-medium">{pal.name}</span>
                    <span className="flex gap-1">
                      {pal.colors.slice(0, 5).map((c) => (
                        <span
                          key={c}
                          className="h-3.5 w-3.5 rounded-full"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-slate-300 p-3 dark:border-slate-700">
              <p className="mb-2 font-semibold">Custom Color Palette Creator</p>
              <div className="mb-2 flex flex-wrap gap-2">
                {config.customColors.slice(0, 6).map((hex, i) => (
                  <input
                    key={i}
                    type="color"
                    value={hex}
                    onChange={(e) => {
                      const next = [...config.customColors];
                      next[i] = e.target.value;
                      update({ paletteId: 'custom', customColors: next });
                    }}
                    className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent"
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={newPaletteName}
                  onChange={(e) => setNewPaletteName(e.target.value)}
                  placeholder="Save palette name..."
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  onClick={() => {
                    if (!newPaletteName.trim()) return;
                    const id = `pal-${Date.now()}`;
                    onSavePalette({
                      id,
                      name: newPaletteName.trim(),
                      colors: [...config.customColors],
                    });
                    update({ paletteId: id });
                    setNewPaletteName('');
                  }}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-500"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block font-semibold">Font Family</label>
                <select
                  value={config.fontFamily}
                  onChange={(e) =>
                    update({
                      fontFamily: e.target.value as ChartCustomizationConfig['fontFamily'],
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="Inter">Inter</option>
                  <option value="JetBrains Mono">JetBrains Mono</option>
                  <option value="Georgia">Georgia</option>
                  <option value="System UI">System UI</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold">
                  Font Size ({config.fontSize}px)
                </label>
                <input
                  type="range"
                  min={10}
                  max={20}
                  value={config.fontSize}
                  onChange={(e) => update({ fontSize: Number(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block font-semibold">Font Color</label>
                <input
                  type="color"
                  value={config.fontColor || '#0f172a'}
                  onChange={(e) => update({ fontColor: e.target.value })}
                  className="h-8 w-full cursor-pointer rounded border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Background</label>
                <div className="flex items-center gap-1">
                  <input
                    type="color"
                    value={
                      config.backgroundColor === 'transparent'
                        ? '#0f172a'
                        : config.backgroundColor
                    }
                    onChange={(e) => update({ backgroundColor: e.target.value })}
                    className="h-8 w-full cursor-pointer rounded border border-slate-200 dark:border-slate-700"
                  />
                  <button
                    onClick={() => update({ backgroundColor: 'transparent' })}
                    title="Reset transparent"
                    className="rounded border border-slate-200 px-1.5 py-1 text-[10px] dark:border-slate-700"
                  >
                    Clr
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold">Border ({config.borderWidth}px)</label>
                <input
                  type="range"
                  min={0}
                  max={5}
                  value={config.borderWidth}
                  onChange={(e) => update({ borderWidth: Number(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block font-semibold">Line ({config.lineThickness}px)</label>
                <input
                  type="range"
                  min={1}
                  max={8}
                  value={config.lineThickness}
                  onChange={(e) => update({ lineThickness: Number(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Bar W ({config.barWidth})</label>
                <input
                  type="range"
                  min={8}
                  max={54}
                  value={config.barWidth}
                  onChange={(e) => update({ barWidth: Number(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Spacing ({config.barGap}%)</label>
                <input
                  type="range"
                  min={0}
                  max={60}
                  value={config.barGap}
                  onChange={(e) => update({ barGap: Number(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {[
                { key: 'useGradient', label: 'Gradient Fills' },
                { key: 'animate', label: 'Chart Animations' },
                { key: 'showDataLabels', label: 'Data Labels' },
                { key: 'highContrastAccessibility', label: 'High Contrast (A11y)' },
              ].map((opt) => (
                <label key={opt.key} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(config[opt.key as keyof ChartCustomizationConfig])}
                    onChange={(e) =>
                      update({ [opt.key]: e.target.checked } as Partial<ChartCustomizationConfig>)
                    }
                    className="h-4 w-4 accent-indigo-600"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </>
        )}

        {tab === 'axes' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block font-semibold">X-Axis Title</label>
                <input
                  value={config.xAxisLabel}
                  onChange={(e) => update({ xAxisLabel: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Y-Axis Title</label>
                <input
                  value={config.yAxisLabel}
                  onChange={(e) => update({ yAxisLabel: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block font-semibold">Legend Position</label>
                <select
                  value={config.legendPosition}
                  onChange={(e) =>
                    update({
                      legendPosition: e.target.value as ChartCustomizationConfig['legendPosition'],
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="top">Top</option>
                  <option value="bottom">Bottom</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                  <option value="none">Hidden</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold">Tooltip Mode</label>
                <select
                  value={config.tooltipMode}
                  onChange={(e) =>
                    update({
                      tooltipMode: e.target.value as ChartCustomizationConfig['tooltipMode'],
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="axis">Axis Crosshair</option>
                  <option value="item">Single Item</option>
                  <option value="none">Disabled</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block font-semibold">Number Format</label>
                <select
                  value={config.numberFormat}
                  onChange={(e) =>
                    update({
                      numberFormat: e.target.value as ChartCustomizationConfig['numberFormat'],
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="decimal">Decimal</option>
                  <option value="currency">Currency ($)</option>
                  <option value="percent">Percentage (%)</option>
                  <option value="compact">Compact (K/M)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold">
                  Decimal Precision ({config.decimalPrecision})
                </label>
                <input
                  type="range"
                  min={0}
                  max={4}
                  value={config.decimalPrecision}
                  onChange={(e) => update({ decimalPrecision: Number(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {[
                { key: 'showGrid', label: 'Show Grid Lines' },
                { key: 'enableZoom', label: 'Enable Zoom & Pan Slider' },
                { key: 'enableMultiYAxis', label: 'Enable Dual / Multiple Y-Axis' },
              ].map((opt) => (
                <label key={opt.key} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(config[opt.key as keyof ChartCustomizationConfig])}
                    onChange={(e) =>
                      update({ [opt.key]: e.target.checked } as Partial<ChartCustomizationConfig>)
                    }
                    className="h-4 w-4 accent-indigo-600"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </>
        )}

        {tab === 'overlays' && (
          <>
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <p className="mb-2 font-semibold">Reference / Threshold Lines</p>
              <div className="mb-2 flex gap-1.5">
                <input
                  value={newRefLabel}
                  onChange={(e) => setNewRefLabel(e.target.value)}
                  placeholder="Label"
                  className="w-1/2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="number"
                  value={newRefValue}
                  onChange={(e) => setNewRefValue(e.target.value)}
                  placeholder="Value"
                  className="w-1/3 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  onClick={() => {
                    const num = Number(newRefValue);
                    if (!newRefLabel.trim() || !Number.isFinite(num)) return;
                    update({
                      referenceLines: [
                        ...config.referenceLines,
                        { label: newRefLabel.trim(), value: num, color: '#f59e0b' },
                      ],
                    });
                  }}
                  className="rounded-lg bg-indigo-600 px-2.5 text-white hover:bg-indigo-500"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-1">
                {config.referenceLines.map((rl, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800"
                  >
                    <span>
                      {rl.label}: <strong>{rl.value}</strong>
                    </span>
                    <button
                      onClick={() =>
                        update({
                          referenceLines: config.referenceLines.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <p className="mb-2 font-semibold">Chart Annotations (Callout Pins)</p>
              <div className="mb-2 grid grid-cols-3 gap-1.5">
                <input
                  value={newAnnLabel}
                  onChange={(e) => setNewAnnLabel(e.target.value)}
                  placeholder="Label"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  value={newAnnX}
                  onChange={(e) => setNewAnnX(e.target.value)}
                  placeholder="X (e.g. Nov)"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                />
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={newAnnY}
                    onChange={(e) => setNewAnnY(e.target.value)}
                    placeholder="Y"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    onClick={() => {
                      const yNum = Number(newAnnY);
                      if (!newAnnLabel.trim() || !newAnnX.trim() || !Number.isFinite(yNum)) return;
                      update({
                        annotations: [
                          ...config.annotations,
                          { label: newAnnLabel.trim(), xValue: newAnnX.trim(), yValue: yNum },
                        ],
                      });
                    }}
                    className="rounded-lg bg-indigo-600 px-2 text-white hover:bg-indigo-500"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                {config.annotations.map((ann, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800"
                  >
                    <span>
                      {ann.label} @ ({ann.xValue}, {ann.yValue})
                    </span>
                    <button
                      onClick={() =>
                        update({
                          annotations: config.annotations.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
