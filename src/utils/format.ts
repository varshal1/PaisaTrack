import { CURRENCY_OPTIONS } from '../constants/categories';
import { CurrencyCode, Transaction } from '../types/finance';

export function getCurrencyMeta(currency: CurrencyCode = 'INR') {
  return CURRENCY_OPTIONS.find((c) => c.code === currency) ?? CURRENCY_OPTIONS[0];
}

/**
 * Formats numbers using Indian numbering system by default (e.g. ₹1,25,000).
 */
export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'INR',
  options?: { showDecimals?: boolean; showSign?: boolean }
): string {
  const meta = getCurrencyMeta(currency);
  const absValue = Math.abs(amount);
  const hasDecimals = options?.showDecimals ?? absValue % 1 !== 0;

  const formatted = new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(absValue);

  if (amount < 0) {
    return `-${formatted}`;
  }
  if (options?.showSign && amount > 0) {
    return `+${formatted}`;
  }
  return formatted;
}

/**
 * Compact formatting for chart axes (e.g. ₹1.2L, ₹25K).
 */
export function formatCompactCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const meta = getCurrencyMeta(currency);
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);

  if (currency === 'INR') {
    if (abs >= 1_00_00_000) {
      return `${sign}${meta.symbol}${(abs / 1_00_00_000).toFixed(1).replace(/\.0$/, '')}Cr`;
    }
    if (abs >= 1_00_000) {
      return `${sign}${meta.symbol}${(abs / 1_00_000).toFixed(1).replace(/\.0$/, '')}L`;
    }
    if (abs >= 1_000) {
      return `${sign}${meta.symbol}${(abs / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
    }
    return `${sign}${meta.symbol}${Math.round(abs)}`;
  }

  if (abs >= 1_000_000) {
    return `${sign}${meta.symbol}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${meta.symbol}${(abs / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return `${sign}${meta.symbol}${Math.round(abs)}`;
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  const date = new Date(year, monthIndex, 1);
  return date.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortMonth(year: number, monthIndex: number): string {
  const date = new Date(year, monthIndex, 1);
  return date.toLocaleDateString('en-IN', {
    month: 'short',
    year: '2-digit',
  });
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTransactionsToCSV(
  transactions: Transaction[],
  currency: CurrencyCode = 'INR',
  filename = `paisatrack-transactions-${toISODate(new Date())}.csv`
) {
  const headers = ['Date', 'Title', 'Type', 'Category', `Amount (${currency})`, 'Notes'];
  const rows = transactions.map((t) => [
    t.date,
    t.title,
    t.type.toUpperCase(),
    t.category,
    t.amount,
    t.notes ?? '',
  ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  // Prepend UTF-8 BOM for clean Excel opening on Windows
  downloadFile('\uFEFF' + csv, filename, 'text/csv;charset=utf-8;');
}
