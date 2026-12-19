import type { Currency } from '@/adapters/WalletAdapter';

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatAmount(value: number, currency?: Currency): string {
  const rounded = round2(value);
  const text = Number.isInteger(rounded) ? rounded.toLocaleString() : rounded.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (!currency) return text;
  return `${text} ${currency}`;
}

export function formatPct(value: number): string {
  return `${round2(value * 100)}%`;
}
