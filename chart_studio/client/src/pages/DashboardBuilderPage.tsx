import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  FileText,
  GripVertical,
  Hash,
  Plus,
  Save,
  Table2,
  Trash2,
} from 'lucide-react';
import { ChartRenderer, type ChartExportHandle } from '../charts/ChartRenderer';
import type {
  ChartModel,
  DashboardModel,
  DashboardPage,
  DashboardWidget,
  DatasetModel,
} from '../types';
import { exportDashboardPagesPdf } from '../utils/exporter';

interface DashboardBuilderPageProps {
  dashboards: DashboardModel[];
  charts: ChartModel[];
  datasets: DatasetModel[];
  isDark: boolean;
  onSaveDashboard: (dashboard: DashboardModel) => Promise<DashboardModel>;
  onNotify: (msg: string) => void;
}

export const DashboardBuilderPage: React.FC<DashboardBuilderPageProps> = ({
  dashboards,
  charts,
  datasets,
  isDark,
  onSaveDashboard,
  onNotify,
}) => {
  const [selectedDashId, setSelectedDashId] = useState(dashboards[0]?.id ?? '');
  const currentSaved =
    dashboards.find((d) => d.id === selectedDashId) ?? dashboards[0];

  const [dashName, setDashName] = useState(currentSaved?.name ?? 'My Dashboard');
  const [pages, setPages] = useState<DashboardPage[]>(
    currentSaved?.pages ?? [{ id: 'p-1', name: 'Page 1', widgets: [] }],
  );
  const [activePageId, setActivePageId] = useState(
    currentSaved?.pages[0]?.id ?? 'p-1',
  );
  const [draggedWidgetId, setDraggedWidgetId] = useState<string | null>(null);
  const [globalFilter, setGlobalFilter] = useState<string>('ALL');
  const [dateRange, setDateRange] = useState<'all' | 'first_half' | 'second_half'>('all');
  const [chartPickerId, setChartPickerId] = useState(charts[0]?.id ?? '');
  const widgetChartRefs = useRef<Record<string, ChartExportHandle | null>>({});

  React.useEffect(() => {
    if (currentSaved && currentSaved.id !== selectedDashId) {
      setSelectedDashId(currentSaved.id);
      setDashName(currentSaved.name);
      setPages(currentSaved.pages);
      setActivePageId(currentSaved.pages[0]?.id ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashboards.length]);

  const selectDashboard = (d: DashboardModel) => {
    setSelectedDashId(d.id);
    setDashName(d.name);
    setPages(d.pages);
    setActivePageId(d.pages[0]?.id ?? '');
  };

  const activePage = pages.find((p) => p.id === activePageId) ?? pages[0];

  const updateActivePageWidgets = (widgets: DashboardWidget[]) => {
    setPages((prev) =>
      prev.map((p) => (p.id === activePage.id ? { ...p, widgets } : p)),
    );
  };

  const addWidget = (type: DashboardWidget['type']) => {
    if (!activePage) return;
    const id = `w-${Date.now()}`;
    let widget: DashboardWidget;
    if (type === 'chart') {
      widget = {
        id,
        type: 'chart',
        chartId: chartPickerId || charts[0]?.id,
        colSpan: 6,
        height: 340,
      };
    } else if (type === 'kpi') {
      widget = {
        id,
        type: 'kpi',
        title: 'Conversion Rate',
        value: '28.4%',
        delta: '+4.2% MoM',
        colSpan: 4,
        height: 140,
      };
    } else if (type === 'text') {
      widget = {
        id,
        type: 'text',
        title: 'Executive Note',
        content: 'Edit this insight block to explain key dashboard findings.',
        colSpan: 4,
        height: 140,
      };
    } else {
      widget = {
        id,
        type: 'table',
        datasetId: datasets[0]?.id,
        title: 'Data Summary Table',
        colSpan: 12,
        height: 280,
      };
    }
    updateActivePageWidgets([...activePage.widgets, widget]);
  };

  const handleDropReorder = (targetId: string) => {
    if (!draggedWidgetId || draggedWidgetId === targetId || !activePage) return;
    const list = [...activePage.widgets];
    const fromIdx = list.findIndex((w) => w.id === draggedWidgetId);
    const toIdx = list.findIndex((w) => w.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    updateActivePageWidgets(list);
    setDraggedWidgetId(null);
  };

  const filterRowsByControls = (ds: DatasetModel) => {
    let rows = [...ds.rows];
    if (dateRange === 'first_half') {
      rows = rows.slice(0, Math.ceil(rows.length / 2));
    } else if (dateRange === 'second_half') {
      rows = rows.slice(Math.floor(rows.length / 2));
    }
    if (globalFilter !== 'ALL') {
      const catKey = ds.columns.find((c) => c.type !== 'number')?.key;
      if (catKey) {
        const subset = rows.filter((r) => String(r[catKey] ?? '') === globalFilter);
        if (subset.length > 0) rows = subset;
      }
    }
    return rows;
  };

  const filterOptions = useMemo(() => {
    const ds = datasets[0];
    const catKey = ds?.columns.find((c) => c.type !== 'number')?.key;
    if (!ds || !catKey) return [];
    return Array.from(new Set(ds.rows.map((r) => String(r[catKey] ?? '')))).slice(0, 12);
  }, [datasets]);

  const handleSave = async () => {
    const now = new Date().toISOString();
    const saved = await onSaveDashboard({
      id: currentSaved?.id ?? '',
      name: dashName.trim() || 'Untitled Dashboard',
      description: currentSaved?.description ?? '',
      pages,
      isFavorite: currentSaved?.isFavorite ?? false,
      createdAt: currentSaved?.createdAt ?? now,
      updatedAt: now,
    });
    selectDashboard(saved);
    onNotify(`Saved dashboard "${saved.name}"`);
  };

  const handleExportCompleteDashboard = async () => {
    if (!activePage) return;
    const images: Array<{ title: string; dataUrl: string; width: number; height: number }> = [];
    for (const w of activePage.widgets) {
      if (w.type === 'chart' && widgetChartRefs.current[w.id]) {
        const ch = charts.find((c) => c.id === w.chartId);
        const dataUrl = await widgetChartRefs.current[w.id]!.exportAsDataUrl({
          format: 'png',
          width: 1100,
          height: 620,
          transparent: false,
        });
        images.push({
          title: ch?.title ?? 'Chart',
          dataUrl,
          width: 1100,
          height: 620,
        });
      }
    }
    if (images.length === 0) {
      onNotify('Add at least one chart widget to export dashboard PDF.');
      return;
    }
    exportDashboardPagesPdf(dashName, images);
    onNotify(`Exported complete dashboard "${dashName}" as PDF`);
  };

  return (
    <div className="space-y-4">
      {/* Top Builder Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={currentSaved?.id ?? ''}
            onChange={(e) => {
              const found = dashboards.find((d) => d.id === e.target.value);
              if (found) selectDashboard(found);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            {dashboards.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <input
            value={dashName}
            onChange={(e) => setDashName(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
          />

          <button
            onClick={async () => {
              const now = new Date().toISOString();
              const created = await onSaveDashboard({
                id: '',
                name: `Dashboard ${dashboards.length + 1}`,
                description: 'Custom multi-page dashboard',
                pages: [{ id: `p-${Date.now()}`, name: 'Overview', widgets: [] }],
                isFavorite: false,
                createdAt: now,
                updatedAt: now,
              });
              selectDashboard(created);
              onNotify('Created new dashboard');
            }}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            + New Dashboard
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void handleExportCompleteDashboard()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5 text-rose-500" />
            Export Dashboard PDF
          </button>
          <button
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Save className="h-3.5 w-3.5" />
            Save Layout
          </button>
        </div>
      </div>

      {/* Add Widgets + Interactive Filters & Date Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={chartPickerId}
            onChange={(e) => setChartPickerId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
          >
            {charts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <button
            onClick={() => addWidget('chart')}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-500"
          >
            <BarChart3 className="h-3.5 w-3.5" /> + Chart
          </button>
          <button
            onClick={() => addWidget('kpi')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold dark:border-slate-700"
          >
            <Hash className="h-3.5 w-3.5 text-emerald-500" /> + KPI Card
          </button>
          <button
            onClick={() => addWidget('text')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold dark:border-slate-700"
          >
            <FileText className="h-3.5 w-3.5 text-amber-500" /> + Text Block
          </button>
          <button
            onClick={() => addWidget('table')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold dark:border-slate-700"
          >
            <Table2 className="h-3.5 w-3.5 text-cyan-500" /> + Table
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="ALL">Filter: All Categories</option>
            {filterOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
            <Calendar className="h-3.5 w-3.5 text-indigo-500" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
              className="bg-transparent outline-none"
            >
              <option value="all">Full Period</option>
              <option value="first_half">First Half</option>
              <option value="second_half">Second Half</option>
            </select>
          </div>
        </div>
      </div>

      {/* Multi-Page Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {pages.map((p) => (
          <button
            key={p.id}
            onClick={() => setActivePageId(p.id)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              activePage?.id === p.id
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {p.name}
          </button>
        ))}
        <button
          onClick={() => {
            const newPage: DashboardPage = {
              id: `p-${Date.now()}`,
              name: `Page ${pages.length + 1}`,
              widgets: [],
            };
            setPages([...pages, newPage]);
            setActivePageId(newPage.id);
          }}
          className="inline-flex items-center gap-1 rounded-xl border border-dashed border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:border-indigo-500 hover:text-indigo-500 dark:border-slate-700"
        >
          <Plus className="h-3.5 w-3.5" /> Add Page
        </button>
      </div>

      {/* 12-Column Drag-and-Drop Resizable Grid */}
      <div className="grid grid-cols-12 gap-4">
        {(activePage?.widgets ?? []).map((w) => {
          const spanClass =
            w.colSpan >= 12
              ? 'col-span-12'
              : w.colSpan >= 7
                ? 'col-span-12 lg:col-span-7'
                : w.colSpan >= 6
                  ? 'col-span-12 lg:col-span-6'
                  : w.colSpan >= 5
                    ? 'col-span-12 lg:col-span-5'
                    : 'col-span-12 md:col-span-6 lg:col-span-4';

          const ch = charts.find((c) => c.id === w.chartId) ?? charts[0];
          const ds =
            datasets.find((d) => d.id === (w.datasetId || ch?.datasetId)) ??
            datasets[0];

          return (
            <div
              key={w.id}
              draggable
              onDragStart={() => setDraggedWidgetId(w.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropReorder(w.id)}
              className={`${spanClass} flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-indigo-500/40 dark:border-slate-800 dark:bg-slate-900`}
            >
              <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-100 pb-2 text-[11px] dark:border-slate-800">
                <div className="flex cursor-grab items-center gap-1.5 font-semibold text-slate-500">
                  <GripVertical className="h-3.5 w-3.5" />
                  <span className="uppercase">{w.type}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <select
                    value={w.colSpan}
                    onChange={(e) => {
                      const nextSpan = Number(e.target.value);
                      updateActivePageWidgets(
                        activePage.widgets.map((item) =>
                          item.id === w.id ? { ...item, colSpan: nextSpan } : item,
                        ),
                      );
                    }}
                    className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value={4}>1/3 Width</option>
                    <option value={5}>5/12 Width</option>
                    <option value={6}>1/2 Width</option>
                    <option value={7}>7/12 Width</option>
                    <option value={12}>Full Width</option>
                  </select>
                  <button
                    onClick={() =>
                      updateActivePageWidgets(
                        activePage.widgets.filter((item) => item.id !== w.id),
                      )
                    }
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {w.type === 'chart' && ch && ds && (
                <ChartRenderer
                  ref={(el) => {
                    widgetChartRefs.current[w.id] = el;
                  }}
                  chartType={ch.chartType}
                  title={ch.title}
                  subtitle={ch.subtitle}
                  config={ch.config}
                  columns={ds.columns}
                  rows={filterRowsByControls(ds)}
                  isDark={isDark}
                  height={w.height}
                />
              )}

              {w.type === 'kpi' && (
                <div className="flex flex-1 flex-col justify-center px-2 py-3">
                  <input
                    value={w.title ?? ''}
                    onChange={(e) =>
                      updateActivePageWidgets(
                        activePage.widgets.map((item) =>
                          item.id === w.id ? { ...item, title: e.target.value } : item,
                        ),
                      )
                    }
                    className="bg-transparent text-xs font-semibold uppercase tracking-wider text-slate-500 outline-none"
                  />
                  <input
                    value={w.value ?? ''}
                    onChange={(e) =>
                      updateActivePageWidgets(
                        activePage.widgets.map((item) =>
                          item.id === w.id ? { ...item, value: e.target.value } : item,
                        ),
                      )
                    }
                    className="mt-1 bg-transparent text-3xl font-extrabold outline-none"
                  />
                  <span className="mt-1 text-xs font-semibold text-emerald-500">
                    {w.delta}
                  </span>
                </div>
              )}

              {w.type === 'text' && (
                <div className="flex flex-1 flex-col gap-1 px-1">
                  <input
                    value={w.title ?? ''}
                    onChange={(e) =>
                      updateActivePageWidgets(
                        activePage.widgets.map((item) =>
                          item.id === w.id ? { ...item, title: e.target.value } : item,
                        ),
                      )
                    }
                    className="bg-transparent text-sm font-bold outline-none"
                  />
                  <textarea
                    rows={3}
                    value={w.content ?? ''}
                    onChange={(e) =>
                      updateActivePageWidgets(
                        activePage.widgets.map((item) =>
                          item.id === w.id ? { ...item, content: e.target.value } : item,
                        ),
                      )
                    }
                    className="w-full resize-none bg-transparent text-xs text-slate-500 outline-none dark:text-slate-300"
                  />
                </div>
              )}

              {w.type === 'table' && ds && (
                <div className="max-h-64 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800">
                      <tr>
                        {ds.columns.map((c) => (
                          <th key={c.key} className="px-2.5 py-2">
                            {c.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filterRowsByControls(ds).map((r, i) => (
                        <tr
                          key={i}
                          className="border-t border-slate-100 dark:border-slate-800"
                        >
                          {ds.columns.map((c) => (
                            <td key={c.key} className="px-2.5 py-1.5 font-mono">
                              {r[c.key]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
