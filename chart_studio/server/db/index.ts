import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID, scryptSync, randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { Pool } from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaCandidates = [
  path.join(__dirname, 'schema.sql'),
  path.resolve(__dirname, '../../db/schema.sql'),
];
const schemaPath = schemaCandidates.find((p) => fs.existsSync(p))!;
const schemaSql = fs.readFileSync(schemaPath, 'utf-8');

export type DbParam = string | number | boolean | null;

export interface DbRow {
  [key: string]: unknown;
}

class DbClient {
  private pgPool: Pool | null = null;
  private sqliteDb: DatabaseSync | null = null;
  public readonly dialect: 'postgres' | 'sqlite';

  constructor() {
    const dbUrl = process.env.DATABASE_URL?.trim();
    if (dbUrl) {
      this.dialect = 'postgres';
      this.pgPool = new Pool({ connectionString: dbUrl });
    } else {
      this.dialect = 'sqlite';
      const serverRoot = fs.existsSync(path.resolve(__dirname, '../package.json'))
        ? path.resolve(__dirname, '..')
        : path.resolve(__dirname, '../..');
      const dataDir = path.join(serverRoot, 'data');
      fs.mkdirSync(dataDir, { recursive: true });
      const dbPath =
        process.env.SQLITE_PATH || path.join(dataDir, 'prismchart.sqlite');
      this.sqliteDb = new DatabaseSync(dbPath);
    }
  }

  async init(): Promise<void> {
    if (this.pgPool) {
      await this.pgPool.query(schemaSql);
    } else if (this.sqliteDb) {
      this.sqliteDb.exec(schemaSql);
    }
    await seedDemoWorkspace(this);
  }

  async queryAll<T = DbRow>(sql: string, params: DbParam[] = []): Promise<T[]> {
    if (this.pgPool) {
      const res = await this.pgPool.query(sql, params);
      return res.rows as T[];
    }
    const { convertedSql, boundParams } = toSqliteParams(sql, params);
    const stmt = this.sqliteDb!.prepare(convertedSql);
    return stmt.all(...boundParams) as T[];
  }

