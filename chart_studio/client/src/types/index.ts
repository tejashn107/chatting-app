export type ChartCategory =
  | 'Basic Charts'
  | 'Advanced Charts'
  | 'Statistical Charts'
  | 'Financial Charts'
  | 'Comparison Charts';

export type ChartTypeId =
  // Basic Charts
  | 'bar'
  | 'column'
  | 'line'
  | 'area'
  | 'pie'
  | 'donut'
  | 'scatter'
  | 'bubble'
  | 'histogram'
  | 'radar'
  // Advanced Charts
  | 'heatmap'
  | 'waterfall'
  | 'funnel'
  | 'treemap'
  | 'sunburst'
  | 'sankey'
  | 'boxplot'
  | 'violin'
  | 'candlestick'
  | 'gantt'
  | 'gauge'
  | 'bullet'
  | 'pareto'
  | 'marimekko'
  // Statistical Charts
  | 'normal_distribution'
  | 'bell_curve'
  | 'regression'
  | 'correlation_matrix'
  | 'probability_plot'
  | 'control_chart'
  | 'frequency_distribution'
  | 'cumulative_distribution'
  // Financial Charts
  | 'stock_price'
  | 'financial_candlestick'
  | 'ohlc'
  | 'volume'
  | 'portfolio_performance'
  | 'revenue'
  | 'profit_loss'
  | 'financial_forecast'
  // Comparison Charts
  | 'multiple_bar'
  | 'grouped_bar'
  | 'stacked_bar'
  | 'multi_line'
  | 'before_after'
  | 'yoy_comparison';

export type ChartEngine = 'echarts' | 'chartjs' | 'plotly';

export interface ChartCatalogItem {
  id: ChartTypeId;
  name: string;
  category: ChartCategory;
  engine: ChartEngine;
  description: string;
  bestFor: string;
  recommendedDatasetId: string;
}

export interface ReferenceLineConfig {
  label: string;
  value: number;
  color: string;
}

export interface AnnotationConfig {
  label: string;
  xValue: string;
  yValue: number;
}

export interface ChartCustomizationConfig {
  xField: string;
  yFields: string[];
  secondaryYField?: string;
  xAxisLabel: string;
  yAxisLabel: string;
  fontSize: number;
  fontFamily: 'Inter' | 'JetBrains Mono' | 'Georgia' | 'System UI';
  fontColor: string;
  backgroundColor: string;
  borderWidth: number;
  borderColor: string;
  showGrid: boolean;
  legendPosition: 'top' | 'bottom' | 'left' | 'right' | 'none';
  showDataLabels: boolean;
  tooltipMode: 'axis' | 'item' | 'none';
  lineThickness: number;
  barWidth: number;
  barGap: number;
  useGradient: boolean;
  paletteId: string;
  customColors: string[];
  animate: boolean;
  orientation: 'vertical' | 'horizontal';
  numberFormat: 'decimal' | 'currency' | 'percent' | 'compact';
  decimalPrecision: number;
  enableZoom: boolean;
  enableMultiYAxis: boolean;
  referenceLines: ReferenceLineConfig[];
  annotations: AnnotationConfig[];
  highContrastAccessibility?: boolean;
  engineOverride?: ChartEngine;
}

export interface DatasetColumn {
  key: string;
  label: string;
  type: 'category' | 'number' | 'date';
}

export type DatasetRow = Record<string, string | number | null>;

export interface DatasetModel {
  id: string;
  userId?: string;
  name: string;
  sourceType: 'manual' | 'csv' | 'excel' | 'json' | 'sample';
  columns: DatasetColumn[];
  rows: DatasetRow[];
  createdAt: string;
  updatedAt: string;
}

export interface HistoryEntry {
  timestamp: string;
  note: string;
}

export interface ChartModel {
  id: string;
  userId?: string;
  projectId: string | null;
  datasetId: string | null;
  title: string;
  subtitle: string;
  category: ChartCategory;
  chartType: ChartTypeId;
  config: ChartCustomizationConfig;
  history: HistoryEntry[];
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectModel {
  id: string;
  userId?: string;
  name: string;
  description: string;
  folder: string;
  isFavorite: boolean;
  isDeleted: boolean;
  deletedAt?: string | null;
  history: HistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface DashboardWidget {
  id: string;
  type: 'chart' | 'kpi' | 'text' | 'table';
  chartId?: string;
  datasetId?: string;
  title?: string;
  value?: string;
  delta?: string;
  content?: string;
  colSpan: number; // 1..12
  height: number; // px
}

export interface DashboardPage {
  id: string;
  name: string;
  widgets: DashboardWidget[];
}

export interface DashboardModel {
  id: string;
  userId?: string;
  name: string;
  description: string;
  pages: DashboardPage[];
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ColorPalette {
  id: string;
  name: string;
  colors: string[];
}

export interface UserSettings {
  theme: 'light' | 'dark';
  language: 'en' | 'es' | 'fr' | 'hi';
  autoSave: boolean;
  notifications: {
    chartUpdates: boolean;
    exportComplete: boolean;
    aiInsights: boolean;
  };
  defaultChartSettings: {
    fontFamily: ChartCustomizationConfig['fontFamily'];
    fontSize: number;
    showGrid: boolean;
    animate: boolean;
    legendPosition: ChartCustomizationConfig['legendPosition'];
    decimalPrecision: number;
  };
  dataPreferences: {
    missingValueStrategy: 'mean' | 'median' | 'zero' | 'drop';
    autoDetectTypes: boolean;
  };
  customPalettes: ColorPalette[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarColor: string;
  createdAt: string;
}

export interface ActivityLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  createdAt: string;
}

export type TemplateCategory =
  | 'Business'
  | 'Education'
  | 'Finance'
  | 'Marketing'
  | 'Sales'
  | 'Healthcare'
  | 'Statistics'
  | 'Research'
  | 'Project Management'
  | 'Personal Finance';

export interface ChartTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  chartCategory: ChartCategory;
  chartType: ChartTypeId;
  description: string;
  columns: DatasetColumn[];
  rows: DatasetRow[];
  config: Partial<ChartCustomizationConfig>;
}

export type NavSection =
  | 'home'
  | 'projects'
  | 'create'
  | 'data'
  | 'analytics'
  | 'ai'
  | 'templates'
  | 'dashboard_builder'
  | 'favorites'
  | 'recent'
  | 'settings'
  | 'help';

export interface AiRecommendationResult {
  provider: 'gemini' | 'openai' | 'local-nlp';
  chartType: ChartTypeId;
  category: ChartCategory;
  title: string;
  subtitle: string;
  xField: string;
  yFields: string[];
  explanation: string;
  recommendations: string[];
  anomalies: string[];
  summaryStats: {
    rowCount: number;
    growthPercent?: number;
    min?: number;
    max?: number;
    average?: number;
  };
}
