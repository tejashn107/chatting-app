import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Columns2,
  Copy,
  Download,
  FilterX,
  History,
  Maximize2,
  Minimize2,
  Redo2,
  Save,
  Share2,
  Sparkles,
  Star,
  Undo2,
} from 'lucide-react';
import { ChartRenderer, type ChartExportHandle } from '../charts/ChartRenderer';
import { ChartCustomizerPanel } from '../components/ChartCustomizerPanel';
import { ExportModal } from '../components/ExportModal';
import { CHART_CATALOG, CHART_CATEGORIES, getChartCatalogItem } from '../data/chartCatalog';
import type {
  ChartCategory,
  ChartCustomizationConfig,
  ChartModel,
  ChartTypeId,
  ColorPalette,
  DatasetModel,
  ProjectModel,
} from '../types';

interface ChartStudioPageProps {
  activeChart: ChartModel | null;
  initialCategory?: ChartCategory;
  datasets: DatasetModel[];
  projects: ProjectModel[];
  charts: ChartModel[];
  palettes: ColorPalette[];
  autoSaveEnabled: boolean;
  isDark: boolean;
  onSaveChart: (chart: ChartModel) => Promise<ChartModel>;
  onDuplicateChart: (chartId: string) => Promise<void>;
  onSavePalette: (palette: ColorPalette) => void;
  onNotify: (msg: string) => void;
}

interface StudioSnapshot {
  title: string;
  subtitle: string;
  chartType: ChartTypeId;
  category: ChartCategory;
  datasetId: string | null;
  projectId: string | null;
  config: ChartCustomizationConfig;
}

function buildDefaultConfig(dataset: DatasetModel | undefined): ChartCustomizationConfig {
  const catCol = dataset?.columns.find((c) => c.type !== 'number') ?? dataset?.columns[0];
  const numCols = dataset?.columns.filter((c) => c.type === 'number') ?? [];
  return {
    xField: catCol?.key ?? 'month',
    yFields: numCols.slice(0, 2).map((c) => c.key),
    secondaryYField: numCols[1]?.key,
    xAxisLabel: catCol?.label ?? 'Category',
    yAxisLabel: numCols[0]?.label ?? 'Value',
    fontSize: 13,
    fontFamily: 'Inter',
    fontColor: '',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#334155',
    showGrid: true,
    legendPosition: 'top',
    showDataLabels: false,
    tooltipMode: 'axis',
    lineThickness: 3,
    barWidth: 26,
    barGap: 20,
    useGradient: true,
    paletteId: 'prism-indigo',
    customColors: ['#6366f1', '#ec4899', '#06b6d4', '#f59e0b', '#8b5cf6', '#10b981'],
    animate: true,
    orientation: 'vertical',
    numberFormat: 'decimal',
    decimalPrecision: 1,
    enableZoom: true,
    enableMultiYAxis: false,
    referenceLines: [],
    annotations: [],
  };
}

