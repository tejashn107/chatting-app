import React, { useMemo, useState } from 'react';
import { Activity, BarChart2, GitCompare, TrendingUp } from 'lucide-react';
import { ChartRenderer } from '../charts/ChartRenderer';
import type { DatasetModel } from '../types';
import { analyzeColumn, computeCorrelationMatrix } from '../utils/analytics';

interface AnalyticsPageProps {
  datasets: DatasetModel[];
  isDark: boolean;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  datasets,
  isDark,
}) => {
  const [selectedDatasetId, setSelectedDatasetId] = useState(
    datasets[0]?.id ?? '',
  );
  const dataset =
    datasets.find((d) => d.id === selectedDatasetId) ?? datasets[0];

  const numericCols = useMemo(
    () => dataset?.columns.filter((c) => c.type === 'number') ?? [],
    [dataset],
  );
  const categoryCol =
    dataset?.columns.find((c) => c.type !== 'number') ?? dataset?.columns[0];

  const [selectedMetricKey, setSelectedMetricKey] = useState<string>(
    numericCols[0]?.key ?? '',
  );
  const [compareMetricKey, setCompareMetricKey] = useState<string>(
    numericCols[1]?.key ?? numericCols[0]?.key ?? '',
  );

  const primaryCol =
    numericCols.find((c) => c.key === selectedMetricKey) ?? numericCols[0];
  const secondaryCol =
    numericCols.find((c) => c.key === compareMetricKey) ??
    numericCols[1] ??
    numericCols[0];

  const stats = useMemo(() => {
    if (!dataset || !primaryCol) return null;
    return analyzeColumn(dataset.rows, primaryCol);
  }, [dataset, primaryCol]);

  const compareStats = useMemo(() => {
    if (!dataset || !secondaryCol) return null;
    return analyzeColumn(dataset.rows, secondaryCol);
  }, [dataset, secondaryCol]);

  const correlation = useMemo(() => {
    if (!dataset || numericCols.length < 2) return null;
    return computeCorrelationMatrix(dataset.rows, numericCols.slice(0, 5));
  }, [dataset, numericCols]);

  if (!dataset || !primaryCol || !stats) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Import or select a dataset with at least one numeric column to run analytics.
      </div>
    );
  }

  const trendChartRows = dataset.rows.map((r, i) => ({
    label: String(r[categoryCol?.key ?? ''] ?? `Row ${i + 1}`),
    actual: Number(r[primaryCol.key]) || 0,
    movingAvg: stats.movingAverage[i] ?? 0,
    regression: stats.regression.predicted[i] ?? 0,
  }));

  const metricCards = [
    { label: 'Total Sum', value: stats.total.toLocaleString(undefined, { maximumFractionDigits: 2 }) },
    { label: 'Average (Mean)', value: stats.average.toLocaleString(undefined, { maximumFractionDigits: 2 }) },
    { label: 'Median', value: stats.median.toLocaleString(undefined, { maximumFractionDigits: 2 }) },
    { label: 'Minimum', value: stats.min.toLocaleString(undefined, { maximumFractionDigits: 2 }) },
    { label: 'Maximum', value: stats.max.toLocaleString(undefined, { maximumFractionDigits: 2 }) },
    { label: 'Std Deviation (σ)', value: stats.stdDev.toLocaleString(undefined, { maximumFractionDigits: 2 }) },
    { label: 'Variance (σ²)', value: stats.variance.toLocaleString(undefined, { maximumFractionDigits: 2 }) },
    {
      label: 'Period Growth Rate',
      value: `${stats.growthRatePercent >= 0 ? '+' : ''}${stats.growthRatePercent.toFixed(1)}%`,
    },
  ];

  const baseChartConfig = {
    xField: 'label',
    yFields: ['actual', 'movingAvg', 'regression'],
    xAxisLabel: categoryCol?.label ?? 'Index',
    yAxisLabel: primaryCol.label,
    fontSize: 12,
    fontFamily: 'Inter' as const,
    fontColor: '',
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderColor: 'transparent',
    showGrid: true,
    legendPosition: 'top' as const,
    showDataLabels: false,
    tooltipMode: 'axis' as const,
    lineThickness: 3,
    barWidth: 20,
    barGap: 20,
    useGradient: true,
    paletteId: 'prism-indigo',
    customColors: ['#6366f1', '#06b6d4', '#ec4899', '#f59e0b'],
    animate: true,
    orientation: 'vertical' as const,
    numberFormat: 'decimal' as const,
    decimalPrecision: 2,
    enableZoom: true,
    enableMultiYAxis: false,
    referenceLines: [],
    annotations: [],
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <BarChart2 className="h-5 w-5 text-indigo-500" />
          <div>
            <h2 className="text-base font-bold">Statistical &amp; Predictive Analytics</h2>
            <p className="text-xs text-slate-500">
              Descriptive statistics, moving averages, OLS linear regression &amp; correlation
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <select
            value={dataset.id}
            onChange={(e) => {
              setSelectedDatasetId(e.target.value);
              const nextDs = datasets.find((d) => d.id === e.target.value);
              const nums = nextDs?.columns.filter((c) => c.type === 'number') ?? [];
              setSelectedMetricKey(nums[0]?.key ?? '');
              setCompareMetricKey(nums[1]?.key ?? nums[0]?.key ?? '');
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            {datasets.map((d) => (
              <option key={d.id} value={d.id}>
                Dataset: {d.name}
              </option>
            ))}
          </select>

          <select
            value={primaryCol.key}
            onChange={(e) => setSelectedMetricKey(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            {numericCols.map((c) => (
              <option key={c.key} value={c.key}>
                Primary: {c.label}
              </option>
            ))}
          </select>

          <select
            value={secondaryCol?.key ?? ''}
            onChange={(e) => setCompareMetricKey(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            {numericCols.map((c) => (
              <option key={c.key} value={c.key}>
                Compare: {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Statistical Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metricCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {card.label}
            </p>
            <p className="mt-1.5 font-mono text-xl font-extrabold">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Trend, Moving Average, Linear Regression Chart + Regression Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
          <div className="mb-2 flex items-center gap-2 text-sm font-bold">
            <TrendingUp className="h-4 w-4 text-indigo-500" />
            Trend, 3-Period Moving Average &amp; Linear Regression
          </div>
          <ChartRenderer
            chartType="multi_line"
            title={primaryCol.label}
            subtitle={`Slope = ${stats.regression.slope} | R² = ${stats.regression.rSquared} | Trend: ${stats.trendDirection.toUpperCase()}`}
            config={baseChartConfig}
            columns={[
              { key: 'label', label: 'Period', type: 'category' },
              { key: 'actual', label: 'Actual', type: 'number' },
              { key: 'movingAvg', label: 'Moving Avg (3)', type: 'number' },
              { key: 'regression', label: 'Linear Regression', type: 'number' },
            ]}
            rows={trendChartRows}
            isDark={isDark}
            height={340}
          />
        </div>

        {/* Data Comparison & Regression Card */}
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h4 className="flex items-center gap-2 text-sm font-bold">
              <Activity className="h-4 w-4 text-pink-500" />
              Linear Regression Model
            </h4>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800">
                <span>Slope (m)</span>
                <strong className="font-mono">{stats.regression.slope}</strong>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800">
                <span>Intercept (b)</span>
                <strong className="font-mono">{stats.regression.intercept}</strong>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800">
                <span>Coefficient (R²)</span>
                <strong className="font-mono">{stats.regression.rSquared}</strong>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800">
                <span>Trend Direction</span>
                <strong className="uppercase text-indigo-500">
                  {stats.trendDirection}
                </strong>
              </div>
            </div>
          </div>

          {compareStats && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="flex items-center gap-2 text-sm font-bold">
                <GitCompare className="h-4 w-4 text-cyan-500" />
                Comparison: {primaryCol.label} vs {secondaryCol?.label}
              </h4>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span>Average Ratio</span>
                  <strong>
                    {compareStats.average !== 0
                      ? (stats.average / compareStats.average).toFixed(2)
                      : 'N/A'}
                    x
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Primary Growth</span>
                  <strong>{stats.growthRatePercent.toFixed(1)}%</strong>
                </div>
                <div className="flex justify-between">
                  <span>Compare Growth</span>
                  <strong>{compareStats.growthRatePercent.toFixed(1)}%</strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Correlation Matrix + Percentage Share Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {correlation && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
            <h4 className="mb-2 text-sm font-bold">Correlation Matrix (Pearson r)</h4>
            <ChartRenderer
              chartType="correlation_matrix"
              title="Pairwise Variable Correlations"
              subtitle=""
              config={baseChartConfig}
              columns={dataset.columns}
              rows={dataset.rows}
              isDark={isDark}
              height={320}
            />
          </div>
        )}

        <div
          className={`rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 ${
            correlation ? 'lg:col-span-6' : 'lg:col-span-12'
          }`}
        >
          <h4 className="mb-3 text-sm font-bold">
            Row-by-Row Percentage &amp; Moving Average Table
          </h4>
          <div className="max-h-72 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800">
                <tr>
                  <th className="px-3 py-2">{categoryCol?.label ?? 'Item'}</th>
                  <th className="px-3 py-2">{primaryCol.label}</th>
                  <th className="px-3 py-2">% of Total</th>
                  <th className="px-3 py-2">Moving Avg</th>
                  <th className="px-3 py-2">Predicted</th>
                </tr>
              </thead>
              <tbody>
                {trendChartRows.map((row, idx) => (
                  <tr
                    key={idx}
                    className="border-t border-slate-100 dark:border-slate-800"
                  >
                    <td className="px-3 py-2 font-medium">{row.label}</td>
                    <td className="px-3 py-2 font-mono">{row.actual.toLocaleString()}</td>
                    <td className="px-3 py-2 font-mono text-indigo-500">
                      {stats.percentages[idx] ?? 0}%
                    </td>
                    <td className="px-3 py-2 font-mono">{row.movingAvg}</td>
                    <td className="px-3 py-2 font-mono">{row.regression}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