  async queryOne<T = DbRow>(
    sql: string,
    params: DbParam[] = [],
  ): Promise<T | null> {
    const rows = await this.queryAll<T>(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  async execute(sql: string, params: DbParam[] = []): Promise<void> {
    if (this.pgPool) {
      await this.pgPool.query(sql, params);
      return;
    }
    const { convertedSql, boundParams } = toSqliteParams(sql, params);
    const stmt = this.sqliteDb!.prepare(convertedSql);
    stmt.run(...boundParams);
  }

  async close(): Promise<void> {
    if (this.pgPool) {
      await this.pgPool.end();
    }
    if (this.sqliteDb) {
      this.sqliteDb.close();
    }
  }
}

function toSqliteParams(
  sql: string,
  params: DbParam[],
): { convertedSql: string; boundParams: Array<string | number | null> } {
  const boundParams: Array<string | number | null> = [];
  const convertedSql = sql.replace(/\$(\d+)/g, (_, numStr: string) => {
    const idx = Number(numStr) - 1;
    const val = params[idx];
    if (typeof val === 'boolean') {
      boundParams.push(val ? 1 : 0);
    } else {
      boundParams.push(val ?? null);
    }
    return '?';
  });
  return { convertedSql, boundParams };
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export const db = new DbClient();

export async function logActivity(
  userId: string,
  action: string,
  entityType: string,
  entityId: string | null,
  summary: string,
): Promise<void> {
  await db.execute(
    `INSERT INTO activity_logs (id, user_id, action, entity_type, entity_id, summary, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [randomUUID(), userId, action, entityType, entityId, summary, new Date().toISOString()],
  );
}

export async function seedUserStarterWorkspace(userId: string): Promise<void> {
  const now = new Date().toISOString();

  const salesDatasetId = `ds-sales-${userId.slice(0, 8)}`;
  const expenseDatasetId = `ds-exp-${userId.slice(0, 8)}`;
  const stockDatasetId = `ds-stock-${userId.slice(0, 8)}`;

  const salesColumns = [
    { key: 'month', label: 'Month', type: 'category' },
    { key: 'revenue', label: 'Revenue ($)', type: 'number' },
    { key: 'profit', label: 'Profit ($)', type: 'number' },
    { key: 'customers', label: 'New Customers', type: 'number' },
    { key: 'target', label: 'Target ($)', type: 'number' },
  ];

  const salesRows = [
    { month: 'Jan', revenue: 42000, profit: 11800, customers: 145, target: 40000 },
    { month: 'Feb', revenue: 46500, profit: 13200, customers: 162, target: 43000 },
    { month: 'Mar', revenue: 51200, profit: 15400, customers: 188, target: 48000 },
    { month: 'Apr', revenue: 49800, profit: 14100, customers: 175, target: 50000 },
    { month: 'May', revenue: 58400, profit: 18900, customers: 214, target: 54000 },
    { month: 'Jun', revenue: 64100, profit: 21200, customers: 238, target: 58000 },
    { month: 'Jul', revenue: 67900, profit: 22900, customers: 256, target: 62000 },
    { month: 'Aug', revenue: 72300, profit: 24800, customers: 279, target: 66000 },
    { month: 'Sep', revenue: 69500, profit: 23100, customers: 264, target: 68000 },
    { month: 'Oct', revenue: 78200, profit: 27400, customers: 305, target: 72000 },
    { month: 'Nov', revenue: 85600, profit: 31200, customers: 342, target: 78000 },
    { month: 'Dec', revenue: 94800, profit: 35600, customers: 389, target: 85000 },
  ];

  const expenseColumns = [
    { key: 'department', label: 'Department', type: 'category' },
    { key: 'spend', label: 'Actual Spend ($)', type: 'number' },
    { key: 'budget', label: 'Allocated Budget ($)', type: 'number' },
    { key: 'headcount', label: 'Headcount', type: 'number' },
  ];

  const expenseRows = [
    { department: 'Engineering', spend: 148000, budget: 155000, headcount: 24 },
    { department: 'Marketing', spend: 82000, budget: 78000, headcount: 11 },
    { department: 'Sales', spend: 96000, budget: 95000, headcount: 15 },
    { department: 'Operations', spend: 54000, budget: 60000, headcount: 8 },
    { department: 'Design & UX', spend: 47000, budget: 50000, headcount: 7 },
    { department: 'Customer Success', spend: 39000, budget: 42000, headcount: 9 },
  ];

  const stockColumns = [
    { key: 'date', label: 'Session', type: 'category' },
    { key: 'open', label: 'Open', type: 'number' },
    { key: 'close', label: 'Close', type: 'number' },
    { key: 'low', label: 'Low', type: 'number' },
    { key: 'high', label: 'High', type: 'number' },
    { key: 'volume', label: 'Volume', type: 'number' },
  ];

  const stockRows = [
    { date: 'D1', open: 182.4, close: 185.2, low: 180.9, high: 186.1, volume: 42100 },
    { date: 'D2', open: 185.2, close: 183.7, low: 182.5, high: 187.4, volume: 38900 },
    { date: 'D3', open: 183.7, close: 188.6, low: 183.1, high: 189.8, volume: 51400 },
    { date: 'D4', open: 188.6, close: 191.2, low: 187.4, high: 192.5, volume: 47800 },
    { date: 'D5', open: 191.2, close: 189.5, low: 188.0, high: 193.0, volume: 44300 },
    { date: 'D6', open: 189.5, close: 194.8, low: 189.1, high: 195.6, volume: 58900 },
    { date: 'D7', open: 194.8, close: 197.1, low: 193.6, high: 198.9, volume: 61200 },
    { date: 'D8', open: 197.1, close: 195.4, low: 194.2, high: 199.1, volume: 49500 },
    { date: 'D9', open: 195.4, close: 201.3, low: 195.0, high: 202.4, volume: 67300 },
    { date: 'D10', open: 201.3, close: 204.7, low: 200.2, high: 206.0, volume: 71800 },
  ];

  await db.execute(
    `INSERT INTO datasets (id, user_id, name, source_type, columns_json, rows_json, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [salesDatasetId, userId, 'FY2026 Monthly Revenue & Growth', 'sample', JSON.stringify(salesColumns), JSON.stringify(salesRows), now, now],
  );
  await db.execute(
    `INSERT INTO datasets (id, user_id, name, source_type, columns_json, rows_json, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [expenseDatasetId, userId, 'Department Operating Budget', 'sample', JSON.stringify(expenseColumns), JSON.stringify(expenseRows), now, now],
  );
  await db.execute(
    `INSERT INTO datasets (id, user_id, name, source_type, columns_json, rows_json, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [stockDatasetId, userId, 'PRISM Equity OHLCV', 'sample', JSON.stringify(stockColumns), JSON.stringify(stockRows), now, now],
  );

  const proj1Id = `proj-exec-${userId.slice(0, 8)}`;
  const proj2Id = `proj-fin-${userId.slice(0, 8)}`;

  await db.execute(
    `INSERT INTO projects (id, user_id, name, description, folder, is_favorite, is_deleted, history_json, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, $9)`,
    [
      proj1Id,
      userId,
      'Executive Revenue & Growth Suite',
      'Core KPI tracking across monthly revenue, profit margin, and customer acquisition.',
      'Executive',
      1,
      JSON.stringify([{ timestamp: now, note: 'Project initialized with starter KPIs' }]),
      now,
      now,
    ],
  );

  await db.execute(
    `INSERT INTO projects (id, user_id, name, description, folder, is_favorite, is_deleted, history_json, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, $9)`,
    [
      proj2Id,
      userId,
      'Market & Department Finance',
      'Equity candlestick monitoring and departmental budget allocation analysis.',
      'Finance',
      0,
      JSON.stringify([{ timestamp: now, note: 'Financial charts attached' }]),
      now,
      now,
    ],
  );

  const chart1Id = `ch-rev-${userId.slice(0, 8)}`;
  const chart2Id = `ch-exp-${userId.slice(0, 8)}`;
  const chart3Id = `ch-stk-${userId.slice(0, 8)}`;

  const baseConfig = {
    xField: 'month',
    yFields: ['revenue', 'target'],
    secondaryYField: 'customers',
    xAxisLabel: 'Month',
    yAxisLabel: 'USD ($)',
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
    barWidth: 24,
    barGap: 20,
    useGradient: true,
    paletteId: 'prism-indigo',
    customColors: ['#6366f1', '#ec4899', '#06b6d4', '#f59e0b', '#8b5cf6', '#10b981'],
    animate: true,
    orientation: 'vertical',
    numberFormat: 'currency',
    decimalPrecision: 0,
    enableZoom: true,
    enableMultiYAxis: false,
    referenceLines: [{ label: 'Target Floor', value: 55000, color: '#f59e0b' }],
    annotations: [{ label: 'Q4 Surge', xValue: 'Nov', yValue: 85600 }],
  };

  await db.execute(
    `INSERT INTO charts (id, user_id, project_id, dataset_id, title, subtitle, category, chart_type, config_json, history_json, is_favorite, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 1, $11, $12)`,
    [
      chart1Id,
      userId,
      proj1Id,
      salesDatasetId,
      'Monthly Revenue vs Target',
      'FY2026 Performance Trajectory',
      'Comparison Charts',
      'grouped_bar',
      JSON.stringify(baseConfig),
      JSON.stringify([{ timestamp: now, note: 'Created initial grouped bar chart' }]),
      now,
      now,
    ],
  );

  await db.execute(
    `INSERT INTO charts (id, user_id, project_id, dataset_id, title, subtitle, category, chart_type, config_json, history_json, is_favorite, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 1, $11, $12)`,
    [
      chart2Id,
      userId,
      proj2Id,
      expenseDatasetId,
      'Department Spend Breakdown',
      'Allocated operating expenditure share',
      'Basic Charts',
      'donut',
      JSON.stringify({
        ...baseConfig,
        xField: 'department',
        yFields: ['spend'],
        xAxisLabel: 'Department',
        yAxisLabel: 'Spend ($)',
        showDataLabels: true,
        referenceLines: [],
        annotations: [],
      }),
      JSON.stringify([{ timestamp: now, note: 'Created department donut breakdown' }]),
      now,
      now,
    ],
  );

  await db.execute(
    `INSERT INTO charts (id, user_id, project_id, dataset_id, title, subtitle, category, chart_type, config_json, history_json, is_favorite, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, $11, $12)`,
    [
      chart3Id,
      userId,
      proj2Id,
      stockDatasetId,
      'PRISM Equity Candlestick',
      '10-session OHLC trading movement',
      'Financial Charts',
      'candlestick',
      JSON.stringify({
        ...baseConfig,
        xField: 'date',
        yFields: ['open', 'close', 'low', 'high'],
        xAxisLabel: 'Session',
        yAxisLabel: 'Price ($)',
        numberFormat: 'decimal',
        decimalPrecision: 2,
        referenceLines: [],
        annotations: [],
      }),
      JSON.stringify([{ timestamp: now, note: 'Created OHLC candlestick chart' }]),
      now,
      now,
    ],
  );

  const dashboardId = `dash-main-${userId.slice(0, 8)}`;
  const pages = [
    {
      id: 'page-overview',
      name: 'Executive Overview',
      widgets: [
        {
          id: 'w-kpi-1',
          type: 'kpi',
          title: 'Annual Revenue',
          value: '$780,400',
          delta: '+24.6% YoY',
          colSpan: 4,
          height: 140,
        },
        {
          id: 'w-kpi-2',
          type: 'kpi',
          title: 'Net Profit',
          value: '$259,600',
          delta: '33.3% Margin',
          colSpan: 4,
          height: 140,
        },
        {
          id: 'w-text-1',
          type: 'text',
          title: 'Analyst Summary',
          content: 'Revenue accelerated strongly in Q4 (+21.3% Nov-Dec), outperforming forecast targets across all core segments.',
          colSpan: 4,
          height: 140,
        },
        {
          id: 'w-chart-1',
          type: 'chart',
          chartId: chart1Id,
          colSpan: 7,
          height: 360,
        },
        {
          id: 'w-chart-2',
          type: 'chart',
          chartId: chart2Id,
          colSpan: 5,
          height: 360,
        },
        {
          id: 'w-table-1',
          type: 'table',
          datasetId: salesDatasetId,
          title: 'Monthly Revenue Ledger',
          colSpan: 12,
          height: 300,
        },
      ],
    },
    {
      id: 'page-markets',
      name: 'Market Desk',
      widgets: [
        {
          id: 'w-chart-3',
          type: 'chart',
          chartId: chart3Id,
          colSpan: 12,
          height: 400,
        },
      ],
    },
  ];

  await db.execute(
    `INSERT INTO dashboards (id, user_id, name, description, pages_json, is_favorite, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, 1, $6, $7)`,
    [
      dashboardId,
      userId,
      'Company Command Center',
      'Multi-page executive dashboard combining revenue, spend, and market trends.',
      JSON.stringify(pages),
      now,
      now,
    ],
  );

  const defaultSettings = {
    theme: 'dark',
    language: 'en',
    autoSave: true,
    notifications: {
      chartUpdates: true,
      exportComplete: true,
      aiInsights: true,
    },
    defaultChartSettings: {
      fontFamily: 'Inter',
      fontSize: 13,
      showGrid: true,
      animate: true,
      legendPosition: 'top',
      decimalPrecision: 2,
    },
    dataPreferences: {
      missingValueStrategy: 'mean',
      autoDetectTypes: true,
    },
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

  await db.execute(
    `INSERT INTO user_settings (user_id, settings_json, updated_at)
     VALUES ($1, $2, $3)`,
    [userId, JSON.stringify(defaultSettings), now],
  );

  await logActivity(
    userId,
    'workspace_initialized',
    'project',
    proj1Id,
    'Initialized workspace with sample datasets, charts, and Company Command Center dashboard',
  );
}

async function seedDemoWorkspace(client: DbClient): Promise<void> {
  const existing = await client.queryOne<{ id: string }>(
    `SELECT id FROM users WHERE email = $1`,
    ['demo@prismchart.io'],
  );
  if (existing) return;

  const demoUserId = 'user-demo-prismchart';
  await client.execute(
    `INSERT INTO users (id, name, email, password_hash, role, avatar_color, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      demoUserId,
      'Alex Rivera',
      'demo@prismchart.io',
      hashPassword('Demo1234!'),
      'Principal Analyst',
      '#6366f1',
      new Date().toISOString(),
    ],
  );

  await seedUserStarterWorkspace(demoUserId);
}
