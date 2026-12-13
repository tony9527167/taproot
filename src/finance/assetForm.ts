import { formatQuantity, parseQuantity } from './fixedPoint';
import type { Asset } from '../models/asset';

/** Infer input precision, retaining an existing scale when possible. Never round. */
export function parseAssetQuantity(text: string, original?: Asset): { quantity: bigint; quantityScale: number } {
  const value = text.trim();
  if (original && value === formatQuantity(original.quantity, original.quantityScale)) {
    return { quantity: original.quantity, quantityScale: original.quantityScale };
  }
  const quantityScale = Math.max(original?.quantityScale ?? 0, value.split('.')[1]?.length ?? 0);
  return { quantity: parseQuantity(value, quantityScale), quantityScale };
}

/** Display local wall time in a fixed, second-resolution format. */
export function valuationInput(timestamp: number): string {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return '';
  const local = new Date(timestamp - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 19).replace('T', ' ');
}

export function parseValuationInput(text: string, original?: number): number {
  // An unchanged input must preserve the original instant, including during DST
  // overlaps, where the same wall time can identify two different instants.
  if (original !== undefined && text === valuationInput(original)) return original;
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(text)) throw new Error('Invalid valuation time.');
  const value = new Date(text.replace(' ', 'T')).getTime();
  // Reject rolled-over dates and nonexistent local times instead of normalizing them.
  if (!Number.isSafeInteger(value) || value < 0 || valuationInput(value) !== text) throw new Error('Invalid valuation time.');
  return value;
}
