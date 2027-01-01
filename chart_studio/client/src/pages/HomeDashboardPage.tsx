import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Clock,
  Database,
  FolderKanban,
  LayoutTemplate,
  PlusCircle,
  Star,
  Upload,
} from 'lucide-react';
import { ChartRenderer } from '../charts/ChartRenderer';
import { CHART_TEMPLATES } from '../data/templates';
import type {
  ActivityLogItem,
  ChartModel,
  ChartTemplate,
  DatasetModel,
  NavSection,
  ProjectModel,
} from '../types';

interface HomeDashboardPageProps {
  charts: ChartModel[];
  projects: ProjectModel[];
  datasets: DatasetModel[];
  activities: ActivityLogItem[];
  recentTemplateIds: string[];
  isDark: boolean;
  onNavigate: (section: NavSection) => void;
  onOpenChart: (chart: ChartModel) => void;
  onUseTemplate: (template: ChartTemplate) => void;
  onQuickCreateChart: () => void;
}

export const HomeDashboardPage: React.FC<HomeDashboardPageProps> = ({
  charts,
  projects,
  datasets,
  activities,
  recentTemplateIds,
  isDark,
  onNavigate,
  onOpenChart,
  onUseTemplate,
  onQuickCreateChart,
}) => {
  const favoriteCharts = charts.filter((c) => c.isFavorite);
  const recentCharts = charts.slice(0, 4);
  const recentProjects = projects.slice(0, 4);
  const recentTemplates = CHART_TEMPLATES.filter((t) =>
    recentTemplateIds.includes(t.id),
  );
  const displayTemplates =
    recentTemplates.length > 0 ? recentTemplates : CHART_TEMPLATES.slice(0, 3);

  const activityDataset = datasets[0];
  const activityByDay = React.useMemo(() => {
    const counts: Record<string, number> = {
      Mon: 3,
      Tue: 5,
      Wed: 4,
      Thu: 7,
      Fri: 6,
      Sat: 2,
      Sun: 3,
    };
    activities.forEach((act) => {
      const day = new Date(act.createdAt).toLocaleDateString('en-US', {
        weekday: 'short',
      });
      if (counts[day] !== undefined) counts[day] += 1;
    });
    return Object.entries(counts).map(([day, edits]) => ({ day, edits }));
  }, [activities]);

  const kpiCards = [
    {
      label: 'Total Charts Created',
      value: charts.length,
      icon: BarChart3,
      accent: 'from-indigo-500 to-violet-500',
      onClick: () => onNavigate('create'),
    },
    {
      label: 'Total Projects',
      value: projects.length,
      icon: FolderKanban,
      accent: 'from-cyan-500 to-blue-500',
      onClick: () => onNavigate('projects'),
    },
    {
      label: 'Total Data Sources',
      value: datasets.length,
      icon: Database,
      accent: 'from-emerald-500 to-teal-500',
      onClick: () => onNavigate('data'),
    },
    {
      label: 'Favorite Charts',
      value: favoriteCharts.length,
      icon: Star,
      accent: 'from-amber-500 to-rose-500',
      onClick: () => onNavigate('favorites'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner with Quick Create & Import Data */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-indigo-600/15 via-violet-600/10 to-cyan-500/10 p-6"
      >
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-500 dark:text-indigo-300">
            PrismChart Enterprise Workspace
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight">
            Turn Raw Datasets into Boardroom Visuals
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Create 46+ chart types across ECharts, Chart.js &amp; Plotly, run statistical regressions, or ask the AI Assistant.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={onQuickCreateChart}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:bg-indigo-500"
          >
            <PlusCircle className="h-4 w-4" />
            Quick Create Chart
          </button>
          <button
            onClick={() => onNavigate('data')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Upload className="h-4 w-4 text-cyan-500" />
            Import Data
          </button>
        </div>
      </motion.div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.button
              key={card.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              onClick={card.onClick}
              className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-indigo-500/40 hover:shadow-glass dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {card.label}
                </p>
                <p className="mt-2 text-3xl font-extrabold">{card.value}</p>
              </div>
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${card.accent} text-white shadow-lg`}
              >
                <Icon className="h-6 w-6" />
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Chart Activity Overview + Favorite Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-500" />
              <h3 className="font-bold">Chart Activity Overview</h3>
            </div>
            <button
              onClick={() => onNavigate('recent')}
              className="text-xs font-semibold text-indigo-500 hover:underline"
            >
              View Full Log
            </button>
          </div>
          <ChartRenderer
            chartType="area"
            title="Weekly Workspace Activity"
            subtitle="Chart edits, imports & AI runs"
            config={{
              xField: 'day',
              yFields: ['edits'],
              xAxisLabel: 'Day',
              yAxisLabel: 'Actions',
              fontSize: 12,
              fontFamily: 'Inter',
              fontColor: '',
              backgroundColor: 'transparent',
              borderWidth: 0,
              borderColor: 'transparent',
              showGrid: true,
              legendPosition: 'none',
              showDataLabels: false,
              tooltipMode: 'axis',
              lineThickness: 3,
              barWidth: 20,
              barGap: 20,
              useGradient: true,
              paletteId: 'prism-indigo',
              customColors: ['#6366f1'],
              animate: true,
              orientation: 'vertical',
              numberFormat: 'decimal',
              decimalPrecision: 0,
              enableZoom: false,
              enableMultiYAxis: false,
              referenceLines: [],
              annotations: [],
            }}
            columns={[
              { key: 'day', label: 'Day', type: 'category' },
              { key: 'edits', label: 'Edits', type: 'number' },
            ]}
            rows={activityByDay}
            isDark={isDark}
            height={250}
          />
        </div>

        {/* Favorite Charts */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <h3 className="font-bold">Favorite Charts</h3>
            </div>
            <button
              onClick={() => onNavigate('favorites')}
              className="text-xs font-semibold text-indigo-500 hover:underline"
            >
              See All
            </button>
          </div>
          <div className="space-y-2.5">
            {favoriteCharts.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                Star any chart in the Studio to pin it here.
              </p>
            ) : (
              favoriteCharts.slice(0, 4).map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => onOpenChart(ch)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left transition hover:border-indigo-500/40 hover:bg-indigo-500/5 dark:border-slate-800"
                >
                  <div>
                    <p className="text-sm font-semibold">{ch.title}</p>
                    <p className="text-xs text-slate-500">
                      {ch.category} • {ch.chartType.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <span className="rounded-lg bg-indigo-500/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-500">
                    Open
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recently Edited Charts */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-cyan-500" />
            <h3 className="font-bold">Recently Edited Charts</h3>
          </div>
          <button
            onClick={() => onNavigate('create')}
            className="text-xs font-semibold text-indigo-500 hover:underline"
          >
            Open Chart Studio →
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {recentCharts.map((ch) => {
            const ds =
              datasets.find((d) => d.id === ch.datasetId) ?? activityDataset;
            return (
              <div
                key={ch.id}
                onClick={() => onOpenChart(ch)}
                className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-3.5 transition hover:-translate-y-0.5 hover:border-indigo-500/50 hover:shadow-glass dark:border-slate-800 dark:bg-slate-900"
              >
                {ds && (
                  <ChartRenderer
                    chartType={ch.chartType}
                    title=""
                    subtitle=""
                    config={{
                      ...ch.config,
                      legendPosition: 'none',
                      enableZoom: false,
                      animate: false,
                    }}
                    columns={ds.columns}
                    rows={ds.rows}
                    isDark={isDark}
                    height={155}
                  />
                )}
                <div className="mt-2.5 flex items-center justify-between">
                  <div>
                    <p className="truncate text-sm font-bold">{ch.title}</p>
                    <p className="text-[11px] text-slate-500">
                      Edited {new Date(ch.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase dark:bg-slate-800">
                    {ch.chartType}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recently Used Templates + Recent Projects */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <LayoutTemplate className="h-4 w-4 text-violet-500" />
              <h3 className="font-bold">Recently Used Templates</h3>
            </div>
            <button
              onClick={() => onNavigate('templates')}
              className="text-xs font-semibold text-indigo-500 hover:underline"
            >
              Browse All 10 Categories
            </button>
          </div>
          <div className="space-y-2.5">
            {displayTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800"
              >
                <div>
                  <p className="text-sm font-semibold">{tpl.name}</p>
                  <p className="text-xs text-slate-500">
                    {tpl.category} • {tpl.chartType.replace(/_/g, ' ')}
                  </p>
                </div>
                <button
                  onClick={() => onUseTemplate(tpl)}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  Use Template
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-emerald-500" />
              <h3 className="font-bold">Recent Projects</h3>
            </div>
            <button
              onClick={() => onNavigate('projects')}
              className="text-xs font-semibold text-indigo-500 hover:underline"
            >
              Manage Projects
            </button>
          </div>
          <div className="space-y-2.5">
            {recentProjects.map((proj) => (
              <div
                key={proj.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800"
              >
                <div className="min-w-0 pr-3">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold">{proj.name}</p>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold dark:bg-slate-800">
                      {proj.folder}
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-500">
                    {proj.description || 'No description'}
                  </p>
                </div>
                <button
                  onClick={() => onNavigate('projects')}
                  className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Open
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
