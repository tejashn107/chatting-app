import React, { useState } from 'react';
import { LayoutTemplate, Sliders, Sparkles } from 'lucide-react';
import { ChartRenderer } from '../charts/ChartRenderer';
import { CHART_TEMPLATES, TEMPLATE_CATEGORIES } from '../data/templates';
import type { ChartCustomizationConfig, ChartTemplate, TemplateCategory } from '../types';

interface TemplatesPageProps {
  isDark: boolean;
  onUseTemplate: (template: ChartTemplate) => void;
  onCustomizeTemplate: (template: ChartTemplate) => void;
}

const PREVIEW_BASE_CONFIG: ChartCustomizationConfig = {
  xField: 'month',
  yFields: ['revenue'],
  xAxisLabel: '',
  yAxisLabel: '',
  fontSize: 11,
  fontFamily: 'Inter',
  fontColor: '',
  backgroundColor: 'transparent',
  borderWidth: 0,
  borderColor: 'transparent',
  showGrid: true,
  legendPosition: 'none',
  showDataLabels: false,
  tooltipMode: 'axis',
  lineThickness: 2,
  barWidth: 18,
  barGap: 18,
  useGradient: true,
  paletteId: 'prism-indigo',
  customColors: ['#6366f1', '#ec4899', '#06b6d4', '#f59e0b', '#8b5cf6'],
  animate: false,
  orientation: 'vertical',
  numberFormat: 'decimal',
  decimalPrecision: 1,
  enableZoom: false,
  enableMultiYAxis: false,
  referenceLines: [],
  annotations: [],
};

export const TemplatesPage: React.FC<TemplatesPageProps> = ({
  isDark,
  onUseTemplate,
  onCustomizeTemplate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | TemplateCategory>('All');
  const [sampleModalTemplate, setSampleModalTemplate] = useState<ChartTemplate | null>(null);

  const visibleTemplates =
    selectedCategory === 'All'
      ? CHART_TEMPLATES
      : CHART_TEMPLATES.filter((t) => t.category === selectedCategory);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2">
          <LayoutTemplate className="h-5 w-5 text-indigo-500" />
          <div>
            <h2 className="text-base font-bold">Chart Template Library</h2>
            <p className="text-xs text-slate-500">
              Ready-to-use industry templates with live previews and built-in sample datasets
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', ...TEMPLATE_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {visibleTemplates.map((tpl) => (
          <div
            key={tpl.id}
            className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-500/40 hover:shadow-glass dark:border-slate-800 dark:bg-slate-900"
          >
            <ChartRenderer
              chartType={tpl.chartType}
              title=""
              subtitle=""
              config={{
                ...PREVIEW_BASE_CONFIG,
                ...tpl.config,
              }}
              columns={tpl.columns}
              rows={tpl.rows}
              isDark={isDark}
              height={190}
            />

            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-bold text-indigo-500">
                {tpl.category}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500 dark:bg-slate-800">
                {tpl.chartType.replace(/_/g, ' ')}
              </span>
            </div>

            <h3 className="mt-2 text-base font-bold">{tpl.name}</h3>
            <p className="mt-1 flex-1 text-xs text-slate-500 dark:text-slate-400">
              {tpl.description}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => onUseTemplate(tpl)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Use Template
              </button>
              <button
                onClick={() => onCustomizeTemplate(tpl)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <Sliders className="h-3.5 w-3.5" />
                Customize
              </button>
              <button
                onClick={() => setSampleModalTemplate(tpl)}
                className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                Sample Data
              </button>
            </div>
          </div>
        ))}
      </div>

      {sampleModalTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                {sampleModalTemplate.name} — Sample Data
              </h3>
              <button
                onClick={() => setSampleModalTemplate(null)}
                className="text-xs font-semibold text-slate-500"
              >
                Close
              </button>
            </div>
            <div className="mt-3 max-h-72 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800">
                  <tr>
                    {sampleModalTemplate.columns.map((c) => (
                      <th key={c.key} className="px-3 py-2">
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sampleModalTemplate.rows.map((r, i) => (
                    <tr
                      key={i}
                      className="border-t border-slate-100 dark:border-slate-800"
                    >
                      {sampleModalTemplate.columns.map((c) => (
                        <td key={c.key} className="px-3 py-2 font-mono">
                          {r[c.key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
