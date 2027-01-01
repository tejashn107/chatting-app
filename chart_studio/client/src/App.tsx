import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bot,
  ChevronDown,
  ChevronRight,
  Database,
  FolderKanban,
  HelpCircle,
  Home,
  LayoutDashboard,
  LayoutTemplate,
  LineChart,
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ChartStudioPage } from './pages/ChartStudioPage';
import { DashboardBuilderPage } from './pages/DashboardBuilderPage';
import { DataManagerPage } from './pages/DataManagerPage';
import { HomeDashboardPage } from './pages/HomeDashboardPage';
import { ProjectsPage } from './pages/ProjectsPage';
import {
  AuthScreen,
  FavoritesPage,
  HelpSupportPage,
  RecentActivityPage,
  SettingsPage,
} from './pages/SettingsAndExtrasPages';
import { TemplatesPage } from './pages/TemplatesPage';
import type {
  ActivityLogItem,
  ChartCategory,
  ChartModel,
  ChartTemplate,
  ColorPalette,
  DashboardModel,
  DatasetModel,
  NavSection,
  ProjectModel,
  UserProfile,
  UserSettings,
} from './types';
import { apiRequest, getStoredToken, setStoredToken } from './utils/api';

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  language: 'en',
  autoSave: true,
  notifications: { chartUpdates: true, exportComplete: true, aiInsights: true },
  defaultChartSettings: {
    fontFamily: 'Inter',
    fontSize: 13,
    showGrid: true,
    animate: true,
    legendPosition: 'top',
    decimalPrecision: 2,
  },
  dataPreferences: { missingValueStrategy: 'mean', autoDetectTypes: true },
  customPalettes: [
    {
      id: 'prism-indigo',
      name: 'Prism Indigo',
      colors: ['#6366f1', '#ec4899', '#06b6d4', '#f59e0b', '#8b5cf6', '#10b981'],
    },
    {
      id: 'trading-desk',
      name: 'TradingView Pro',
      colors: ['#2962FF', '#26A69A', '#EF5350', '#FF9800', '#AB47BC', '#00BCD4'],
    },
    {
      id: 'power-exec',
      name: 'Executive BI',
      colors: ['#118DFF', '#12239E', '#E66C37', '#6B007B', '#E044A7', '#744EC2'],
    },
  ],
};

