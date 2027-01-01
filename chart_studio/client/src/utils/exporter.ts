import { jsPDF } from 'jspdf';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { DatasetColumn, DatasetRow } from '../types';

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportDatasetCsv(
  name: string,
  columns: DatasetColumn[],
  rows: DatasetRow[],
): void {
  const ordered = rows.map((row) => {
    const out: Record<string, unknown> = {};
    columns.forEach((c) => {
      out[c.label] = row[c.key] ?? '';
    });
    return out;
  });
  const csv = Papa.unparse(ordered);
  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `${slugify(name)}.csv`,
  );
}

export function exportDatasetExcel(
  name: string,
  columns: DatasetColumn[],
  rows: DatasetRow[],
): void {
  const ordered = rows.map((row) => {
    const out: Record<string, unknown> = {};
    columns.forEach((c) => {
      out[c.label] = row[c.key] ?? '';
    });
    return out;
  });
  const worksheet = XLSX.utils.json_to_sheet(ordered);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
  const outBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  triggerDownload(
    new Blob([outBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `${slugify(name)}.xlsx`,
  );
}

export function exportDatasetJson(
  name: string,
  columns: DatasetColumn[],
  rows: DatasetRow[],
): void {
  const json = JSON.stringify({ name, columns, rows }, null, 2);
  triggerDownload(
    new Blob([json], { type: 'application/json' }),
    `${slugify(name)}.json`,
  );
}

export async function rasterizeSvgToDataUrl(
  svgString: string,
  width: number,
  height: number,
  mimeType: 'image/png' | 'image/jpeg',
  backgroundColor: string | null,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const svgBlob = new Blob([svgString], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas 2D context unavailable'));
        return;
      }
      if (backgroundColor) {
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL(mimeType, 0.95));
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export async function convertImageFormat(
  dataUrl: string,
  targetWidth: number,
  targetHeight: number,
  mimeType: 'image/png' | 'image/jpeg',
  backgroundColor: string | null,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas unavailable'));
        return;
      }
      if (backgroundColor) {
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      }
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      resolve(canvas.toDataURL(mimeType, 0.95));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

export function exportImageAsPdf(
  title: string,
  subtitle: string,
  pngDataUrl: string,
  width: number,
  height: number,
): void {
  const orientation = width >= height ? 'landscape' : 'portrait';
  const pdf = new jsPDF({ orientation, unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  pdf.setFontSize(18);
  pdf.text(title || 'PrismChart Export', 40, 44);
  if (subtitle) {
    pdf.setFontSize(11);
    pdf.setTextColor(110);
    pdf.text(subtitle, 40, 64);
  }

  const maxW = pageWidth - 80;
  const maxH = pageHeight - 120;
  const ratio = Math.min(maxW / width, maxH / height);
  const drawW = width * ratio;
  const drawH = height * ratio;
  const x = (pageWidth - drawW) / 2;
  const y = 84;

  pdf.addImage(pngDataUrl, 'PNG', x, y, drawW, drawH);
  pdf.save(`${slugify(title || 'chart')}.pdf`);
}

export function exportDashboardPagesPdf(
  dashboardName: string,
  images: Array<{ title: string; dataUrl: string; width: number; height: number }>,
): void {
  if (images.length === 0) return;
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  images.forEach((item, idx) => {
    if (idx > 0) pdf.addPage();
    pdf.setFontSize(16);
    pdf.setTextColor(25);
    pdf.text(`${dashboardName} — ${item.title}`, 36, 40);

    const maxW = pageW - 72;
    const maxH = pageH - 96;
    const ratio = Math.min(maxW / item.width, maxH / item.height);
    const drawW = item.width * ratio;
    const drawH = item.height * ratio;
    pdf.addImage(item.dataUrl, 'PNG', (pageW - drawW) / 2, 60, drawW, drawH);
  });

  pdf.save(`${slugify(dashboardName)}.pdf`);
}

export function slugify(text: string): string {
  return (
    text
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'export'
  );
}
