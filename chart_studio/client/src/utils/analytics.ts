import type { DatasetColumn, DatasetRow } from '../types';

export interface ColumnAnalytics {
  key: string;
  label: string;
  count: number;
  missingCount: number;
  total: number;
  average: number;
  min: number;
  max: number;
  median: number;
  stdDev: number;
  variance: number;
  growthRatePercent: number;
  movingAverage: number[];
  regression: {
    slope: number;
    intercept: number;
    rSquared: number;
    predicted: number[];
  };
  percentages: number[];
  trendDirection: 'up' | 'down' | 'flat';
}

export interface CorrelationPair {
  colA: string;
  colB: string;
  r: number;
}

export function extractNumericSeries(
  rows: DatasetRow[],
  key: string,
): number[] {
  return rows
    .map((r) => {
      const val = r[key];
      if (val === null || val === undefined || val === '') return NaN;
      return Number(val);
    })
    .filter((n) => Number.isFinite(n));
}

export function calculateMedian(sorted: number[]): number {
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export function calculateMovingAverage(values: number[], window = 3): number[] {
  return values.map((_, idx) => {
    const start = Math.max(0, idx - window + 1);
    const slice = values.slice(start, idx + 1);
    const sum = slice.reduce((a, b) => a + b, 0);
    return Number((sum / slice.length).toFixed(2));
  });
}

export function calculateLinearRegression(values: number[]): {
  slope: number;
  intercept: number;
  rSquared: number;
  predicted: number[];
} {
  const n = values.length;
  if (n < 2) {
    return { slope: 0, intercept: values[0] ?? 0, rSquared: 0, predicted: values };
  }

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }

  const denom = n * sumXX - sumX * sumX;
  const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const intercept = (sumY - slope * sumX) / n;
  const predicted = values.map((_, i) => Number((slope * i + intercept).toFixed(2)));

  const meanY = sumY / n;
  const ssTot = values.reduce((acc, y) => acc + (y - meanY) ** 2, 0);
  const ssRes = values.reduce((acc, y, i) => acc + (y - (slope * i + intercept)) ** 2, 0);
  const rSquared = ssTot !== 0 ? Math.max(0, 1 - ssRes / ssTot) : 1;

  return {
    slope: Number(slope.toFixed(4)),
    intercept: Number(intercept.toFixed(4)),
    rSquared: Number(rSquared.toFixed(4)),
    predicted,
  };
}

export function pearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n < 2) return 0;

  const meanX = x.slice(0, n).reduce((a, b) => a + b, 0) / n;
  const meanY = y.slice(0, n).reduce((a, b) => a + b, 0) / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  return denom === 0 ? 0 : Number((num / denom).toFixed(3));
}

export function analyzeColumn(
  rows: DatasetRow[],
  column: DatasetColumn,
): ColumnAnalytics {
  const values = extractNumericSeries(rows, column.key);
  const missingCount = rows.length - values.length;
  const count = values.length;

  if (count === 0) {
    return {
      key: column.key,
      label: column.label,
      count: 0,
      missingCount,
      total: 0,
      average: 0,
      min: 0,
      max: 0,
      median: 0,
      stdDev: 0,
      variance: 0,
      growthRatePercent: 0,
      movingAverage: [],
      regression: { slope: 0, intercept: 0, rSquared: 0, predicted: [] },
      percentages: [],
      trendDirection: 'flat',
    };
  }

  const total = values.reduce((a, b) => a + b, 0);
  const average = total / count;
  const sorted = [...values].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const median = calculateMedian(sorted);
  const variance = values.reduce((acc, v) => acc + (v - average) ** 2, 0) / count;
  const stdDev = Math.sqrt(variance);
  const growthRatePercent =
    count >= 2 && values[0] !== 0
      ? ((values[count - 1] - values[0]) / Math.abs(values[0])) * 100
      : 0;

  const movingAverage = calculateMovingAverage(values, 3);
  const regression = calculateLinearRegression(values);
  const percentages = values.map((v) =>
    total !== 0 ? Number(((v / Math.abs(total)) * 100).toFixed(1)) : 0,
  );

  const trendDirection: 'up' | 'down' | 'flat' =
    regression.slope > 0.01 ? 'up' : regression.slope < -0.01 ? 'down' : 'flat';

  return {
    key: column.key,
    label: column.label,
    count,
    missingCount,
    total,
    average,
    min,
    max,
    median,
    stdDev,
    variance,
    growthRatePercent,
    movingAverage,
    regression,
    percentages,
    trendDirection,
  };
}

export function computeCorrelationMatrix(
  rows: DatasetRow[],
  numericCols: DatasetColumn[],
): { labels: string[]; matrix: Array<[number, number, number]>; pairs: CorrelationPair[] } {
  const labels = numericCols.map((c) => c.label);
  const series = numericCols.map((c) =>
    rows.map((r) => {
      const n = Number(r[c.key]);
      return Number.isFinite(n) ? n : 0;
    }),
  );

  const matrix: Array<[number, number, number]> = [];
  const pairs: CorrelationPair[] = [];

  for (let i = 0; i < numericCols.length; i++) {
    for (let j = 0; j < numericCols.length; j++) {
      const r = pearsonCorrelation(series[i], series[j]);
      matrix.push([i, j, r]);
      if (i < j) {
        pairs.push({
          colA: numericCols[i].label,
          colB: numericCols[j].label,
          r,
        });
      }
    }
  }

  return { labels, matrix, pairs };
}

export function formatChartNumber(
  value: number,
  format: 'decimal' | 'currency' | 'percent' | 'compact',
  precision: number,
): string {
  if (!Number.isFinite(value)) return '0';
  if (format === 'currency') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    }).format(value);
  }
  if (format === 'percent') {
    return `${value.toFixed(precision)}%`;
  }
  if (format === 'compact') {
    return new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: Math.max(1, precision),
    }).format(value);
  }
  return value.toLocaleString('en-US', {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });
}
