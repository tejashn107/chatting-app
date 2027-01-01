import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import * as echarts from 'echarts';
import {
  Chart as ChartJS,
  registerables,
  type ChartConfiguration,
} from 'chart.js';
import Plotly from 'plotly.js-dist-min';
import type {
  ChartCustomizationConfig,
  ChartEngine,
  ChartTypeId,
  DatasetColumn,
  DatasetRow,
} from '../types';
import { getChartCatalogItem } from '../data/chartCatalog';
import { buildEChartsOption } from './echartsOptionBuilder';
import { convertImageFormat, rasterizeSvgToDataUrl } from '../utils/exporter';

ChartJS.register(...registerables);

export interface ChartExportHandle {
  exportAsDataUrl: (options: {
    format: 'png' | 'jpg' | 'svg';
    width: number;
    height: number;
    transparent: boolean;
  }) => Promise<string>;
}

interface ChartRendererProps {
  chartType: ChartTypeId;
  title: string;
  subtitle: string;
  config: ChartCustomizationConfig;
  columns: DatasetColumn[];
  rows: DatasetRow[];
  isDark: boolean;
  height?: number | string;
  onCategoryClick?: (categoryValue: string) => void;
}

export const ChartRenderer = forwardRef<ChartExportHandle, ChartRendererProps>(
  function ChartRenderer(
    {
      chartType,
      title,
      subtitle,
      config,
      columns,
      rows,
      isDark,
      height = 420,
      onCategoryClick,
    },
    ref,
  ) {
    const echartsContainerRef = useRef<HTMLDivElement | null>(null);
    const echartsInstanceRef = useRef<echarts.ECharts | null>(null);
    const chartJsCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartJsInstanceRef = useRef<ChartJS | null>(null);
    const plotlyContainerRef = useRef<HTMLDivElement | null>(null);

    const catalogItem = getChartCatalogItem(chartType);
    const activeEngine: ChartEngine = config.engineOverride ?? catalogItem.engine;

    const palette = config.highContrastAccessibility
      ? ['#FACC15', '#38BDF8', '#F472B6', '#FFFFFF', '#FB923C', '#A78BFA']
      : config.customColors.length > 0
        ? config.customColors
        : ['#6366f1', '#ec4899', '#06b6d4', '#f59e0b', '#8b5cf6', '#10b981'];

    const catCols = columns.filter((c) => c.type !== 'number');
    const numCols = columns.filter((c) => c.type === 'number');
    const xKey = config.xField || catCols[0]?.key || columns[0]?.key || 'label';
    const yKeys =
      config.yFields.length > 0
        ? config.yFields
        : numCols.slice(0, 2).map((c) => c.key);
    const primaryY = yKeys[0] || numCols[0]?.key || columns[1]?.key || 'value';
    const categories = rows.map((r, i) => String(r[xKey] ?? `Item ${i + 1}`));
    const textColor = config.fontColor || (isDark ? '#e2e8f0' : '#0f172a');
    const mutedColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.08)';

    // Expose unified export across ECharts (SVG), Chart.js (Canvas), and Plotly.js (toImage)
    useImperativeHandle(ref, () => ({
      async exportAsDataUrl({ format, width, height: expHeight, transparent }) {
        const bgColor = transparent
          ? null
          : config.backgroundColor && config.backgroundColor !== 'transparent'
            ? config.backgroundColor
            : isDark
              ? '#0f172a'
              : '#ffffff';

        if (activeEngine === 'echarts' && echartsInstanceRef.current) {
          const svgStr = echartsInstanceRef.current.renderToSVGString();
          if (format === 'svg') {
            return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
          }
          return rasterizeSvgToDataUrl(
            svgStr,
            width,
            expHeight,
            format === 'jpg' ? 'image/jpeg' : 'image/png',
            bgColor,
          );
        }

        if (activeEngine === 'chartjs' && chartJsCanvasRef.current) {
          const rawUrl = chartJsCanvasRef.current.toDataURL('image/png');
          if (format === 'svg') {
            const svgWrap = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${expHeight}"><image href="${rawUrl}" width="${width}" height="${expHeight}"/></svg>`;
            return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgWrap)}`;
          }
          return convertImageFormat(
            rawUrl,
            width,
            expHeight,
            format === 'jpg' ? 'image/jpeg' : 'image/png',
            bgColor,
          );
        }

        if (activeEngine === 'plotly' && plotlyContainerRef.current) {
          if (format === 'svg') {
            const svgUrl = await Plotly.toImage(plotlyContainerRef.current, {
              format: 'svg',
              width,
              height: expHeight,
            });
            return svgUrl;
          }
          const pngUrl = await Plotly.toImage(plotlyContainerRef.current, {
            format: 'png',
            width,
            height: expHeight,
          });
          return convertImageFormat(
            pngUrl,
            width,
            expHeight,
            format === 'jpg' ? 'image/jpeg' : 'image/png',
            bgColor,
          );
        }

        throw new Error('Chart instance not ready for export');
      },
    }));

    // ECharts Lifecycle
    useEffect(() => {
      if (activeEngine !== 'echarts') {
        echartsInstanceRef.current?.dispose();
        echartsInstanceRef.current = null;
        return;
      }
      const el = echartsContainerRef.current;
      if (!el) return;

      if (!echartsInstanceRef.current) {
        echartsInstanceRef.current = echarts.init(el, undefined, {
          renderer: 'svg',
        });
      }

      const instance = echartsInstanceRef.current;
      const option = buildEChartsOption({
        chartType,
        title,
        subtitle,
        config,
        columns,
        rows,
        isDark,
      });
      instance.setOption(option, true);

      instance.off('click');
      instance.on('click', (params: { name?: string }) => {
        if (params.name && onCategoryClick) {
          onCategoryClick(params.name);
        }
      });

      const observer = new ResizeObserver(() => {
        instance.resize();
      });
      observer.observe(el);

      return () => {
        observer.disconnect();
      };
    }, [activeEngine, chartType, title, subtitle, config, columns, rows, isDark, onCategoryClick]);

    // Dispose ECharts on unmount
    useEffect(() => {
      return () => {
        echartsInstanceRef.current?.dispose();
        echartsInstanceRef.current = null;
      };
    }, []);

    // Chart.js Lifecycle (Line Chart & Grouped Bar Chart)
    useEffect(() => {
      if (activeEngine !== 'chartjs') {
        chartJsInstanceRef.current?.destroy();
        chartJsInstanceRef.current = null;
        return;
      }
      const canvas = chartJsCanvasRef.current;
      if (!canvas) return;
      chartJsInstanceRef.current?.destroy();

      const isBar = chartType === 'grouped_bar' || chartType === 'bar' || chartType === 'column';
      const horizontal = config.orientation === 'horizontal' || chartType === 'bar';

      const datasets = (yKeys.length > 0 ? yKeys : [primaryY]).map((key, idx) => {
        const color = palette[idx % palette.length];
        return {
          label: columns.find((c) => c.key === key)?.label ?? key,
          data: rows.map((r) => Number(r[key]) || 0),
          borderColor: color,
          backgroundColor: isBar ? `${color}cc` : `${color}33`,
          borderWidth: config.lineThickness,
          borderRadius: isBar ? 6 : 0,
          tension: 0.35,
          fill: !isBar && config.useGradient,
        };
      });

      const chartConfig: ChartConfiguration = {
        type: isBar ? 'bar' : 'line',
        data: { labels: categories, datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          indexAxis: isBar && horizontal ? 'y' : 'x',
          animation: { duration: config.animate ? 550 : 0 },
          onClick: (_evt, elements) => {
            if (elements.length > 0 && onCategoryClick) {
              const label = categories[elements[0].index];
              if (label) onCategoryClick(label);
            }
          },
          plugins: {
            title: {
              display: Boolean(title),
              text: subtitle ? `${title} — ${subtitle}` : title,
              color: textColor,
              font: { size: config.fontSize + 3, family: config.fontFamily, weight: 'bold' },
            },
            legend: {
              display: config.legendPosition !== 'none',
              position:
                config.legendPosition === 'none'
                  ? 'top'
                  : config.legendPosition,
              labels: { color: mutedColor, font: { family: config.fontFamily } },
            },
            tooltip: {
              enabled: config.tooltipMode !== 'none',
              mode: config.tooltipMode === 'item' ? 'nearest' : 'index',
              intersect: false,
            },
          },
          scales: {
            x: {
              title: { display: Boolean(config.xAxisLabel), text: config.xAxisLabel, color: mutedColor },
              ticks: { color: mutedColor },
              grid: { display: config.showGrid, color: gridColor },
            },
            y: {
              title: { display: Boolean(config.yAxisLabel), text: config.yAxisLabel, color: mutedColor },
              ticks: { color: mutedColor },
              grid: { display: config.showGrid, color: gridColor },
            },
          },
        },
      };

      chartJsInstanceRef.current = new ChartJS(canvas, chartConfig);

      return () => {
        chartJsInstanceRef.current?.destroy();
        chartJsInstanceRef.current = null;
      };
    }, [
      activeEngine,
      chartType,
      title,
      subtitle,
      config,
      columns,
      rows,
      isDark,
      categories,
      yKeys,
      primaryY,
      palette,
      textColor,
      mutedColor,
      gridColor,
      onCategoryClick,
    ]);

    // Plotly.js Lifecycle (Box Plot, Violin Plot, Marimekko, Probability Q-Q Plot, OHLC)
    useEffect(() => {
      if (activeEngine !== 'plotly') return;
      const el = plotlyContainerRef.current;
      if (!el) return;

      const traces: Array<Record<string, unknown>> = [];

      if (chartType === 'ohlc') {
        traces.push({
          type: 'ohlc',
          x: categories,
          open: rows.map((r) => Number(r.open ?? r[primaryY] ?? 100)),
          high: rows.map((r) => Number(r.high ?? r[primaryY] ?? 105)),
          low: rows.map((r) => Number(r.low ?? r[primaryY] ?? 95)),
          close: rows.map((r) => Number(r.close ?? r[primaryY] ?? 102)),
          increasing: { line: { color: '#10b981' } },
          decreasing: { line: { color: '#ef4444' } },
        });
      } else if (chartType === 'probability_plot') {
        const vals = rows
          .map((r) => Number(r[primaryY]))
          .filter((n) => Number.isFinite(n))
          .sort((a, b) => a - b);
        const theoretical = vals.map((_, i) => {
          const p = (i + 0.5) / Math.max(1, vals.length);
          // Probit approximation
          return Number((Math.sqrt(2) * (p * 2 - 1) * 1.4).toFixed(2));
        });
        traces.push({
          type: 'scatter',
          mode: 'markers',
          name: 'Quantiles',
          x: theoretical,
          y: vals,
          marker: { color: palette[0], size: 9 },
        });
      } else if (chartType === 'marimekko') {
        const widths = rows.map((r) => Math.max(10, Number(r[primaryY]) || 20));
        const keys = yKeys.length > 0 ? yKeys : [primaryY];
        keys.forEach((k, idx) => {
          traces.push({
            type: 'bar',
            name: columns.find((c) => c.key === k)?.label ?? k,
            x: categories,
            y: rows.map((r) => Number(r[k]) || 0),
            width: widths.map((w) => w / Math.max(...widths) * 0.9),
            marker: { color: palette[idx % palette.length] },
          });
        });
      } else {
        // boxplot or violin
        const keys = yKeys.length > 0 ? yKeys : [primaryY];
        keys.forEach((k, idx) => {
          traces.push({
            type: chartType === 'violin' ? 'violin' : 'box',
            name: columns.find((c) => c.key === k)?.label ?? k,
            y: rows.map((r) => Number(r[k]) || 0),
            boxpoints: 'all',
            jitter: 0.3,
            marker: { color: palette[idx % palette.length] },
            line: { color: palette[idx % palette.length] },
          });
        });
      }

      const layout: Record<string, unknown> = {
        barmode: chartType === 'marimekko' ? 'stack' : undefined,
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { color: textColor, family: config.fontFamily, size: config.fontSize },
        title: {
          text: subtitle ? `${title}<br><sub>${subtitle}</sub>` : title,
          x: 0.04,
        },
        margin: { t: 64, r: 24, b: 48, l: 56 },
        xaxis: {
          title: config.xAxisLabel,
          gridcolor: gridColor,
          showgrid: config.showGrid,
          rangeslider: { visible: false },
        },
        yaxis: {
          title: config.yAxisLabel,
          gridcolor: gridColor,
          showgrid: config.showGrid,
        },
        showlegend: config.legendPosition !== 'none',
      };

      void Plotly.react(el, traces, layout, {
        responsive: true,
        displayModeBar: config.enableZoom,
      });

      const observer = new ResizeObserver(() => {
        if (el) {
          void Plotly.react(el, traces, layout, { responsive: true });
        }
      });
      observer.observe(el);

      return () => {
        observer.disconnect();
        Plotly.purge(el);
      };
    }, [
      activeEngine,
      chartType,
      title,
      subtitle,
      config,
      columns,
      rows,
      isDark,
      categories,
      yKeys,
      primaryY,
      palette,
      textColor,
      gridColor,
    ]);

    const borderStyle =
      config.borderWidth > 0
        ? `${config.borderWidth}px solid ${config.borderColor || (isDark ? '#334155' : '#cbd5e1')}`
        : undefined;

    const bgStyle =
      config.backgroundColor && config.backgroundColor !== 'transparent'
        ? config.backgroundColor
        : undefined;

    return (
      <div
        className="relative w-full overflow-hidden rounded-xl"
        style={{
          height,
          border: borderStyle,
          backgroundColor: bgStyle,
        }}
      >
        {activeEngine === 'echarts' && (
          <div ref={echartsContainerRef} className="h-full w-full" />
        )}
        {activeEngine === 'chartjs' && (
          <div className="h-full w-full p-3">
            <canvas ref={chartJsCanvasRef} />
          </div>
        )}
        {activeEngine === 'plotly' && (
          <div ref={plotlyContainerRef} className="h-full w-full" />
        )}
        <div className="pointer-events-none absolute bottom-1.5 right-2.5 rounded-full bg-slate-900/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:bg-white/5">
          {activeEngine}
        </div>
      </div>
    );
  },
);
