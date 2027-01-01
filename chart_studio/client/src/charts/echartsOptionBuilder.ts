import * as echarts from 'echarts';
import type {
  ChartCustomizationConfig,
  ChartTypeId,
  DatasetColumn,
  DatasetRow,
} from '../types';
import {
  analyzeColumn,
  calculateMovingAverage,
  computeCorrelationMatrix,
  extractNumericSeries,
  formatChartNumber,
} from '../utils/analytics';

function gaussianPdf(x: number, mean: number, std: number): number {
  const s = std <= 0 ? 1 : std;
  const coeff = 1 / (s * Math.sqrt(2 * Math.PI));
  return coeff * Math.exp(-0.5 * ((x - mean) / s) ** 2);
}

function buildHistogramBins(
  values: number[],
  binCount = 7,
): { labels: string[]; counts: number[]; centers: number[]; binWidth: number } {
  if (values.length === 0) {
    return { labels: ['0'], counts: [0], centers: [0], binWidth: 1 };
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const width = span / binCount;
  const counts = new Array<number>(binCount).fill(0);

  for (const v of values) {
    const idx = Math.min(binCount - 1, Math.floor((v - min) / width));
    counts[idx] += 1;
  }

  const labels: string[] = [];
  const centers: number[] = [];
  for (let i = 0; i < binCount; i++) {
    const lo = min + i * width;
    const hi = lo + width;
    labels.push(`${lo.toFixed(0)}–${hi.toFixed(0)}`);
    centers.push((lo + hi) / 2);
  }
  return { labels, counts, centers, binWidth: width };
}

function makeColorOrGradient(
  hex: string,
  useGradient: boolean,
  horizontal = false,
): string | echarts.graphic.LinearGradient {
  if (!useGradient) return hex;
  return new echarts.graphic.LinearGradient(
    0,
    0,
    horizontal ? 1 : 0,
    horizontal ? 0 : 1,
    [
      { offset: 0, color: hex },
      { offset: 1, color: `${hex}88` },
    ],
  );
}

export function buildEChartsOption(params: {
  chartType: ChartTypeId;
  title: string;
  subtitle: string;
  config: ChartCustomizationConfig;
  columns: DatasetColumn[];
  rows: DatasetRow[];
  isDark: boolean;
}): Record<string, unknown> {
  const { chartType, title, subtitle, config, columns, rows, isDark } = params;
  const palette = config.highContrastAccessibility
    ? ['#FACC15', '#38BDF8', '#F472B6', '#FFFFFF', '#FB923C', '#A78BFA']
    : config.customColors.length > 0
      ? config.customColors
      : ['#6366f1', '#ec4899', '#06b6d4', '#f59e0b', '#8b5cf6', '#10b981'];

  const textColor =
    config.fontColor || (isDark ? '#e2e8f0' : '#0f172a');
  const mutedTextColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.08)';
  const bg =
    config.backgroundColor && config.backgroundColor !== 'transparent'
      ? config.backgroundColor
      : 'transparent';

  const catCols = columns.filter((c) => c.type !== 'number');
  const numCols = columns.filter((c) => c.type === 'number');
  const xKey = config.xField || catCols[0]?.key || columns[0]?.key || 'label';
  const yKeys =
    config.yFields.length > 0
      ? config.yFields
      : numCols.slice(0, 2).map((c) => c.key);
  const primaryY = yKeys[0] || numCols[0]?.key || columns[1]?.key || 'value';
  const secondaryY = config.secondaryYField || yKeys[1];

  const categories = rows.map((r, i) => String(r[xKey] ?? `Item ${i + 1}`));
  const primarySeries = rows.map((r) => {
    const n = Number(r[primaryY]);
    return Number.isFinite(n) ? n : 0;
  });

  const formatVal = (val: number) =>
    formatChartNumber(val, config.numberFormat, config.decimalPrecision);

  const legendBase: Record<string, unknown> =
    config.legendPosition === 'none'
      ? { show: false }
      : {
          show: true,
          textStyle: { color: mutedTextColor, fontFamily: config.fontFamily, fontSize: Math.max(10, config.fontSize - 1) },
          top: config.legendPosition === 'top' ? 48 : undefined,
          bottom: config.legendPosition === 'bottom' ? 6 : undefined,
          left: config.legendPosition === 'left' ? 8 : 'center',
          right: config.legendPosition === 'right' ? 8 : undefined,
          orient:
            config.legendPosition === 'left' || config.legendPosition === 'right'
              ? 'vertical'
              : 'horizontal',
        };

  const titleObj = {
    text: title,
    subtext: subtitle,
    left: 16,
    top: 8,
    textStyle: {
      color: textColor,
      fontSize: config.fontSize + 4,
      fontWeight: 700,
      fontFamily: config.fontFamily,
    },
    subtextStyle: {
      color: mutedTextColor,
      fontSize: Math.max(11, config.fontSize - 1),
      fontFamily: config.fontFamily,
    },
  };

  const tooltipObj =
    config.tooltipMode === 'none'
      ? { show: false }
      : {
          trigger: config.tooltipMode === 'item' ? 'item' : 'axis',
          backgroundColor: isDark ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.96)',
          borderColor: isDark ? '#334155' : '#e2e8f0',
          textStyle: { color: isDark ? '#f8fafc' : '#0f172a', fontFamily: config.fontFamily },
          axisPointer: { type: 'cross' },
        };

  const gridTop = title || subtitle ? (config.legendPosition === 'top' ? 86 : 64) : 44;
  const gridBottom =
    config.enableZoom
      ? 62
      : config.legendPosition === 'bottom'
        ? 48
        : 36;

  const dataZoom = config.enableZoom
    ? [
        { type: 'inside', throttle: 50 },
        {
          type: 'slider',
          height: 18,
          bottom: 10,
          borderColor: 'transparent',
          backgroundColor: isDark ? 'rgba(30,41,59,0.5)' : 'rgba(226,232,240,0.6)',
          fillerColor: `${palette[0]}33`,
        },
      ]
    : undefined;

  const markLineData = config.referenceLines.map((ref) => ({
    name: ref.label,
    yAxis: ref.value,
    lineStyle: { color: ref.color || '#f59e0b', type: 'dashed', width: 2 },
    label: { formatter: `${ref.label}: ${formatVal(ref.value)}`, color: ref.color || '#f59e0b' },
  }));

  const markPointData = config.annotations.map((ann) => ({
    name: ann.label,
    coord: [ann.xValue, ann.yValue],
    value: ann.label,
    itemStyle: { color: palette[1] || '#ec4899' },
  }));

  const baseOption: Record<string, unknown> = {
    backgroundColor: bg,
    color: palette,
    animation: config.animate,
    animationDuration: config.animate ? 550 : 0,
    title: titleObj,
    tooltip: tooltipObj,
    legend: legendBase,
    textStyle: { fontFamily: config.fontFamily, fontSize: config.fontSize, color: textColor },
  };

  // --- PIE & DONUT ---
  if (chartType === 'pie' || chartType === 'donut') {
    const pieData = rows.map((r, i) => ({
      name: String(r[xKey] ?? `Slice ${i + 1}`),
      value: Math.max(0, Number(r[primaryY]) || 0),
    }));
    return {
      ...baseOption,
      tooltip: { ...tooltipObj, trigger: 'item' },
      series: [
        {
          name: primaryY,
          type: 'pie',
          radius: chartType === 'donut' ? ['44%', '72%'] : '68%',
          center: ['50%', '56%'],
          itemStyle: {
            borderRadius: 8,
            borderColor: isDark ? '#0f172a' : '#ffffff',
            borderWidth: 2,
          },
          label: {
            show: config.showDataLabels,
            color: textColor,
            formatter: '{b}: {d}%',
          },
          data: pieData,
        },
      ],
    };
  }

  // --- RADAR ---
  if (chartType === 'radar') {
    const radarIndicators = categories.slice(0, 8).map((cat, idx) => {
      const colMax = Math.max(
        10,
        ...yKeys.map((k) => Number(rows[idx]?.[k]) || 0),
      );
      return { name: cat, max: Math.ceil(colMax * 1.2) };
    });
    return {
      ...baseOption,
      tooltip: { ...tooltipObj, trigger: 'item' },
      radar: {
        indicator: radarIndicators.length > 0 ? radarIndicators : [{ name: 'Metric', max: 100 }],
        center: ['50%', '57%'],
        radius: '62%',
        axisName: { color: mutedTextColor },
        splitArea: { areaStyle: { color: [gridColor, 'transparent'] } },
      },
      series: [
        {
          type: 'radar',
          data: yKeys.map((k, idx) => ({
            name: columns.find((c) => c.key === k)?.label ?? k,
            value: rows.slice(0, 8).map((r) => Number(r[k]) || 0),
            areaStyle: { color: `${palette[idx % palette.length]}38` },
            lineStyle: { width: config.lineThickness },
          })),
        },
      ],
    };
  }

  // --- FUNNEL ---
  if (chartType === 'funnel') {
    return {
      ...baseOption,
      tooltip: { ...tooltipObj, trigger: 'item' },
      series: [
        {
          type: 'funnel',
          left: '12%',
          top: 84,
          bottom: 24,
          width: '76%',
          sort: 'descending',
          gap: 4,
          label: {
            show: true,
            position: 'inside',
            color: '#fff',
            fontWeight: 600,
            formatter: (p: { name: string; value: number }) =>
              `${p.name}: ${formatVal(p.value)}`,
          },
          data: rows.map((r, i) => ({
            name: String(r[xKey] ?? `Stage ${i + 1}`),
            value: Number(r[primaryY]) || 0,
          })),
        },
      ],
    };
  }

  // --- GAUGE ---
  if (chartType === 'gauge') {
    const lastVal = primarySeries[primarySeries.length - 1] ?? 0;
    const maxVal = Math.max(100, ...primarySeries);
    const pct = Math.min(100, Math.round((lastVal / maxVal) * 100));
    return {
      ...baseOption,
      legend: { show: false },
      series: [
        {
          type: 'gauge',
          center: ['50%', '60%'],
          startAngle: 200,
          endAngle: -20,
          min: 0,
          max: 100,
          progress: {
            show: true,
            width: 18,
            roundCap: true,
            itemStyle: {
              color: makeColorOrGradient(palette[0], config.useGradient, true),
            },
          },
          axisLine: { roundCap: true, lineStyle: { width: 18, color: [[1, gridColor]] } },
          pointer: { show: true, length: '55%', width: 5 },
          detail: {
            valueAnimation: config.animate,
            fontSize: config.fontSize + 14,
            fontWeight: 700,
            color: textColor,
            offsetCenter: [0, '28%'],
            formatter: '{value}%',
          },
          title: { offsetCenter: [0, '56%'], color: mutedTextColor, fontSize: config.fontSize },
          data: [{ value: pct, name: `${categories[categories.length - 1] ?? primaryY} Goal` }],
        },
      ],
    };
  }

  // --- TREEMAP & SUNBURST ---
  if (chartType === 'treemap' || chartType === 'sunburst') {
    const children = rows.map((r, i) => ({
      name: String(r[xKey] ?? `Node ${i + 1}`),
      value: Math.max(1, Math.abs(Number(r[primaryY]) || 0)),
    }));
    return {
      ...baseOption,
      tooltip: { ...tooltipObj, trigger: 'item' },
      series: [
        chartType === 'treemap'
          ? {
              type: 'treemap',
              top: 72,
              bottom: 18,
              roam: config.enableZoom,
              breadcrumb: { show: false },
              label: { show: true, formatter: '{b}\n{c}' },
              itemStyle: { borderColor: isDark ? '#0f172a' : '#fff', borderWidth: 2, borderRadius: 6 },
              data: children,
            }
          : {
              type: 'sunburst',
              center: ['50%', '57%'],
              radius: ['16%', '78%'],
              itemStyle: { borderRadius: 6, borderWidth: 2, borderColor: isDark ? '#0f172a' : '#fff' },
              label: { rotate: 'radial', color: '#fff', fontSize: 11 },
              data: [
                {
                  name: primaryY,
                  children,
                },
              ],
            },
      ],
    };
  }

  // --- SANKEY ---
  if (chartType === 'sankey') {
    const sourceKey = columns[0]?.key ?? 'source';
    const targetKey = columns[1]?.key ?? 'target';
    const valKey = numCols[0]?.key ?? columns[2]?.key ?? primaryY;

    const nodeNames = new Set<string>();
    const links: Array<{ source: string; target: string; value: number }> = [];

    rows.forEach((r, idx) => {
      const s = String(r[sourceKey] ?? `Source ${idx}`);
      const t =
        targetKey !== valKey
          ? String(r[targetKey] ?? `Target ${idx}`)
          : `${valKey} Bucket`;
      const v = Math.max(1, Math.abs(Number(r[valKey]) || 1));
      if (s !== t) {
        nodeNames.add(s);
        nodeNames.add(t);
        links.push({ source: s, target: t, value: v });
      }
    });

    return {
      ...baseOption,
      tooltip: { ...tooltipObj, trigger: 'item' },
      series: [
        {
          type: 'sankey',
          top: 76,
          bottom: 24,
          left: 24,
          right: 24,
          nodeAlign: 'justify',
          emphasis: { focus: 'adjacency' },
          lineStyle: { color: 'gradient', curveness: 0.5, opacity: 0.45 },
          label: { color: textColor },
          data: Array.from(nodeNames).map((name, i) => ({
            name,
            itemStyle: { color: palette[i % palette.length] },
          })),
          links,
        },
      ],
    };
  }

  // --- HEATMAP & CORRELATION MATRIX ---
  if (chartType === 'heatmap' || chartType === 'correlation_matrix') {
    if (chartType === 'correlation_matrix' && numCols.length >= 2) {
      const corr = computeCorrelationMatrix(rows, numCols.slice(0, 6));
      return {
        ...baseOption,
        tooltip: { ...tooltipObj, trigger: 'item' },
        grid: { top: gridTop, left: 96, right: 32, bottom: 56 },
        xAxis: { type: 'category', data: corr.labels, axisLabel: { color: mutedTextColor } },
        yAxis: { type: 'category', data: corr.labels, axisLabel: { color: mutedTextColor } },
        visualMap: {
          min: -1,
          max: 1,
          calculable: true,
          orient: 'horizontal',
          left: 'center',
          bottom: 6,
          inRange: { color: ['#ef4444', '#f8fafc', '#6366f1'] },
          textStyle: { color: mutedTextColor },
        },
        series: [
          {
            type: 'heatmap',
            data: corr.matrix,
            label: { show: true, color: '#0f172a', fontWeight: 600 },
          },
        ],
      };
    }

    const heatCols = yKeys.length > 0 ? yKeys : numCols.map((c) => c.key);
    const dataPoints: Array<[number, number, number]> = [];
    let minV = Infinity;
    let maxV = -Infinity;
    rows.forEach((r, rowIdx) => {
      heatCols.forEach((colKey, colIdx) => {
        const val = Number(r[colKey]) || 0;
        minV = Math.min(minV, val);
        maxV = Math.max(maxV, val);
        dataPoints.push([colIdx, rowIdx, val]);
      });
    });

    return {
      ...baseOption,
      tooltip: { ...tooltipObj, trigger: 'item' },
      grid: { top: gridTop, left: 84, right: 24, bottom: 56 },
      xAxis: {
        type: 'category',
        data: heatCols.map((k) => columns.find((c) => c.key === k)?.label ?? k),
        axisLabel: { color: mutedTextColor },
      },
      yAxis: { type: 'category', data: categories, axisLabel: { color: mutedTextColor } },
      visualMap: {
        min: Number.isFinite(minV) ? minV : 0,
        max: Number.isFinite(maxV) && maxV > minV ? maxV : 100,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: 6,
        inRange: { color: ['#1e1b4b', '#6366f1', '#ec4899', '#f59e0b'] },
        textStyle: { color: mutedTextColor },
      },
      series: [
        {
          type: 'heatmap',
          data: dataPoints,
          label: { show: config.showDataLabels, color: '#fff' },
        },
      ],
    };
  }

  // --- CANDLESTICK & FINANCIAL CANDLESTICK ---
  if (chartType === 'candlestick' || chartType === 'financial_candlestick') {
    const ohlcData = rows.map((r) => {
      const open = Number(r.open ?? r[primaryY] ?? 100);
      const close = Number(r.close ?? r[secondaryY ?? primaryY] ?? open * 1.02);
      const low = Number(r.low ?? Math.min(open, close) * 0.98);
      const high = Number(r.high ?? Math.max(open, close) * 1.02);
      return [open, close, low, high];
    });
    const closes = ohlcData.map((d) => d[1]);
    const ma3 = calculateMovingAverage(closes, 3);

    return {
      ...baseOption,
      grid: { top: gridTop, left: 60, right: 24, bottom: gridBottom },
      xAxis: {
        type: 'category',
        data: categories,
        axisLabel: { color: mutedTextColor },
        splitLine: { show: config.showGrid, lineStyle: { color: gridColor } },
      },
      yAxis: {
        scale: true,
        axisLabel: { color: mutedTextColor },
        splitLine: { show: config.showGrid, lineStyle: { color: gridColor } },
      },
      dataZoom,
      series: [
        {
          name: 'OHLC',
          type: 'candlestick',
          data: ohlcData,
          itemStyle: {
            color: '#10b981',
            color0: '#ef4444',
            borderColor: '#10b981',
            borderColor0: '#ef4444',
          },
        },
        ...(chartType === 'financial_candlestick'
          ? [
              {
                name: 'MA(3)',
                type: 'line',
                data: ma3,
                smooth: true,
                showSymbol: false,
                lineStyle: { width: 2, color: '#f59e0b' },
              },
            ]
          : []),
      ],
    };
  }

  // --- WATERFALL / PROFIT & LOSS ---
  if (chartType === 'waterfall' || chartType === 'profit_loss') {
    if (chartType === 'profit_loss') {
      return {
        ...baseOption,
        grid: { top: gridTop, left: 66, right: 24, bottom: gridBottom },
        xAxis: { type: 'category', data: categories, axisLabel: { color: mutedTextColor } },
        yAxis: {
          type: 'value',
          axisLabel: { color: mutedTextColor, formatter: (v: number) => formatVal(v) },
          splitLine: { show: config.showGrid, lineStyle: { color: gridColor } },
        },
        dataZoom,
        series: [
          {
            name: 'P&L Impact',
            type: 'bar',
            barWidth: config.barWidth,
            data: primarySeries.map((v) => ({
              value: v,
              itemStyle: {
                color: v >= 0 ? '#10b981' : '#ef4444',
                borderRadius: v >= 0 ? [6, 6, 0, 0] : [0, 0, 6, 6],
              },
            })),
            label: { show: config.showDataLabels, position: 'top', color: textColor },
          },
        ],
      };
    }

    const placeholders: number[] = [];
    const positives: Array<number | string> = [];
    const negatives: Array<number | string> = [];
    let running = 0;

    primarySeries.forEach((val, idx) => {
      if (idx === 0) {
        placeholders.push(0);
        positives.push(val >= 0 ? val : '-');
        negatives.push(val < 0 ? Math.abs(val) : '-');
        running = val;
      } else if (val >= 0) {
        placeholders.push(running);
        positives.push(val);
        negatives.push('-');
        running += val;
      } else {
        running += val;
        placeholders.push(running);
        positives.push('-');
        negatives.push(Math.abs(val));
      }
    });

    return {
      ...baseOption,
      grid: { top: gridTop, left: 68, right: 24, bottom: gridBottom },
      xAxis: { type: 'category', data: [...categories, 'Net Total'], axisLabel: { color: mutedTextColor } },
      yAxis: {
        type: 'value',
        axisLabel: { color: mutedTextColor, formatter: (v: number) => formatVal(v) },
        splitLine: { show: config.showGrid, lineStyle: { color: gridColor } },
      },
      series: [
        {
          name: 'Base',
          type: 'bar',
          stack: 'total',
          silent: true,
          itemStyle: { color: 'transparent' },
          data: [...placeholders, 0],
        },
        {
          name: 'Increase',
          type: 'bar',
          stack: 'total',
          itemStyle: { color: '#10b981', borderRadius: [6, 6, 0, 0] },
          data: [...positives, running >= 0 ? running : '-'],
        },
        {
          name: 'Decrease',
          type: 'bar',
          stack: 'total',
          itemStyle: { color: '#ef4444', borderRadius: [6, 6, 0, 0] },
          data: [...negatives, running < 0 ? Math.abs(running) : '-'],
        },
      ],
    };
  }

  // --- GANTT ---
  if (chartType === 'gantt') {
    const startKey = yKeys[0] || 'start_day';
    const durKey = yKeys[1] || 'duration';
    const starts = rows.map((r) => Math.max(0, Number(r[startKey]) || 0));
    const durations = rows.map((r) => Math.max(1, Number(r[durKey]) || 2));

    return {
      ...baseOption,
      grid: { top: gridTop, left: 130, right: 28, bottom: gridBottom },
      xAxis: {
        type: 'value',
        name: 'Timeline Units',
        axisLabel: { color: mutedTextColor },
        splitLine: { show: config.showGrid, lineStyle: { color: gridColor } },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: categories,
        axisLabel: { color: textColor },
      },
      series: [
        {
          name: 'Offset',
          type: 'bar',
          stack: 'gantt',
          silent: true,
          itemStyle: { color: 'transparent' },
          data: starts,
        },
        {
          name: 'Duration',
          type: 'bar',
          stack: 'gantt',
          barWidth: 20,
          itemStyle: {
            borderRadius: 8,
            color: makeColorOrGradient(palette[0], config.useGradient, true),
          },
          label: { show: true, position: 'inside', color: '#fff', formatter: '{c}w' },
          data: durations,
        },
      ],
    };
  }

  // --- HISTOGRAM / BELL CURVE / NORMAL DISTRIBUTION / FREQUENCY / CUMULATIVE ---
  if (
    chartType === 'histogram' ||
    chartType === 'bell_curve' ||
    chartType === 'normal_distribution' ||
    chartType === 'frequency_distribution' ||
    chartType === 'cumulative_distribution'
  ) {
    const numericCol = columns.find((c) => c.key === primaryY) ?? numCols[0] ?? columns[0];
    const stats = analyzeColumn(rows, numericCol);
    const values = extractNumericSeries(rows, numericCol.key);
    const bins = buildHistogramBins(values, 7);

    if (chartType === 'normal_distribution') {
      const std = stats.stdDev || 1;
      const xs: string[] = [];
      const ys: number[] = [];
      for (let step = -30; step <= 30; step += 3) {
        const xVal = stats.average + (step / 10) * std;
        xs.push(xVal.toFixed(1));
        ys.push(Number((gaussianPdf(xVal, stats.average, std) * 100).toFixed(3)));
      }
      return {
        ...baseOption,
        grid: { top: gridTop, left: 60, right: 24, bottom: gridBottom },
        xAxis: { type: 'category', data: xs, axisLabel: { color: mutedTextColor } },
        yAxis: { type: 'value', axisLabel: { color: mutedTextColor }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
        series: [
          {
            name: `Normal PDF (μ=${stats.average.toFixed(1)}, σ=${std.toFixed(1)})`,
            type: 'line',
            smooth: true,
            data: ys,
            lineStyle: { width: config.lineThickness, color: palette[0] },
            areaStyle: { color: `${palette[0]}35` },
          },
        ],
      };
    }

    if (chartType === 'cumulative_distribution') {
      const total = bins.counts.reduce((a, b) => a + b, 0) || 1;
      let acc = 0;
      const cdf = bins.counts.map((c) => {
        acc += c;
        return Number(((acc / total) * 100).toFixed(1));
      });
      return {
        ...baseOption,
        grid: { top: gridTop, left: 56, right: 24, bottom: gridBottom },
        xAxis: { type: 'category', data: bins.labels, axisLabel: { color: mutedTextColor } },
        yAxis: { type: 'value', max: 100, axisLabel: { color: mutedTextColor, formatter: '{value}%' }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
        series: [
          {
            name: 'Cumulative %',
            type: 'line',
            smooth: true,
            data: cdf,
            lineStyle: { width: config.lineThickness, color: palette[2] || palette[0] },
            areaStyle: { color: `${palette[2] || palette[0]}30` },
          },
        ],
      };
    }

    const totalCount = values.length || 1;
    const bellLine = bins.centers.map((c) =>
      Number((gaussianPdf(c, stats.average, stats.stdDev) * totalCount * bins.binWidth).toFixed(2)),
    );

    return {
      ...baseOption,
      grid: { top: gridTop, left: 56, right: 24, bottom: gridBottom },
      xAxis: { type: 'category', data: bins.labels, axisLabel: { color: mutedTextColor } },
      yAxis: { type: 'value', axisLabel: { color: mutedTextColor }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
      series: [
        {
          name: 'Frequency',
          type: 'bar',
          barWidth: '82%',
          data: bins.counts,
          itemStyle: {
            color: makeColorOrGradient(palette[0], config.useGradient),
            borderRadius: [6, 6, 0, 0],
          },
        },
        ...(chartType === 'bell_curve' || chartType === 'frequency_distribution'
          ? [
              {
                name: chartType === 'bell_curve' ? 'Gaussian Fit' : 'Frequency Polygon',
                type: 'line',
                smooth: chartType === 'bell_curve',
                data: chartType === 'bell_curve' ? bellLine : bins.counts,
                lineStyle: { width: 3, color: palette[1] || '#ec4899' },
              },
            ]
          : []),
      ],
    };
  }

  // --- REGRESSION & CONTROL CHART ---
  if (chartType === 'regression' || chartType === 'control_chart') {
    const col = columns.find((c) => c.key === primaryY) ?? numCols[0] ?? columns[0];
    const stats = analyzeColumn(rows, col);

    if (chartType === 'control_chart') {
      const ucl = Number((stats.average + 3 * stats.stdDev).toFixed(2));
      const lcl = Number((stats.average - 3 * stats.stdDev).toFixed(2));
      return {
        ...baseOption,
        grid: { top: gridTop, left: 62, right: 32, bottom: gridBottom },
        xAxis: { type: 'category', data: categories, axisLabel: { color: mutedTextColor } },
        yAxis: { type: 'value', scale: true, axisLabel: { color: mutedTextColor }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
        series: [
          {
            name: col.label,
            type: 'line',
            data: primarySeries,
            symbolSize: 8,
            lineStyle: { width: config.lineThickness, color: palette[0] },
            markLine: {
              silent: true,
              data: [
                { name: 'UCL (+3σ)', yAxis: ucl, lineStyle: { color: '#ef4444', type: 'dashed' } },
                { name: 'Mean', yAxis: Number(stats.average.toFixed(2)), lineStyle: { color: '#10b981', type: 'solid' } },
                { name: 'LCL (-3σ)', yAxis: lcl, lineStyle: { color: '#f59e0b', type: 'dashed' } },
              ],
            },
          },
        ],
      };
    }

    return {
      ...baseOption,
      grid: { top: gridTop, left: 62, right: 24, bottom: gridBottom },
      xAxis: { type: 'category', data: categories, axisLabel: { color: mutedTextColor } },
      yAxis: { type: 'value', axisLabel: { color: mutedTextColor }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
      series: [
        {
          name: 'Observed',
          type: 'scatter',
          symbolSize: 11,
          data: primarySeries,
        },
        {
          name: `OLS Fit (R²=${stats.regression.rSquared.toFixed(2)})`,
          type: 'line',
          data: stats.regression.predicted,
          showSymbol: false,
          lineStyle: { width: 3, color: palette[1] || '#ec4899', type: 'dashed' },
        },
      ],
    };
  }

  // --- PARETO ---
  if (chartType === 'pareto') {
    const pairs = rows
      .map((r, i) => ({
        label: String(r[xKey] ?? `Item ${i + 1}`),
        value: Math.max(0, Number(r[primaryY]) || 0),
      }))
      .sort((a, b) => b.value - a.value);
    const total = pairs.reduce((s, p) => s + p.value, 0) || 1;
    let running = 0;
    const cumPct = pairs.map((p) => {
      running += p.value;
      return Number(((running / total) * 100).toFixed(1));
    });

    return {
      ...baseOption,
      grid: { top: gridTop, left: 62, right: 54, bottom: gridBottom },
      xAxis: { type: 'category', data: pairs.map((p) => p.label), axisLabel: { color: mutedTextColor } },
      yAxis: [
        { type: 'value', axisLabel: { color: mutedTextColor }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
        { type: 'value', min: 0, max: 100, axisLabel: { color: mutedTextColor, formatter: '{value}%' }, splitLine: { show: false } },
      ],
      series: [
        {
          name: primaryY,
          type: 'bar',
          barWidth: config.barWidth,
          data: pairs.map((p) => p.value),
          itemStyle: { color: makeColorOrGradient(palette[0], config.useGradient), borderRadius: [6, 6, 0, 0] },
        },
        {
          name: 'Cumulative %',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          data: cumPct,
          lineStyle: { width: 3, color: palette[1] || '#ec4899' },
        },
      ],
    };
  }

  // --- BULLET CHART ---
  if (chartType === 'bullet') {
    const targetKey = secondaryY || primaryY;
    const targets = rows.map((r) => Number(r[targetKey]) || 0);
    return {
      ...baseOption,
      grid: { top: gridTop, left: 100, right: 28, bottom: gridBottom },
      xAxis: { type: 'value', axisLabel: { color: mutedTextColor }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
      yAxis: { type: 'category', data: categories, axisLabel: { color: textColor } },
      series: [
        {
          name: 'Target Range',
          type: 'bar',
          barWidth: 24,
          barGap: '-80%',
          itemStyle: { color: isDark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)', borderRadius: 6 },
          data: targets.map((t) => Math.round(t * 1.15)),
        },
        {
          name: 'Actual',
          type: 'bar',
          barWidth: 12,
          itemStyle: { color: palette[0], borderRadius: 4 },
          data: primarySeries,
        },
      ],
    };
  }

  // --- SCATTER & BUBBLE ---
  if (chartType === 'scatter' || chartType === 'bubble') {
    const secondSeries = rows.map((r) => Number(r[secondaryY || primaryY]) || 10);
    const maxBubble = Math.max(1, ...secondSeries);
    return {
      ...baseOption,
      grid: { top: gridTop, left: 62, right: 28, bottom: gridBottom },
      xAxis: { type: 'category', data: categories, axisLabel: { color: mutedTextColor }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
      yAxis: { type: 'value', axisLabel: { color: mutedTextColor }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
      dataZoom,
      series: [
        {
          name: primaryY,
          type: 'scatter',
          data: primarySeries.map((val, idx) => [idx, val, secondSeries[idx]]),
          symbolSize: (data: number[]) =>
            chartType === 'bubble'
              ? Math.max(14, Math.round((data[2] / maxBubble) * 46))
              : 12,
          itemStyle: { color: palette[0], opacity: 0.85 },
        },
      ],
    };
  }

  // --- VOLUME CHART (Price + Volume Dual Grid) ---
  if (chartType === 'volume') {
    const priceKey = numCols.find((c) => c.key === 'close')?.key ?? primaryY;
    const volKey = numCols.find((c) => c.key === 'volume')?.key ?? secondaryY ?? primaryY;
    return {
      ...baseOption,
      axisPointer: { link: [{ xAxisIndex: 'all' }] },
      grid: [
        { left: 62, right: 24, top: gridTop, height: '44%' },
        { left: 62, right: 24, top: '68%', height: '18%' },
      ],
      xAxis: [
        { type: 'category', data: categories, axisLabel: { show: false } },
        { type: 'category', gridIndex: 1, data: categories, axisLabel: { color: mutedTextColor } },
      ],
      yAxis: [
        { scale: true, axisLabel: { color: mutedTextColor }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
        { gridIndex: 1, splitNumber: 2, axisLabel: { show: false }, splitLine: { show: false } },
      ],
      series: [
        {
          name: priceKey,
          type: 'line',
          smooth: true,
          data: rows.map((r) => Number(r[priceKey]) || 0),
          lineStyle: { width: config.lineThickness, color: palette[0] },
          areaStyle: { color: `${palette[0]}28` },
        },
        {
          name: volKey,
          type: 'bar',
          xAxisIndex: 1,
          yAxisIndex: 1,
          data: rows.map((r) => Number(r[volKey]) || 0),
          itemStyle: { color: palette[2] || '#06b6d4', borderRadius: [3, 3, 0, 0] },
        },
      ],
    };
  }

  // --- FINANCIAL FORECAST ---
  if (chartType === 'financial_forecast') {
    const col = columns.find((c) => c.key === primaryY) ?? numCols[0] ?? columns[0];
    const stats = analyzeColumn(rows, col);
    const futureLabels = ['Proj +1', 'Proj +2', 'Proj +3'];
    const n = primarySeries.length;
    const forecastPoints = [1, 2, 3].map((step) =>
      Number((stats.regression.slope * (n - 1 + step) + stats.regression.intercept).toFixed(2)),
    );

    return {
      ...baseOption,
      grid: { top: gridTop, left: 64, right: 24, bottom: gridBottom },
      xAxis: { type: 'category', data: [...categories, ...futureLabels], axisLabel: { color: mutedTextColor } },
      yAxis: { type: 'value', axisLabel: { color: mutedTextColor, formatter: (v: number) => formatVal(v) }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
      dataZoom,
      series: [
        {
          name: 'Actual',
          type: 'line',
          smooth: true,
          data: [...primarySeries, null, null, null],
          lineStyle: { width: config.lineThickness, color: palette[0] },
          areaStyle: { color: `${palette[0]}25` },
        },
        {
          name: 'Linear Forecast',
          type: 'line',
          smooth: true,
          data: [
            ...new Array(Math.max(0, n - 1)).fill(null),
            primarySeries[n - 1] ?? 0,
            ...forecastPoints,
          ],
          lineStyle: { width: config.lineThickness, type: 'dashed', color: palette[1] || '#ec4899' },
        },
      ],
    };
  }

  // --- PORTFOLIO PERFORMANCE (Indexed to 100) ---
  if (chartType === 'portfolio_performance') {
    const first = primarySeries[0] || 1;
    const indexed = primarySeries.map((v) => Number(((v / first) * 100).toFixed(2)));
    const benchmark = indexed.map((v, i) => Number((100 + i * 4.2).toFixed(2)));
    return {
      ...baseOption,
      grid: { top: gridTop, left: 58, right: 24, bottom: gridBottom },
      xAxis: { type: 'category', data: categories, axisLabel: { color: mutedTextColor } },
      yAxis: { type: 'value', scale: true, axisLabel: { color: mutedTextColor }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
      dataZoom,
      series: [
        {
          name: 'Portfolio Index',
          type: 'line',
          smooth: true,
          data: indexed,
          lineStyle: { width: config.lineThickness, color: palette[0] },
          areaStyle: { color: `${palette[0]}2b` },
        },
        {
          name: 'Benchmark (100 Base)',
          type: 'line',
          smooth: true,
          data: benchmark,
          lineStyle: { width: 2, type: 'dashed', color: palette[3] || '#f59e0b' },
        },
      ],
    };
  }

  // --- YOY COMPARISON & BEFORE/AFTER ---
  if (chartType === 'yoy_comparison' || chartType === 'before_after') {
    const priorKey = yKeys[0] || primaryY;
    const currKey = yKeys[1] || yKeys[0] || primaryY;
    const priorVals = rows.map((r) => Number(r[priorKey]) || 0);
    const currVals = rows.map((r) => Number(r[currKey]) || 0);
    const deltaPct = priorVals.map((p, i) =>
      p !== 0 ? Number((((currVals[i] - p) / Math.abs(p)) * 100).toFixed(1)) : 0,
    );

    return {
      ...baseOption,
      grid: { top: gridTop, left: 64, right: 54, bottom: gridBottom },
      xAxis: { type: 'category', data: categories, axisLabel: { color: mutedTextColor } },
      yAxis: [
        { type: 'value', axisLabel: { color: mutedTextColor, formatter: (v: number) => formatVal(v) }, splitLine: { show: config.showGrid, lineStyle: { color: gridColor } } },
        { type: 'value', axisLabel: { color: mutedTextColor, formatter: '{value}%' }, splitLine: { show: false } },
      ],
      series: [
        {
          name: columns.find((c) => c.key === priorKey)?.label ?? 'Before / Prior',
          type: 'bar',
          barWidth: config.barWidth,
          data: priorVals,
          itemStyle: { color: palette[2] || '#94a3b8', borderRadius: [6, 6, 0, 0] },
        },
        {
          name: columns.find((c) => c.key === currKey)?.label ?? 'After / Current',
          type: 'bar',
          barWidth: config.barWidth,
          data: currVals,
          itemStyle: { color: makeColorOrGradient(palette[0], config.useGradient), borderRadius: [6, 6, 0, 0] },
        },
        {
          name: 'Delta %',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          data: deltaPct,
          lineStyle: { width: 3, color: palette[1] || '#ec4899' },
        },
      ],
    };
  }

  // --- DEFAULT CARTESIAN ENGINE (bar, column, area, stock_price, revenue, multiple_bar, stacked_bar, multi_line, line, grouped_bar) ---
  const isHorizontal =
    chartType === 'bar' ||
    chartType === 'multiple_bar' ||
    config.orientation === 'horizontal';
  const isLineLike =
    chartType === 'area' ||
    chartType === 'stock_price' ||
    chartType === 'multi_line' ||
    chartType === 'line';
  const isStacked = chartType === 'stacked_bar';

  const seriesKeys = yKeys.length > 0 ? yKeys : [primaryY];

  const categoryAxis = {
    type: 'category',
    name: isHorizontal ? config.yAxisLabel : config.xAxisLabel,
    nameLocation: 'middle',
    nameGap: isHorizontal ? 70 : 28,
    data: categories,
    axisLabel: { color: mutedTextColor, fontFamily: config.fontFamily },
    axisLine: { lineStyle: { color: gridColor } },
    splitLine: { show: false },
  };

  const valueAxis = (name: string) => ({
    type: 'value',
    name,
    axisLabel: {
      color: mutedTextColor,
      fontFamily: config.fontFamily,
      formatter: (v: number) => formatVal(v),
    },
    splitLine: { show: config.showGrid, lineStyle: { color: gridColor } },
  });

  const yAxes = config.enableMultiYAxis && seriesKeys.length > 1
    ? [valueAxis(config.yAxisLabel), valueAxis(secondaryY || 'Secondary')]
    : [valueAxis(isHorizontal ? config.xAxisLabel : config.yAxisLabel)];

  const series = seriesKeys.map((key, idx) => {
    const colLabel = columns.find((c) => c.key === key)?.label ?? key;
    const colorHex = palette[idx % palette.length];
    const dataVals = rows.map((r) => Number(r[key]) || 0);

    if (isLineLike) {
      return {
        name: colLabel,
        type: 'line',
        yAxisIndex: config.enableMultiYAxis && idx > 0 ? 1 : 0,
        smooth: true,
        data: dataVals,
        lineStyle: { width: config.lineThickness, color: colorHex },
        itemStyle: { color: colorHex },
        areaStyle:
          chartType === 'area' || chartType === 'stock_price'
            ? { color: `${colorHex}33` }
            : undefined,
        label: { show: config.showDataLabels, color: textColor },
        markLine: idx === 0 && markLineData.length ? { data: markLineData } : undefined,
        markPoint: idx === 0 && markPointData.length ? { data: markPointData } : undefined,
      };
    }

    return {
      name: colLabel,
      type: 'bar',
      stack: isStacked ? 'total' : undefined,
      yAxisIndex: !isHorizontal && config.enableMultiYAxis && idx > 0 ? 1 : 0,
      barMaxWidth: config.barWidth,
      barGap: `${config.barGap}%`,
      data: dataVals,
      itemStyle: {
        color: makeColorOrGradient(colorHex, config.useGradient, isHorizontal),
        borderRadius: isStacked
          ? 0
          : isHorizontal
            ? [0, 6, 6, 0]
            : [6, 6, 0, 0],
      },
      label: {
        show: config.showDataLabels,
        position: isHorizontal ? 'right' : 'top',
        color: textColor,
      },
      markLine: idx === 0 && !isHorizontal && markLineData.length ? { data: markLineData } : undefined,
      markPoint: idx === 0 && !isHorizontal && markPointData.length ? { data: markPointData } : undefined,
    };
  });

  if (chartType === 'revenue' && series.length > 0) {
    series.push({
      name: '3-Period Moving Avg',
      type: 'line',
      yAxisIndex: 0,
      smooth: true,
      data: calculateMovingAverage(primarySeries, 3),
      lineStyle: { width: 3, color: palette[1] || '#ec4899' },
      itemStyle: { color: palette[1] || '#ec4899' },
      areaStyle: undefined,
      label: { show: false, color: textColor },
      markLine: undefined,
      markPoint: undefined,
    } as never);
  }

  return {
    ...baseOption,
    grid: {
      top: gridTop,
      left: isHorizontal ? 116 : 64,
      right: config.enableMultiYAxis ? 60 : 24,
      bottom: gridBottom,
    },
    xAxis: isHorizontal ? yAxes[0] : categoryAxis,
    yAxis: isHorizontal ? categoryAxis : yAxes,
    dataZoom: isHorizontal ? undefined : dataZoom,
    series,
  };
}
