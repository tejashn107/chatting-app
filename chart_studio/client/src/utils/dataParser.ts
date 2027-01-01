import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { DatasetColumn, DatasetRow } from '../types';

export function inferColumnsFromRows(rows: Array<Record<string, unknown>>): {
  columns: DatasetColumn[];
  normalizedRows: DatasetRow[];
} {
  if (rows.length === 0) {
    return {
      columns: [
        { key: 'category', label: 'Category', type: 'category' },
        { key: 'value', label: 'Value', type: 'number' },
      ],
      normalizedRows: [],
    };
  }

  const keySet = new Set<string>();
  rows.forEach((row) => {
    Object.keys(row).forEach((k) => {
      if (k.trim()) keySet.add(k);
    });
  });

  const keys = Array.from(keySet);
  const columns: DatasetColumn[] = keys.map((rawKey) => {
    const sampleValues = rows
      .map((r) => r[rawKey])
      .filter((v) => v !== null && v !== undefined && String(v).trim() !== '');

    const numericHits = sampleValues.filter((v) =>
      Number.isFinite(Number(String(v).replace(/[$,%]/g, ''))),
    ).length;

    const isNumeric =
      sampleValues.length > 0 && numericHits / sampleValues.length >= 0.75;

    const safeKey = rawKey
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || rawKey;

    return {
      key: safeKey,
      label: rawKey.trim(),
      type: isNumeric ? 'number' : 'category',
    };
  });

  const normalizedRows: DatasetRow[] = rows.map((row) => {
    const out: DatasetRow = {};
    keys.forEach((rawKey, idx) => {
      const col = columns[idx];
      const val = row[rawKey];
      if (val === null || val === undefined || String(val).trim() === '') {
        out[col.key] = null;
      } else if (col.type === 'number') {
        const cleaned = Number(String(val).replace(/[$,%]/g, ''));
        out[col.key] = Number.isFinite(cleaned) ? cleaned : null;
      } else {
        out[col.key] = String(val).trim();
      }
    });
    return out;
  });

  return { columns, normalizedRows };
}

export function parseCsvFile(
  file: File,
): Promise<{ columns: DatasetColumn[]; rows: DatasetRow[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const { columns, normalizedRows } = inferColumnsFromRows(results.data);
        resolve({ columns, rows: normalizedRows });
      },
      error: (err) => reject(err),
    });
  });
}

export function parseCsvText(text: string): {
  columns: DatasetColumn[];
  rows: DatasetRow[];
} {
  const results = Papa.parse<Record<string, unknown>>(text.trim(), {
    header: true,
    skipEmptyLines: true,
  });
  if (results.data.length > 0) {
    const { columns, normalizedRows } = inferColumnsFromRows(results.data);
    return { columns, rows: normalizedRows };
  }
  // Tab-separated fallback (e.g., pasted from Excel/Sheets)
  const tsv = Papa.parse<Record<string, unknown>>(text.trim(), {
    header: true,
    delimiter: '\t',
    skipEmptyLines: true,
  });
  const { columns, normalizedRows } = inferColumnsFromRows(tsv.data);
  return { columns, rows: normalizedRows };
}

export async function parseExcelFile(
  file: File,
): Promise<{ columns: DatasetColumn[]; rows: DatasetRow[] }> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheet];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
  const { columns, normalizedRows } = inferColumnsFromRows(json);
  return { columns, rows: normalizedRows };
}

export async function parseJsonFile(
  file: File,
): Promise<{ columns: DatasetColumn[]; rows: DatasetRow[] }> {
  const text = await file.text();
  const parsed = JSON.parse(text) as unknown;
  const arr = Array.isArray(parsed)
    ? parsed
    : Array.isArray((parsed as { rows?: unknown[] })?.rows)
      ? (parsed as { rows: unknown[] }).rows
      : [];
  const { columns, normalizedRows } = inferColumnsFromRows(
    arr as Array<Record<string, unknown>>,
  );
  return { columns, rows: normalizedRows };
}

export function removeDuplicateRows(rows: DatasetRow[]): {
  cleaned: DatasetRow[];
  removedCount: number;
} {
  const seen = new Set<string>();
  const cleaned: DatasetRow[] = [];
  for (const row of rows) {
    const signature = JSON.stringify(row);
    if (!seen.has(signature)) {
      seen.add(signature);
      cleaned.push(row);
    }
  }
  return { cleaned, removedCount: rows.length - cleaned.length };
}

export function fillMissingNumericValues(
  rows: DatasetRow[],
  columns: DatasetColumn[],
  strategy: 'mean' | 'median' | 'zero' | 'drop',
): DatasetRow[] {
  if (strategy === 'drop') {
    return rows.filter((r) =>
      columns.every((c) => r[c.key] !== null && r[c.key] !== undefined && r[c.key] !== ''),
    );
  }

  const replacements: Record<string, number> = {};
  for (const col of columns.filter((c) => c.type === 'number')) {
    const nums = rows
      .map((r) => Number(r[col.key]))
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b);

    if (nums.length === 0 || strategy === 'zero') {
      replacements[col.key] = 0;
    } else if (strategy === 'mean') {
      replacements[col.key] = Number(
        (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2),
      );
    } else {
      const mid = Math.floor(nums.length / 2);
      replacements[col.key] =
        nums.length % 2 === 0 ? (nums[mid - 1] + nums[mid]) / 2 : nums[mid];
    }
  }

  return rows.map((row) => {
    const next: DatasetRow = { ...row };
    for (const col of columns) {
      const val = next[col.key];
      if (val === null || val === undefined || val === '') {
        next[col.key] =
          col.type === 'number' ? replacements[col.key] : 'N/A';
      }
    }
    return next;
  });
}