export const ChartStudioPage: React.FC<ChartStudioPageProps> = ({
  activeChart,
  initialCategory = 'Basic Charts',
  datasets,
  projects,
  charts,
  palettes,
  autoSaveEnabled,
  isDark,
  onSaveChart,
  onDuplicateChart,
  onSavePalette,
  onNotify,
}) => {
  const chartExportRef = useRef<ChartExportHandle | null>(null);
  const firstDataset = datasets[0];

  const [selectedCategory, setSelectedCategory] = useState<ChartCategory>(
    activeChart?.category ?? initialCategory,
  );
  const [chartId, setChartId] = useState<string | null>(activeChart?.id ?? null);
  const [isFavorite, setIsFavorite] = useState<boolean>(activeChart?.isFavorite ?? false);

  const initialSnapshot: StudioSnapshot = useMemo(() => {
    if (activeChart) {
      return {
        title: activeChart.title,
        subtitle: activeChart.subtitle,
        chartType: activeChart.chartType,
        category: activeChart.category,
        datasetId: activeChart.datasetId ?? firstDataset?.id ?? null,
        projectId: activeChart.projectId ?? projects[0]?.id ?? null,
        config: activeChart.config,
      };
    }
    const defaultCatItem =
      CHART_CATALOG.find((c) => c.category === initialCategory) ?? CHART_CATALOG[1];
    return {
      title: `${defaultCatItem.name} Analysis`,
      subtitle: 'Interactive live workspace',
      chartType: defaultCatItem.id,
      category: defaultCatItem.category,
      datasetId: firstDataset?.id ?? null,
      projectId: projects[0]?.id ?? null,
      config: buildDefaultConfig(firstDataset),
    };
  }, [activeChart, firstDataset, initialCategory, projects]);

  const [snapshot, setSnapshot] = useState<StudioSnapshot>(initialSnapshot);
  const [undoStack, setUndoStack] = useState<StudioSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<StudioSnapshot[]>([]);
  const [saving, setSaving] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareChartId, setCompareChartId] = useState<string>(
    charts[0]?.id ?? '',
  );
  const [fullScreen, setFullScreen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [panelHeight, setPanelHeight] = useState(460);
  const [activeFilterCategory, setActiveFilterCategory] = useState<string | null>(null);
  const [transformMode, setTransformMode] = useState<'none' | 'sort_desc' | 'sort_asc' | 'percent'>('none');

  // Sync when switching to another chart from Home/Projects/AI/Templates
  useEffect(() => {
    setChartId(activeChart?.id ?? null);
    setIsFavorite(activeChart?.isFavorite ?? false);
    setSelectedCategory(activeChart?.category ?? initialCategory);
    setSnapshot(initialSnapshot);
    setUndoStack([]);
    setRedoStack([]);
    setActiveFilterCategory(null);
  }, [activeChart?.id, initialCategory, initialSnapshot]);

  const pushSnapshot = (next: StudioSnapshot) => {
    setUndoStack((prev) => [...prev.slice(-24), snapshot]);
    setRedoStack([]);
    setSnapshot(next);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, snapshot]);
    setSnapshot(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, snapshot]);
    setSnapshot(next);
  };

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+S, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSave(false);
      } else if (e.key === 'Escape' && fullScreen) {
        setFullScreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const activeDataset =
    datasets.find((d) => d.id === snapshot.datasetId) ?? datasets[0];

  const transformedRows = useMemo(() => {
    if (!activeDataset) return [];
    let rows = [...activeDataset.rows];

    if (activeFilterCategory) {
      const filtered = rows.filter(
        (r) => String(r[snapshot.config.xField] ?? '') === activeFilterCategory,
      );
      if (filtered.length > 0) rows = filtered;
    }

    const metric = snapshot.config.yFields[0];
    if (transformMode === 'sort_desc' && metric) {
      rows.sort((a, b) => (Number(b[metric]) || 0) - (Number(a[metric]) || 0));
    } else if (transformMode === 'sort_asc' && metric) {
      rows.sort((a, b) => (Number(a[metric]) || 0) - (Number(b[metric]) || 0));
    } else if (transformMode === 'percent' && metric) {
      const sum = rows.reduce((s, r) => s + Math.abs(Number(r[metric]) || 0), 0) || 1;
      rows = rows.map((r) => ({
        ...r,
        [metric]: Number((((Number(r[metric]) || 0) / sum) * 100).toFixed(2)),
      }));
    }

    return rows;
  }, [activeDataset, activeFilterCategory, snapshot.config.xField, snapshot.config.yFields, transformMode]);

  const handleSave = async (silent = false) => {
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const saved = await onSaveChart({
        id: chartId ?? '',
        projectId: snapshot.projectId,
        datasetId: snapshot.datasetId,
        title: snapshot.title,
        subtitle: snapshot.subtitle,
        category: snapshot.category,
        chartType: snapshot.chartType,
        config: snapshot.config,
        history: activeChart?.history ?? [],
        isFavorite,
        createdAt: activeChart?.createdAt ?? now,
        updatedAt: now,
      });
      setChartId(saved.id);
      if (!silent) onNotify(`Saved "${saved.title}"`);
    } finally {
      setSaving(false);
    }
  };

  // Auto-save debounce for existing charts
  useEffect(() => {
    if (!autoSaveEnabled || !chartId) return;
    const timer = setTimeout(() => {
      void handleSave(true);
    }, 1800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot, isFavorite, autoSaveEnabled, chartId]);

  const categoryCharts = CHART_CATALOG.filter((c) => c.category === selectedCategory);
  const currentCatalog = getChartCatalogItem(snapshot.chartType);
  const comparisonChart = charts.find((c) => c.id === compareChartId) ?? charts[0];
  const comparisonDataset =
    datasets.find((d) => d.id === comparisonChart?.datasetId) ?? datasets[0];

  const handleSelectChartType = (typeId: ChartTypeId) => {
    const item = getChartCatalogItem(typeId);
    const recommendedDs =
      datasets.find((d) => d.id === item.recommendedDatasetId) ??
      datasets.find((d) =>
        typeId.includes('candlestick') || typeId === 'ohlc' || typeId === 'volume' || typeId === 'stock_price'
          ? d.name.toLowerCase().includes('ohlcv') || d.columns.some((c) => c.key === 'open')
          : false,
      ) ??
      activeDataset;

    const nextConfig =
      recommendedDs && recommendedDs.id !== activeDataset?.id
        ? {
            ...snapshot.config,
            xField:
              recommendedDs.columns.find((c) => c.type !== 'number')?.key ??
              recommendedDs.columns[0]?.key ??
              snapshot.config.xField,
            yFields:
              typeId === 'candlestick' || typeId === 'financial_candlestick' || typeId === 'ohlc'
                ? ['open', 'close', 'low', 'high']
                : recommendedDs.columns
                    .filter((c) => c.type === 'number')
                    .slice(0, 2)
                    .map((c) => c.key),
          }
        : snapshot.config;

    pushSnapshot({
      ...snapshot,
      chartType: typeId,
      category: item.category,
      datasetId: recommendedDs?.id ?? snapshot.datasetId,
      config: nextConfig,
    });
  };

  const handleDatasetChange = (newDatasetId: string) => {
    const ds = datasets.find((d) => d.id === newDatasetId);
    if (!ds) return;
    const cat = ds.columns.find((c) => c.type !== 'number') ?? ds.columns[0];
    const nums = ds.columns.filter((c) => c.type === 'number');
    pushSnapshot({
      ...snapshot,
      datasetId: newDatasetId,
      config: {
        ...snapshot.config,
        xField: cat?.key ?? 'label',
        yFields: nums.slice(0, 2).map((c) => c.key),
        xAxisLabel: cat?.label ?? 'Category',
        yAxisLabel: nums[0]?.label ?? 'Value',
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Studio Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={snapshot.projectId ?? ''}
            onChange={(e) =>
              pushSnapshot({ ...snapshot, projectId: e.target.value || null })
            }
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">No Project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                Project: {p.name}
              </option>
            ))}
          </select>

          <select
            value={snapshot.datasetId ?? ''}
            onChange={(e) => handleDatasetChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            {datasets.map((d) => (
              <option key={d.id} value={d.id}>
                Dataset: {d.name} ({d.rows.length})
              </option>
            ))}
          </select>

          <select
            value={transformMode}
            onChange={(e) =>
              setTransformMode(e.target.value as typeof transformMode)
            }
            title="Real-time data transformation"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="none">Transform: Raw</option>
            <option value="sort_desc">Sort High → Low</option>
            <option value="sort_asc">Sort Low → High</option>
            <option value="percent">Normalize % Share</option>
          </select>

          {activeFilterCategory && (
            <button
              onClick={() => setActiveFilterCategory(null)}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-500"
            >
              <FilterX className="h-3.5 w-3.5" />
              Filter: {activeFilterCategory}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo (Ctrl+Z)"
            className="rounded-lg border border-slate-200 p-2 text-xs hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo (Ctrl+Y)"
            className="rounded-lg border border-slate-200 p-2 text-xs hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setIsFavorite((v) => !v)}
            title="Favorite chart"
            className={`rounded-lg border p-2 transition ${
              isFavorite
                ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                : 'border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            <Star className={`h-4 w-4 ${isFavorite ? 'fill-amber-400' : ''}`} />
          </button>
          <button
            onClick={() => setCompareMode((v) => !v)}
            title="Chart Comparison Mode"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold ${
              compareMode
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500'
                : 'border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            <Columns2 className="h-4 w-4" />
            Compare
          </button>
          <button
            onClick={() => setShowHistory((v) => !v)}
            title="Chart History"
            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <History className="h-4 w-4" />
          </button>
          {chartId && (
            <button
              onClick={() => void onDuplicateChart(chartId)}
              title="Duplicate chart"
              className="rounded-lg border border-slate-200 p-2 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <Copy className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={() => {
              const sharePayload = JSON.stringify({
                title: snapshot.title,
                chartType: snapshot.chartType,
                config: snapshot.config,
              });
              void navigator.clipboard?.writeText(sharePayload);
              onNotify('Copied shareable chart configuration JSON');
            }}
            title="Share chart"
            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Share2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setFullScreen((v) => !v)}
            title="Full-screen preview"
            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setShowExport(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4 text-indigo-500" />
            Export
          </button>
          <button
            onClick={() => void handleSave(false)}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-glow hover:bg-indigo-500 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : chartId ? 'Save' : 'Save Chart'}
          </button>
        </div>
      </div>

      {/* Category & Chart Type Gallery */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          {CHART_CATEGORIES.map((cat) => (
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
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categoryCharts.map((item) => {
            const active = snapshot.chartType === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectChartType(item.id)}
                className={`min-w-[165px] shrink-0 rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{item.name}</span>
                  <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                    {item.engine}
                  </span>
                </div>
                <p className="mt-1 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {item.bestFor}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Studio Canvas + Customizer */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-8">
          <div
            className={`${
              fullScreen
                ? 'fixed inset-4 z-50 flex flex-col rounded-2xl border border-slate-700 bg-white p-5 shadow-2xl dark:bg-slate-950'
                : 'rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {currentCatalog.name}
                </span>
                <span>• Click any bar/slice to interactive-filter</span>
              </div>
              {fullScreen ? (
                <button
                  onClick={() => setFullScreen(false)}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-white"
                >
                  <Minimize2 className="h-3.5 w-3.5" /> Exit Full Screen (Esc)
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span>Height: {panelHeight}px</span>
                  <input
                    type="range"
                    min={300}
                    max={720}
                    value={panelHeight}
                    onChange={(e) => setPanelHeight(Number(e.target.value))}
                    className="w-24 accent-indigo-600"
                  />
                </div>
              )}
            </div>

            {activeDataset ? (
              <ChartRenderer
                ref={chartExportRef}
                chartType={snapshot.chartType}
                title={snapshot.title}
                subtitle={snapshot.subtitle}
                config={snapshot.config}
                columns={activeDataset.columns}
                rows={transformedRows}
                isDark={isDark}
                height={fullScreen ? 'calc(100vh - 120px)' : panelHeight}
                onCategoryClick={(val) =>
                  setActiveFilterCategory((prev) => (prev === val ? null : val))
                }
              />
            ) : (
              <div className="flex h-80 items-center justify-center text-sm text-slate-500">
                Select or import a dataset to visualize.
              </div>
            )}
          </div>

          {/* Chart Comparison Mode */}
          {compareMode && comparisonChart && comparisonDataset && (
            <div className="rounded-2xl border border-indigo-500/40 bg-white p-4 dark:bg-slate-900">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-500">
                  Comparison Chart
                </span>
                <select
                  value={comparisonChart.id}
                  onChange={(e) => setCompareChartId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  {charts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.chartType})
                    </option>
                  ))}
                </select>
              </div>
              <ChartRenderer
                chartType={comparisonChart.chartType}
                title={comparisonChart.title}
                subtitle={comparisonChart.subtitle}
                config={comparisonChart.config}
                columns={comparisonDataset.columns}
                rows={comparisonDataset.rows}
                isDark={isDark}
                height={340}
              />
            </div>
          )}

          {showHistory && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Revision History
              </h4>
              <div className="space-y-1.5 text-xs">
                {(activeChart?.history ?? []).length === 0 ? (
                  <p className="text-slate-500">Save the chart to record revision history.</p>
                ) : (
                  activeChart!.history.map((h, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800"
                    >
                      <span>{h.note}</span>
                      <span className="text-slate-400">
                        {new Date(h.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="xl:col-span-4">
          <ChartCustomizerPanel
            title={snapshot.title}
            subtitle={snapshot.subtitle}
            config={snapshot.config}
            columns={activeDataset?.columns ?? []}
            palettes={palettes}
            onTitleChange={(title) => pushSnapshot({ ...snapshot, title })}
            onSubtitleChange={(subtitle) => pushSnapshot({ ...snapshot, subtitle })}
            onConfigChange={(config) => pushSnapshot({ ...snapshot, config })}
            onSavePalette={onSavePalette}
          />
        </div>
      </div>

      {activeDataset && (
        <ExportModal
          isOpen={showExport}
          onClose={() => setShowExport(false)}
          chartRef={chartExportRef}
          title={snapshot.title}
          subtitle={snapshot.subtitle}
          datasetName={activeDataset.name}
          columns={activeDataset.columns}
          rows={transformedRows}
          onExportDone={onNotify}
        />
      )}
    </div>
  );
};
