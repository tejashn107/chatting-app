import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ClipboardPaste,
  Database,
  Download,
  Eraser,
  FileSpreadsheet,
  Filter,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { SAMPLE_DATASETS } from '../data/sampleDatasets';
import type { DatasetColumn, DatasetModel, DatasetRow } from '../types';
import {
  fillMissingNumericValues,
  parseCsvFile,
  parseCsvText,
  parseExcelFile,
  parseJsonFile,
  removeDuplicateRows,
} from '../utils/dataParser';
import {
  exportDatasetCsv,
  exportDatasetExcel,
  exportDatasetJson,
} from '../utils/exporter';

interface DataManagerPageProps {
  datasets: DatasetModel[];
  onSaveDataset: (dataset: DatasetModel) => Promise<DatasetModel>;
  onDeleteDataset: (id: string) => Promise<void>;
  onVisualizeDataset: (datasetId: string) => void;
  onNotify: (msg: string) => void;
}

export const DataManagerPage: React.FC<DataManagerPageProps> = ({
  datasets,
  onSaveDataset,
  onDeleteDataset,
  onVisualizeDataset,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>(datasets[0]?.id ?? '');
  const activeDs =
    datasets.find((d) => d.id === selectedId) ?? datasets[0] ?? null;

  const [draftName, setDraftName] = useState<string>(activeDs?.name ?? 'Untitled Table');
  const [columns, setColumns] = useState<DatasetColumn[]>(activeDs?.columns ?? []);
  const [rows, setRows] = useState<DatasetRow[]>(activeDs?.rows ?? []);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCol, setFilterCol] = useState('');
  const [filterVal, setFilterVal] = useState('');
  const [sortCol, setSortCol] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [newColName, setNewColName] = useState('');
  const [newColType, setNewColType] = useState<'category' | 'number'>('number');
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);

  const loadDatasetIntoEditor = (ds: DatasetModel) => {
    setSelectedId(ds.id);
    setDraftName(ds.name);
    setColumns(ds.columns.map((c) => ({ ...c })));
    setRows(ds.rows.map((r) => ({ ...r })));
    setValidationWarnings([]);
  };

  React.useEffect(() => {
    if (activeDs && activeDs.id !== selectedId) {
      loadDatasetIntoEditor(activeDs);
    } else if (activeDs && columns.length === 0) {
      loadDatasetIntoEditor(activeDs);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasets.length]);

  const displayRows = useMemo(() => {
    let list = rows.map((row, idx) => ({ row, originalIndex: idx }));
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(({ row }) =>
        columns.some((c) =>
          String(row[c.key] ?? '')
            .toLowerCase()
            .includes(q),
        ),
      );
    }
    if (filterCol && filterVal.trim()) {
      const fv = filterVal.toLowerCase();
      list = list.filter(({ row }) =>
        String(row[filterCol] ?? '')
          .toLowerCase()
          .includes(fv),
      );
    }
    if (sortCol) {
      const colMeta = columns.find((c) => c.key === sortCol);
      list.sort((a, b) => {
        const av = a.row[sortCol];
        const bv = b.row[sortCol];
        if (colMeta?.type === 'number') {
          const diff = (Number(av) || 0) - (Number(bv) || 0);
          return sortAsc ? diff : -diff;
        }
        const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
        return sortAsc ? cmp : -cmp;
      });
    }
    return list;
  }, [rows, columns, searchQuery, filterCol, filterVal, sortCol, sortAsc]);

  const handleCellEdit = (rowIndex: number, key: string, rawVal: string) => {
    const col = columns.find((c) => c.key === key);
    const nextRows = [...rows];
    if (col?.type === 'number') {
      if (rawVal.trim() === '') {
        nextRows[rowIndex] = { ...nextRows[rowIndex], [key]: null };
      } else {
        const num = Number(rawVal);
        if (!Number.isFinite(num)) {
          setValidationWarnings([
            `Row ${rowIndex + 1}, "${col.label}" expects a valid numeric value.`,
          ]);
          return;
        }
        setValidationWarnings([]);
        nextRows[rowIndex] = { ...nextRows[rowIndex], [key]: num };
      }
    } else {
      nextRows[rowIndex] = { ...nextRows[rowIndex], [key]: rawVal };
    }
    setRows(nextRows);
  };

  const handleAddRow = () => {
    const blank: DatasetRow = {};
    columns.forEach((c) => {
      blank[c.key] = c.type === 'number' ? 0 : `Item ${rows.length + 1}`;
    });
    setRows([...rows, blank]);
  };

  const handleDeleteRow = (originalIndex: number) => {
    setRows(rows.filter((_, idx) => idx !== originalIndex));
  };

  const handleAddColumn = () => {
    const label = newColName.trim();
    if (!label) return;
    const key =
      label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '') || `col_${columns.length + 1}`;
    if (columns.some((c) => c.key === key)) {
      onNotify('Column already exists');
      return;
    }
    setColumns([...columns, { key, label, type: newColType }]);
    setRows(
      rows.map((r) => ({ ...r, [key]: newColType === 'number' ? 0 : '' })),
    );
    setNewColName('');
  };

  const handleDeleteColumn = (key: string) => {
    if (columns.length <= 1) return;
    setColumns(columns.filter((c) => c.key !== key));
    setRows(
      rows.map((r) => {
        const copy = { ...r };
        delete copy[key];
        return copy;
      }),
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      let parsed: { columns: DatasetColumn[]; rows: DatasetRow[] };
      let sourceType: DatasetModel['sourceType'] = 'csv';

      if (ext === 'xlsx' || ext === 'xls') {
        parsed = await parseExcelFile(file);
        sourceType = 'excel';
      } else if (ext === 'json') {
        parsed = await parseJsonFile(file);
        sourceType = 'json';
      } else {
        parsed = await parseCsvFile(file);
        sourceType = 'csv';
      }

      const now = new Date().toISOString();
      const created = await onSaveDataset({
        id: '',
        name: file.name.replace(/\.[^.]+$/, ''),
        sourceType,
        columns: parsed.columns,
        rows: parsed.rows,
        createdAt: now,
        updatedAt: now,
      });
      loadDatasetIntoEditor(created);
      onNotify(`Imported "${created.name}" (${created.rows.length} rows)`);
    } catch (err) {
      onNotify(`Import failed: ${(err as Error).message}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleCreateBlankTable = async () => {
    const now = new Date().toISOString();
    const created = await onSaveDataset({
      id: '',
      name: `Custom Table ${datasets.length + 1}`,
      sourceType: 'manual',
      columns: [
        { key: 'category', label: 'Category', type: 'category' },
        { key: 'value', label: 'Value', type: 'number' },
      ],
      rows: [
        { category: 'Alpha', value: 120 },
        { category: 'Beta', value: 185 },
        { category: 'Gamma', value: 150 },
      ],
      createdAt: now,
      updatedAt: now,
    });
    loadDatasetIntoEditor(created);
    onNotify('Created new manual spreadsheet');
  };

  const handleConnectSample = async (sampleId: string) => {
    const sample = SAMPLE_DATASETS.find((s) => s.id === sampleId);
    if (!sample) return;
    const now = new Date().toISOString();
    const created = await onSaveDataset({
      ...sample,
      id: '',
      createdAt: now,
      updatedAt: now,
    });
    loadDatasetIntoEditor(created);
    onNotify(`Connected sample dataset "${sample.name}"`);
  };

  const handleSaveChanges = async () => {
    if (!activeDs) return;
    const saved = await onSaveDataset({
      ...activeDs,
      name: draftName.trim() || activeDs.name,
      columns,
      rows,
      updatedAt: new Date().toISOString(),
    });
    loadDatasetIntoEditor(saved);
    onNotify(`Saved dataset "${saved.name}"`);
  };

  const handleValidateNumbers = () => {
    const issues: string[] = [];
    rows.forEach((row, idx) => {
      columns
        .filter((c) => c.type === 'number')
        .forEach((c) => {
          const val = row[c.key];
          if (val === null || val === undefined || val === '' || !Number.isFinite(Number(val))) {
            issues.push(`Row ${idx + 1}: "${c.label}" has missing or non-numeric value.`);
          }
        });
    });
    setValidationWarnings(
      issues.length > 0 ? issues.slice(0, 5) : ['All numerical cells validated cleanly!'],
    );
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Left Sidebar: Data Sources & Sample Library */}
      <div className="space-y-4 xl:col-span-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <Database className="h-4 w-4 text-indigo-500" />
              Data Sources
            </h3>
            <button
              onClick={() => void handleCreateBlankTable()}
              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              + New Table
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls,.json"
            onChange={(e) => void handleFileUpload(e)}
            className="hidden"
          />

          <div className="mb-3 grid grid-cols-2 gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-500/50 bg-indigo-500/5 px-2.5 py-2 text-xs font-semibold text-indigo-500 hover:bg-indigo-500/10"
            >
              <Upload className="h-3.5 w-3.5" />
              CSV / Excel / JSON
            </button>
            <button
              onClick={() => setPasteModalOpen(true)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <ClipboardPaste className="h-3.5 w-3.5 text-cyan-500" />
              Paste Data
            </button>
          </div>

          <div className="max-h-64 space-y-1.5 overflow-y-auto">
            {datasets.map((ds) => (
              <div
                key={ds.id}
                onClick={() => loadDatasetIntoEditor(ds)}
                className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs transition ${
                  activeDs?.id === ds.id
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate font-semibold">{ds.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {ds.rows.length} rows • {ds.sourceType.toUpperCase()}
                  </p>
                </div>
                {datasets.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      void onDeleteDataset(ds.id);
                    }}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Sample Dataset Library */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            Sample Dataset Library
          </h4>
          <div className="max-h-64 space-y-1.5 overflow-y-auto">
            {SAMPLE_DATASETS.map((sample) => (
              <button
                key={sample.id}
                onClick={() => void handleConnectSample(sample.id)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2 text-left text-xs hover:border-indigo-500/40 hover:bg-indigo-500/5 dark:border-slate-800"
              >
                <span className="truncate font-medium">{sample.name}</span>
                <span className="ml-2 shrink-0 text-[10px] font-bold text-indigo-500">
                  + Connect
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Workspace: Spreadsheet Grid */}
      <div className="space-y-4 xl:col-span-9">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
            <input
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => void handleSaveChanges()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                <Save className="h-3.5 w-3.5" /> Save Table
              </button>
              {activeDs && (
                <button
                  onClick={() => onVisualizeDataset(activeDs.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Visualize
                </button>
              )}
              <button
                onClick={() => exportDatasetCsv(draftName, columns, rows)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button
                onClick={() => exportDatasetExcel(draftName, columns, rows)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
              </button>
              <button
                onClick={() => exportDatasetJson(draftName, columns, rows)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700"
              >
                <Download className="h-3.5 w-3.5" /> JSON
              </button>
            </div>
          </div>

          {/* Search, Filter, Clean, Validate Toolbar */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search records..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="flex items-center gap-1">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={filterCol}
                onChange={(e) => setFilterCol(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">Filter col...</option>
                {columns.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                value={filterVal}
                onChange={(e) => setFilterVal(e.target.value)}
                placeholder="Contains..."
                className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <button
              onClick={() => {
                const { cleaned, removedCount } = removeDuplicateRows(rows);
                setRows(cleaned);
                onNotify(`Removed ${removedCount} duplicate row(s)`);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <Eraser className="h-3.5 w-3.5 text-amber-500" />
              Deduplicate
            </button>

            <button
              onClick={() => {
                setRows(fillMissingNumericValues(rows, columns, 'mean'));
                onNotify('Filled missing values using column averages');
              }}
              className="rounded-lg border border-slate-200 px-2.5 py-2 font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Fill Missing
            </button>

            <button
              onClick={handleValidateNumbers}
              className="rounded-lg border border-slate-200 px-2.5 py-2 font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Validate Numbers
            </button>
          </div>

          {validationWarnings.length > 0 && (
            <div className="mt-2 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-400">
              {validationWarnings.map((w, i) => (
                <div key={i}>{w}</div>
              ))}
            </div>
          )}

          {/* Add Row / Add Column */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              onClick={handleAddRow}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 font-semibold hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" /> Add Row
            </button>

            <div className="flex items-center gap-1.5">
              <input
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                placeholder="New column name..."
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
              />
              <select
                value={newColType}
                onChange={(e) =>
                  setNewColType(e.target.value as 'category' | 'number')
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="number">Number</option>
                <option value="category">Text</option>
              </select>
              <button
                onClick={handleAddColumn}
                className="rounded-lg bg-slate-100 px-3 py-1.5 font-semibold hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                + Add Column
              </button>
            </div>
          </div>

          {/* Spreadsheet Table */}
          <div className="mt-3 max-h-[470px] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800">
                <tr>
                  <th className="w-10 border-b border-r border-slate-200 px-2 py-2.5 text-center text-slate-400 dark:border-slate-700">
                    #
                  </th>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className="min-w-[130px] border-b border-r border-slate-200 px-3 py-2 font-bold dark:border-slate-700"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          onClick={() => {
                            if (sortCol === col.key) setSortAsc(!sortAsc);
                            else {
                              setSortCol(col.key);
                              setSortAsc(true);
                            }
                          }}
                          className="flex items-center gap-1 hover:text-indigo-500"
                        >
                          <span>{col.label}</span>
                          <ArrowUpDown className="h-3 w-3 opacity-60" />
                        </button>
                        <button
                          onClick={() => handleDeleteColumn(col.key)}
                          title="Delete column"
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </th>
                  ))}
                  <th className="w-12 border-b border-slate-200 px-2 py-2 text-center dark:border-slate-700">
                    Del
                  </th>
                </tr>
              </thead>
              <tbody>
                {displayRows.map(({ row, originalIndex }) => (
                  <tr
                    key={originalIndex}
                    className="border-b border-slate-100 hover:bg-indigo-500/5 dark:border-slate-800/70"
                  >
                    <td className="border-r border-slate-200 px-2 py-1 text-center font-mono text-[11px] text-slate-400 dark:border-slate-800">
                      {originalIndex + 1}
                    </td>
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className="border-r border-slate-200 p-0 dark:border-slate-800"
                      >
                        <input
                          value={row[col.key] ?? ''}
                          onChange={(e) =>
                            handleCellEdit(originalIndex, col.key, e.target.value)
                          }
                          className="w-full bg-transparent px-3 py-2 font-mono text-xs outline-none focus:bg-indigo-500/10"
                        />
                      </td>
                    ))}
                    <td className="px-2 py-1 text-center">
                      <button
                        onClick={() => handleDeleteRow(originalIndex)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Paste Data Modal */}
      {pasteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold">Paste CSV or Spreadsheet Rows</h3>
            <p className="mt-1 text-xs text-slate-500">
              Paste comma-separated or tab-separated data copied from Excel or Google Sheets (first row = headers).
            </p>
            <textarea
              rows={8}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={'Month,Sales,Expenses\nJan,12000,7000\nFeb,15400,7800'}
              className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setPasteModalOpen(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const parsed = parseCsvText(pasteText);
                  if (parsed.rows.length > 0) {
                    setColumns(parsed.columns);
                    setRows(parsed.rows);
                    setPasteModalOpen(false);
                    setPasteText('');
                    onNotify(`Loaded ${parsed.rows.length} pasted rows`);
                  }
                }}
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Import Pasted Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
