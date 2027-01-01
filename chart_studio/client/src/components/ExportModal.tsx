import React, { useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Printer,
  X,
} from 'lucide-react';
import type { ChartExportHandle } from '../charts/ChartRenderer';
import type { DatasetColumn, DatasetRow } from '../types';
import {
  exportDatasetCsv,
  exportDatasetExcel,
  exportDatasetJson,
  exportImageAsPdf,
  slugify,
  triggerDownload,
} from '../utils/exporter';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  chartRef: React.RefObject<ChartExportHandle | null>;
  title: string;
  subtitle: string;
  datasetName: string;
  columns: DatasetColumn[];
  rows: DatasetRow[];
  onExportDone?: (message: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  chartRef,
  title,
  subtitle,
  datasetName,
  columns,
  rows,
  onExportDone,
}) => {
  const [width, setWidth] = useState(1400);
  const [height, setHeight] = useState(820);
  const [scale, setScale] = useState<1 | 2 | 3>(2);
  const [transparent, setTransparent] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  async function handleChartExport(format: 'png' | 'jpg' | 'svg' | 'pdf') {
    if (!chartRef.current) {
      setError('Chart canvas is not ready yet.');
      return;
    }
    setError('');
    setExporting(true);
    try {
      const targetW = width * scale;
      const targetH = height * scale;

      if (format === 'pdf') {
        const pngUrl = await chartRef.current.exportAsDataUrl({
          format: 'png',
          width: targetW,
          height: targetH,
          transparent: false,
        });
        exportImageAsPdf(title, subtitle, pngUrl, targetW, targetH);
      } else {
        const dataUrl = await chartRef.current.exportAsDataUrl({
          format,
          width: targetW,
          height: targetH,
          transparent: format === 'jpg' ? false : transparent,
        });
        const resp = await fetch(dataUrl);
        const blob = await resp.blob();
        triggerDownload(blob, `${slugify(title)}.${format}`);
      }
      onExportDone?.(`Exported ${title} as ${format.toUpperCase()}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-bold">Export Chart &amp; Data</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              High-resolution raster, vector, PDF, and raw dataset exports
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <label className="block text-xs font-medium">
              <span className="mb-1 block text-slate-500">Width (px)</span>
              <input
                type="number"
                value={width}
                min={400}
                max={4000}
                onChange={(e) => setWidth(Number(e.target.value) || 1200)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label className="block text-xs font-medium">
              <span className="mb-1 block text-slate-500">Height (px)</span>
              <input
                type="number"
                value={height}
                min={300}
                max={3000}
                onChange={(e) => setHeight(Number(e.target.value) || 760)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label className="block text-xs font-medium">
              <span className="mb-1 block text-slate-500">Resolution Scale</span>
              <select
                value={scale}
                onChange={(e) => setScale(Number(e.target.value) as 1 | 2 | 3)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value={1}>1x Standard</option>
                <option value={2}>2x Retina HD</option>
                <option value={3}>3x Print Ultra</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={transparent}
                onChange={(e) => setTransparent(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Transparent Background (PNG / SVG)
            </label>

            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Print-Ready View
            </button>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Chart Image &amp; Document
            </p>
            <div className="grid grid-cols-4 gap-2.5">
              {(['png', 'jpg', 'svg', 'pdf'] as const).map((fmt) => (
                <button
                  key={fmt}
                  disabled={exporting}
                  onClick={() => void handleChartExport(fmt)}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-xs font-bold uppercase transition hover:border-indigo-500 hover:bg-indigo-500/10 hover:text-indigo-500 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/70"
                >
                  {fmt === 'pdf' ? (
                    <FileText className="h-5 w-5 text-rose-500" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-indigo-500" />
                  )}
                  <span>{fmt}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Underlying Dataset ({rows.length} rows)
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                onClick={() => {
                  exportDatasetCsv(datasetName, columns, rows);
                  onExportDone?.('Exported dataset as CSV');
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold hover:border-emerald-500 hover:bg-emerald-500/10 dark:border-slate-700"
              >
                <Download className="h-4 w-4 text-emerald-500" />
                CSV
              </button>
              <button
                onClick={() => {
                  exportDatasetExcel(datasetName, columns, rows);
                  onExportDone?.('Exported dataset as Excel (.xlsx)');
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold hover:border-emerald-500 hover:bg-emerald-500/10 dark:border-slate-700"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
                Excel (.xlsx)
              </button>
              <button
                onClick={() => {
                  exportDatasetJson(datasetName, columns, rows);
                  onExportDone?.('Exported dataset as JSON');
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold hover:border-amber-500 hover:bg-amber-500/10 dark:border-slate-700"
              >
                <Download className="h-4 w-4 text-amber-500" />
                JSON
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
