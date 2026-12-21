import { localDateTime as valuationInput, defaultDateFormat, type DateFormat } from '../preferences/dateFormat';
import { formatQuantity, parseQuantity } from './fixedPoint';
import type { Asset } from '../models/asset';

export { valuationInput };

export const assetNoteInputMaxCharacters = 200;

/** Infer input precision, retaining an existing scale when possible. Never round. */
export function parseAssetQuantity(text: string, original?: Asset): { quantity: bigint; quantityScale: number } {
  const value = text.trim();
  if (original && value === formatQuantity(original.quantity, original.quantityScale)) {
    return { quantity: original.quantity, quantityScale: original.quantityScale };
  }
  const quantityScale = Math.max(original?.quantityScale ?? 0, value.split('.')[1]?.length ?? 0);
  return { quantity: parseQuantity(value, quantityScale), quantityScale };
}

export function parseValuationInput(text: string, original?: number, pattern: DateFormat = defaultDateFormat): number {
  // Preserve milliseconds and the original instant during daylight saving overlaps.
  if (original !== undefined && text === valuationInput(original, pattern)) {
    return original;
  }
  const field = (token: string) => text.slice(pattern.indexOf(token), pattern.indexOf(token) + token.length);
  const iso = field('YYYY') + '-' + field('MM') + '-' + field('DD') + 'T' + text.slice(pattern.length + 1);
  const value = new Date(iso).getTime();
  // Round-trip to reject wrong separators, rolled-over dates and nonexistent times.
  if (!Number.isSafeInteger(value) || value < 0 || valuationInput(value, pattern) !== text) {
    throw new Error('Invalid valuation time.');
  }
  return value;
}
