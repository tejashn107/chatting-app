import React, { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Lightbulb,
  Send,
  Sparkles,
} from 'lucide-react';
import { ChartRenderer } from '../charts/ChartRenderer';
import type {
  AiRecommendationResult,
  ChartCustomizationConfig,
  ChartModel,
  DatasetModel,
} from '../types';
import { apiRequest } from '../utils/api';

interface AiAssistantPageProps {
  datasets: DatasetModel[];
  isDark: boolean;
  onOpenGeneratedChart: (chart: ChartModel) => void;
  onSaveGeneratedChart: (chart: ChartModel) => Promise<ChartModel>;
  onNotify: (msg: string) => void;
}

const EXAMPLE_PROMPTS = [
  'Create a bar chart comparing monthly sales.',
  'Show the growth percentage from January to December.',
  'Generate a pie chart showing department-wise expenses.',
  'Find trends in my uploaded data.',
];

export const AiAssistantPage: React.FC<AiAssistantPageProps> = ({
  datasets,
  isDark,
  onOpenGeneratedChart,
  onSaveGeneratedChart,
  onNotify,
}) => {
  const [selectedDatasetId, setSelectedDatasetId] = useState(
    datasets[0]?.id ?? '',
  );
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiRecommendationResult | null>(null);
  const [error, setError] = useState('');

  const dataset =
    datasets.find((d) => d.id === selectedDatasetId) ?? datasets[0];

  const handleRunPrompt = async (customPrompt?: string) => {
    const query = (customPrompt ?? prompt).trim();
    if (!query || !dataset) return;
    if (customPrompt) setPrompt(customPrompt);
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest<AiRecommendationResult>('/ai/chart', {
        method: 'POST',
        body: JSON.stringify({
          prompt: query,
          columns: dataset.columns,
          rows: dataset.rows,
        }),
      });
      setResult(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const buildChartModelFromAi = (): ChartModel | null => {
    if (!result || !dataset) return null;
    const now = new Date().toISOString();
    const config: ChartCustomizationConfig = {
      xField: result.xField,
      yFields: result.yFields,
      xAxisLabel: result.xField,
      yAxisLabel: result.yFields.join(', '),
      fontSize: 13,
      fontFamily: 'Inter',
      fontColor: '',
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: '#334155',
      showGrid: true,
      legendPosition: 'top',
      showDataLabels: result.chartType === 'pie' || result.chartType === 'donut',
      tooltipMode: 'axis',
      lineThickness: 3,
      barWidth: 26,
      barGap: 20,
      useGradient: true,
      paletteId: 'prism-indigo',
      customColors: ['#6366f1', '#ec4899', '#06b6d4', '#f59e0b', '#8b5cf6'],
      animate: true,
      orientation: result.chartType === 'bar' ? 'horizontal' : 'vertical',
      numberFormat: 'decimal',
      decimalPrecision: 1,
      enableZoom: true,
      enableMultiYAxis: false,
      referenceLines: [],
      annotations: [],
    };
    return {
      id: '',
      projectId: null,
      datasetId: dataset.id,
      title: result.title,
      subtitle: result.subtitle,
      category: result.category,
      chartType: result.chartType,
      config,
      history: [{ timestamp: now, note: `Generated via AI (${result.provider})` }],
      isFavorite: false,
      createdAt: now,
      updatedAt: now,
    };
  };

  const generatedModel = buildChartModelFromAi();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-600/15 via-slate-900/5 to-pink-500/10 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-glow">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold">AI Chart Assistant</h2>
              <p className="text-xs text-slate-500 dark:text-slate-300">
                Natural-language chart synthesis, trend explanation &amp; statistical anomaly detection (Gemini / OpenAI ready with zero-config local NLP engine)
              </p>
            </div>
          </div>

          <select
            value={dataset?.id ?? ''}
            onChange={(e) => setSelectedDatasetId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
          >
            {datasets.map((ds) => (
              <option key={ds.id} value={ds.id}>
                Target Data: {ds.name} ({ds.rows.length} rows)
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex gap-2">
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleRunPrompt();
            }}
            placeholder='Ask e.g. "Create a bar chart comparing monthly sales" or "Find trends in my uploaded data"...'
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
          />
          <button
            disabled={loading || !prompt.trim()}
            onClick={() => void handleRunPrompt()}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-glow hover:bg-indigo-500 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {loading ? 'Analyzing...' : 'Generate'}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLE_PROMPTS.map((ex) => (
            <button
              key={ex}
              onClick={() => void handleRunPrompt(ex)}
              className="rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-medium hover:border-indigo-500 hover:text-indigo-500 dark:border-slate-700 dark:bg-slate-900/70"
            >
              “{ex}”
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-3 rounded-xl bg-rose-500/10 px-4 py-2 text-xs text-rose-500">
            {error}
          </div>
        )}
      </div>

      {result && generatedModel && dataset && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-500" />
                <span className="text-sm font-bold">{result.title}</span>
                <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-indigo-500">
                  {result.provider} • {result.chartType.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    const saved = await onSaveGeneratedChart(generatedModel);
                    onNotify(`Saved AI chart "${saved.title}"`);
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Save to Library
                </button>
                <button
                  onClick={() => onOpenGeneratedChart(generatedModel)}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  Customize in Studio
                </button>
              </div>
            </div>

            <ChartRenderer
              chartType={generatedModel.chartType}
              title={generatedModel.title}
              subtitle={generatedModel.subtitle}
              config={generatedModel.config}
              columns={dataset.columns}
              rows={dataset.rows}
              isDark={isDark}
              height={390}
            />
          </div>

          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="flex items-center gap-2 text-sm font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                AI Chart Explanation
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {result.explanation}
              </p>
              {result.summaryStats.growthPercent !== undefined && (
                <div className="mt-3 rounded-xl bg-indigo-500/10 px-3 py-2 text-xs font-bold text-indigo-500">
                  Net Period Growth:{' '}
                  {result.summaryStats.growthPercent >= 0 ? '+' : ''}
                  {result.summaryStats.growthPercent.toFixed(1)}%
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="flex items-center gap-2 text-sm font-bold">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Unusual Value Detection
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {result.anomalies.map((a, i) => (
                  <li key={i} className="rounded-lg bg-amber-500/10 px-2.5 py-2">
                    {a}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="flex items-center gap-2 text-sm font-bold">
                <Lightbulb className="h-4 w-4 text-cyan-500" />
                Design &amp; Analytical Suggestions
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {result.recommendations.map((rec, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-indigo-500">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