export function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [navSection, setNavSection] = useState<NavSection>('home');
  const [createExpanded, setCreateExpanded] = useState(true);
  const [studioCategory, setStudioCategory] = useState<ChartCategory>('Basic Charts');
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);

  const [projects, setProjects] = useState<ProjectModel[]>([]);
  const [deletedProjects, setDeletedProjects] = useState<ProjectModel[]>([]);
  const [datasets, setDatasets] = useState<DatasetModel[]>([]);
  const [charts, setCharts] = useState<ChartModel[]>([]);
  const [dashboards, setDashboards] = useState<DashboardModel[]>([]);
  const [activities, setActivities] = useState<ActivityLogItem[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [activeChart, setActiveChart] = useState<ChartModel | null>(null);
  const [recentTemplateIds, setRecentTemplateIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const isDark = settings.theme === 'dark';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const loadWorkspace = async () => {
    const [meRes, projRes, trashRes, dsRes, chRes, dashRes, setRes, actRes] =
      await Promise.all([
        apiRequest<{ user: UserProfile }>('/auth/me'),
        apiRequest<{ projects: ProjectModel[] }>('/projects'),
        apiRequest<{ projects: ProjectModel[] }>('/projects/trash/list'),
        apiRequest<{ datasets: DatasetModel[] }>('/datasets'),
        apiRequest<{ charts: ChartModel[] }>('/charts'),
        apiRequest<{ dashboards: DashboardModel[] }>('/dashboards'),
        apiRequest<{ settings: Partial<UserSettings> }>('/settings'),
        apiRequest<{ activities: ActivityLogItem[] }>('/settings/activity'),
      ]);

    setUser(meRes.user);
    setProjects(projRes.projects);
    setDeletedProjects(trashRes.projects);
    setDatasets(dsRes.datasets);
    setCharts(chRes.charts);
    setDashboards(dashRes.dashboards);
    setActivities(actRes.activities);
    setSettings({
      ...DEFAULT_SETTINGS,
      ...setRes.settings,
      customPalettes:
        setRes.settings?.customPalettes && setRes.settings.customPalettes.length > 0
          ? setRes.settings.customPalettes
          : DEFAULT_SETTINGS.customPalettes,
    });
  };

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setBootstrapping(false);
      return;
    }
    loadWorkspace()
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setBootstrapping(false));
  }, []);

  const refreshActivities = async () => {
    const res = await apiRequest<{ activities: ActivityLogItem[] }>('/settings/activity');
    setActivities(res.activities);
  };

  const handleLogin = async (email: string, password: string) => {
    const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    await loadWorkspace();
  };

  const handleRegister = async (
    name: string,
    email: string,
    password: string,
    role: string,
  ) => {
    const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    });
    setStoredToken(res.token);
    await loadWorkspace();
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const handleSaveChart = async (chart: ChartModel): Promise<ChartModel> => {
    if (chart.id) {
      const res = await apiRequest<{ chart: ChartModel }>(`/charts/${chart.id}`, {
        method: 'PUT',
        body: JSON.stringify(chart),
      });
      setCharts((prev) =>
        prev.map((c) => (c.id === res.chart.id ? res.chart : c)),
      );
      setActiveChart(res.chart);
      void refreshActivities();
      return res.chart;
    }
    const res = await apiRequest<{ chart: ChartModel }>('/charts', {
      method: 'POST',
      body: JSON.stringify(chart),
    });
    setCharts((prev) => [res.chart, ...prev]);
    setActiveChart(res.chart);
    void refreshActivities();
    return res.chart;
  };

  const handleDuplicateChart = async (chartId: string) => {
    const res = await apiRequest<{ chart: ChartModel }>(`/charts/${chartId}/duplicate`, {
      method: 'POST',
    });
    setCharts((prev) => [res.chart, ...prev]);
    setActiveChart(res.chart);
    notify(`Duplicated "${res.chart.title}"`);
    void refreshActivities();
  };

  const handleSaveDataset = async (ds: DatasetModel): Promise<DatasetModel> => {
    if (ds.id) {
      const res = await apiRequest<{ dataset: DatasetModel }>(`/datasets/${ds.id}`, {
        method: 'PUT',
        body: JSON.stringify(ds),
      });
      setDatasets((prev) =>
        prev.map((d) => (d.id === res.dataset.id ? res.dataset : d)),
      );
      void refreshActivities();
      return res.dataset;
    }
    const res = await apiRequest<{ dataset: DatasetModel }>('/datasets', {
      method: 'POST',
      body: JSON.stringify(ds),
    });
    setDatasets((prev) => [res.dataset, ...prev]);
    void refreshActivities();
    return res.dataset;
  };

  const handleDeleteDataset = async (id: string) => {
    await apiRequest(`/datasets/${id}`, { method: 'DELETE' });
    setDatasets((prev) => prev.filter((d) => d.id !== id));
    notify('Deleted dataset');
    void refreshActivities();
  };

  const handleSaveDashboard = async (
    dashboard: DashboardModel,
  ): Promise<DashboardModel> => {
    if (dashboard.id) {
      const res = await apiRequest<{ dashboard: DashboardModel }>(
        `/dashboards/${dashboard.id}`,
        { method: 'PUT', body: JSON.stringify(dashboard) },
      );
      setDashboards((prev) =>
        prev.map((d) => (d.id === res.dashboard.id ? res.dashboard : d)),
      );
      void refreshActivities();
      return res.dashboard;
    }
    const res = await apiRequest<{ dashboard: DashboardModel }>('/dashboards', {
      method: 'POST',
      body: JSON.stringify(dashboard),
    });
    setDashboards((prev) => [res.dashboard, ...prev]);
    void refreshActivities();
    return res.dashboard;
  };

  const handleSaveSettings = async (next: UserSettings) => {
    setSettings(next);
    await apiRequest('/settings', {
      method: 'PUT',
      body: JSON.stringify({ settings: next }),
    });
    notify('Saved preferences');
    void refreshActivities();
  };

  const handleUseTemplate = async (tpl: ChartTemplate, openInStudio: boolean) => {
    setRecentTemplateIds((prev) => [tpl.id, ...prev.filter((i) => i !== tpl.id)].slice(0, 5));
    const now = new Date().toISOString();
    const createdDs = await handleSaveDataset({
      id: '',
      name: `${tpl.name} Data`,
      sourceType: 'sample',
      columns: tpl.columns,
      rows: tpl.rows,
      createdAt: now,
      updatedAt: now,
    });
    const newChart: ChartModel = {
      id: '',
      projectId: projects[0]?.id ?? null,
      datasetId: createdDs.id,
      title: tpl.name,
      subtitle: tpl.description,
      category: tpl.chartCategory,
      chartType: tpl.chartType,
      config: {
        xField: tpl.config.xField ?? tpl.columns[0]?.key ?? 'label',
        yFields:
          tpl.config.yFields ??
          tpl.columns.filter((c) => c.type === 'number').map((c) => c.key),
        xAxisLabel: tpl.config.xAxisLabel ?? tpl.columns[0]?.label ?? '',
        yAxisLabel: tpl.config.yAxisLabel ?? tpl.columns[1]?.label ?? '',
        fontSize: settings.defaultChartSettings.fontSize,
        fontFamily: settings.defaultChartSettings.fontFamily,
        fontColor: '',
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: '#334155',
        showGrid: settings.defaultChartSettings.showGrid,
        legendPosition: settings.defaultChartSettings.legendPosition,
        showDataLabels: Boolean(tpl.config.showDataLabels),
        tooltipMode: 'axis',
        lineThickness: 3,
        barWidth: 26,
        barGap: 20,
        useGradient: true,
        paletteId: 'prism-indigo',
        customColors: settings.customPalettes[0]?.colors ?? ['#6366f1', '#ec4899'],
        animate: settings.defaultChartSettings.animate,
        orientation: 'vertical',
        numberFormat: tpl.config.numberFormat ?? 'decimal',
        decimalPrecision:
          tpl.config.decimalPrecision ?? settings.defaultChartSettings.decimalPrecision,
        enableZoom: true,
        enableMultiYAxis: false,
        referenceLines: [],
        annotations: [],
      },
      history: [{ timestamp: now, note: `Created from "${tpl.name}" template` }],
      isFavorite: false,
      createdAt: now,
      updatedAt: now,
    };

    if (openInStudio) {
      setActiveChart(newChart);
      setStudioCategory(tpl.chartCategory);
      setNavSection('create');
      notify(`Loaded "${tpl.name}" into Chart Studio`);
    } else {
      const saved = await handleSaveChart(newChart);
      setActiveChart(saved);
      setStudioCategory(saved.category);
      setNavSection('create');
      notify(`Created chart from template "${tpl.name}"`);
    }
  };

  if (bootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090d16] text-slate-200">
        <div className="flex items-center gap-3 text-sm font-semibold">
          <BarChart3 className="h-6 w-6 animate-pulse text-indigo-500" />
          Loading PrismChart Studio...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onLogin={handleLogin} onRegister={handleRegister} />;
  }

  const navItems: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'projects', label: 'My Projects', icon: FolderKanban },
    { id: 'create', label: 'Create Chart', icon: BarChart3 },
    { id: 'data', label: 'Data Manager', icon: Database },
    { id: 'analytics', label: 'Analytics', icon: LineChart },
    { id: 'ai', label: 'AI Assistant', icon: Bot },
    { id: 'templates', label: 'Templates', icon: LayoutTemplate },
    { id: 'dashboard_builder', label: 'Dashboard Builder', icon: LayoutDashboard },
    { id: 'favorites', label: 'Favorites', icon: Star },
    { id: 'recent', label: 'Recent Activity', icon: Activity },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'help', label: 'Help and Support', icon: HelpCircle },
  ];

  const createSubCategories: ChartCategory[] = [
    'Basic Charts',
    'Advanced Charts',
    'Statistical Charts',
    'Financial Charts',
    'Comparison Charts',
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d121f]">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-glow">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-tight">PrismChart</p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-500">
              Studio Pro
            </p>
          </div>
        </div>
        <button
          onClick={() => setSidebarOpenMobile(false)}
          className="rounded-lg p-1 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3 text-xs font-semibold">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = navSection === item.id;
          if (item.id === 'create') {
            return (
              <div key={item.id}>
                <button
                  onClick={() => {
                    setCreateExpanded((v) => !v);
                    setNavSection('create');
                    setSidebarOpenMobile(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {createExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                </button>
                {createExpanded && (
                  <div className="ml-4 mt-1 space-y-0.5 border-l border-slate-200 pl-3 dark:border-slate-800">
                    {createSubCategories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => {
                          setActiveChart(null);
                          setStudioCategory(cat);
                          setNavSection('create');
                          setSidebarOpenMobile(false);
                        }}
                        className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-[11px] transition ${
                          active && studioCategory === cat
                            ? 'bg-indigo-500/15 font-bold text-indigo-500'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => {
                setNavSection(item.id);
                setSidebarOpenMobile(false);
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2.5 dark:bg-slate-800/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.name
                .split(' ')
                .map((p) => p[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold">{user.name}</p>
              <p className="truncate text-[10px] text-slate-500">{user.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const pageTitles: Record<NavSection, string> = {
    home: 'Workspace Overview',
    projects: 'My Projects',
    create: 'Chart Creation Studio',
    data: 'Data Manager & Spreadsheet',
    analytics: 'Statistical Analytics Engine',
    ai: 'AI Chart Assistant',
    templates: 'Template Library',
    dashboard_builder: 'Dashboard Builder',
    favorites: 'Favorite Charts',
    recent: 'Recent Activity',
    settings: 'User & App Settings',
    help: 'Help & Support',
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpenMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64">{SidebarContent}</div>
          <div
            className="flex-1 bg-slate-950/60"
            onClick={() => setSidebarOpenMobile(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-[#0d121f]/85 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpenMobile(true)}
              className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base font-extrabold tracking-tight sm:text-lg">
              {pageTitles[navSection]}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setActiveChart(null);
                setNavSection('create');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              New Chart
            </button>
            <button
              onClick={() =>
                void handleSaveSettings({
                  ...settings,
                  theme: isDark ? 'light' : 'dark',
                })
              }
              title="Toggle light/dark mode"
              className="rounded-xl border border-slate-200 p-2 hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-600" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={navSection}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
            >
              {navSection === 'home' && (
                <HomeDashboardPage
                  charts={charts}
                  projects={projects}
                  datasets={datasets}
                  activities={activities}
                  recentTemplateIds={recentTemplateIds}
                  isDark={isDark}
                  onNavigate={setNavSection}
                  onOpenChart={(ch) => {
                    setActiveChart(ch);
                    setStudioCategory(ch.category);
                    setNavSection('create');
                  }}
                  onUseTemplate={(tpl) => void handleUseTemplate(tpl, false)}
                  onQuickCreateChart={() => {
                    setActiveChart(null);
                    setNavSection('create');
                  }}
                />
              )}

              {navSection === 'projects' && (
                <ProjectsPage
                  projects={projects}
                  charts={charts}
                  onCreateProject={async (data) => {
                    const res = await apiRequest<{ project: ProjectModel }>('/projects', {
                      method: 'POST',
                      body: JSON.stringify(data),
                    });
                    setProjects((p) => [res.project, ...p]);
                    notify(`Created project "${res.project.name}"`);
                    void refreshActivities();
                  }}
                  onUpdateProject={async (id, patch) => {
                    const res = await apiRequest<{ project: ProjectModel }>(`/projects/${id}`, {
                      method: 'PUT',
                      body: JSON.stringify(patch),
                    });
                    setProjects((p) =>
                      p.map((item) => (item.id === id ? res.project : item)),
                    );
                    notify('Updated project');
                    void refreshActivities();
                  }}
                  onDuplicateProject={async (id) => {
                    const res = await apiRequest<{ project: ProjectModel }>(
                      `/projects/${id}/duplicate`,
                      { method: 'POST' },
                    );
                    setProjects((p) => [res.project, ...p]);
                    notify(`Duplicated "${res.project.name}"`);
                    void refreshActivities();
                  }}
                  onDeleteProject={async (id) => {
                    const target = projects.find((p) => p.id === id);
                    await apiRequest(`/projects/${id}`, { method: 'DELETE' });
                    setProjects((p) => p.filter((item) => item.id !== id));
                    if (target) {
                      setDeletedProjects((d) => [
                        { ...target, isDeleted: true, deletedAt: new Date().toISOString() },
                        ...d,
                      ]);
                    }
                    notify('Moved project to trash');
                    void refreshActivities();
                  }}
                  onOpenChart={(ch) => {
                    setActiveChart(ch);
                    setStudioCategory(ch.category);
                    setNavSection('create');
                  }}
                />
              )}

              {navSection === 'create' && (
                <ChartStudioPage
                  activeChart={activeChart}
                  initialCategory={studioCategory}
                  datasets={datasets}
                  projects={projects}
                  charts={charts}
                  palettes={settings.customPalettes}
                  autoSaveEnabled={settings.autoSave}
                  isDark={isDark}
                  onSaveChart={handleSaveChart}
                  onDuplicateChart={handleDuplicateChart}
                  onSavePalette={(pal: ColorPalette) => {
                    void handleSaveSettings({
                      ...settings,
                      customPalettes: [...settings.customPalettes, pal],
                    });
                  }}
                  onNotify={notify}
                />
              )}

              {navSection === 'data' && (
                <DataManagerPage
                  datasets={datasets}
                  onSaveDataset={handleSaveDataset}
                  onDeleteDataset={handleDeleteDataset}
                  onVisualizeDataset={(datasetId) => {
                    setActiveChart(null);
                    setStudioCategory('Basic Charts');
                    setNavSection('create');
                    notify(`Dataset selected (${datasets.find((d) => d.id === datasetId)?.name ?? ''})`);
                  }}
                  onNotify={notify}
                />
              )}

              {navSection === 'analytics' && (
                <AnalyticsPage datasets={datasets} isDark={isDark} />
              )}

              {navSection === 'ai' && (
                <AiAssistantPage
                  datasets={datasets}
                  isDark={isDark}
                  onOpenGeneratedChart={(ch) => {
                    setActiveChart(ch);
                    setStudioCategory(ch.category);
                    setNavSection('create');
                  }}
                  onSaveGeneratedChart={handleSaveChart}
                  onNotify={notify}
                />
              )}

              {navSection === 'templates' && (
                <TemplatesPage
                  isDark={isDark}
                  onUseTemplate={(tpl) => void handleUseTemplate(tpl, false)}
                  onCustomizeTemplate={(tpl) => void handleUseTemplate(tpl, true)}
                />
              )}

              {navSection === 'dashboard_builder' && (
                <DashboardBuilderPage
                  dashboards={dashboards}
                  charts={charts}
                  datasets={datasets}
                  isDark={isDark}
                  onSaveDashboard={handleSaveDashboard}
                  onNotify={notify}
                />
              )}

              {navSection === 'favorites' && (
                <FavoritesPage
                  charts={charts}
                  datasets={datasets}
                  isDark={isDark}
                  onOpenChart={(ch) => {
                    setActiveChart(ch);
                    setStudioCategory(ch.category);
                    setNavSection('create');
                  }}
                  onToggleFavorite={async (ch) => {
                    await handleSaveChart({ ...ch, isFavorite: !ch.isFavorite });
                  }}
                />
              )}

              {navSection === 'recent' && (
                <RecentActivityPage activities={activities} />
              )}

              {navSection === 'settings' && (
                <SettingsPage
                  user={user}
                  settings={settings}
                  deletedProjects={deletedProjects}
                  onSaveProfile={async (name, role) => {
                    const res = await apiRequest<{ user: UserProfile }>('/auth/profile', {
                      method: 'PUT',
                      body: JSON.stringify({ name, role, avatarColor: user.avatarColor }),
                    });
                    setUser(res.user);
                    notify('Updated profile');
                  }}
                  onSaveSettings={handleSaveSettings}
                  onRestoreProject={async (id) => {
                    const res = await apiRequest<{ project: ProjectModel }>(
                      `/projects/${id}/restore`,
                      { method: 'POST' },
                    );
                    setDeletedProjects((d) => d.filter((p) => p.id !== id));
                    setProjects((p) => [res.project, ...p]);
                    notify(`Restored "${res.project.name}"`);
                  }}
                  onPurgeProject={async (id) => {
                    await apiRequest(`/projects/${id}/permanent`, {
                      method: 'DELETE',
                    });
                    setDeletedProjects((d) => d.filter((p) => p.id !== id));
                    notify('Permanently deleted project');
                  }}
                />
              )}

              {navSection === 'help' && <HelpSupportPage />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Floating Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-2xl ring-1 ring-indigo-500/40 dark:bg-indigo-600">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
