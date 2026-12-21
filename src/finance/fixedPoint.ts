import { TaprootLimitsV1 } from '../models/limitsV1';

function validateScale(scale: number, minScale: number, maxScale: number): void {
  if (!Number.isInteger(scale) || scale < minScale || scale > maxScale) {
    throw new Error(`Currency scale must be an integer from ${minScale} to ${maxScale}.`);
  }
}

/*
 * Accept nonnegative amounts, including zero.
 * Use `.` as the decimal separator.
 * Reject commas, currency symbols, scientific notation, and excess decimal places.
 * Support currency scales from 0 to 9.
 * Reject values exceeding the Int64 bound.
 */
export function parseAmount(input: string, scale: number): bigint {
  return parseFixedPoint(input, scale, TaprootLimitsV1.minCurrencyScale, TaprootLimitsV1.maxCurrencyScale);
}

export function formatAmount(value: bigint, scale: number): string {
  return formatFixedPoint(value, scale, TaprootLimitsV1.minCurrencyScale, TaprootLimitsV1.maxCurrencyScale);
}

export function parseQuantity(input: string, scale: number): bigint {
  return parseFixedPoint(input, scale, TaprootLimitsV1.minQuantityScale, TaprootLimitsV1.maxQuantityScale);
}

export function formatQuantity(value: bigint, scale: number): string {
  return formatFixedPoint(value, scale, TaprootLimitsV1.minQuantityScale, TaprootLimitsV1.maxQuantityScale);
}

function parseFixedPoint(input: string, scale: number, minScale: number, maxScale: number): bigint {
  validateScale(scale, minScale, maxScale);

  const text = input.trim();
  if (text.length > TaprootLimitsV1.maxMoneyProcessingCharacters || !/^[0-9]+(?:\.[0-9]+)?$/.test(text)) {
    throw new Error('Enter a valid nonnegative decimal amount.');
  }

  const [whole, fraction = ''] = text.split('.');
  if (fraction.length > scale) {
    throw new Error(`Amount supports at most ${scale} decimal places.`);
  }

  const value = BigInt(whole + fraction.padEnd(scale, '0'));

  if (value > TaprootLimitsV1.maxInt64) {
    throw new Error('Amount exceeds the supported integer value.');
  }

  return value;
}

function formatFixedPoint(value: bigint, scale: number, minScale: number, maxScale: number): string {
  validateScale(scale, minScale, maxScale);

  if (value < 0n || value > TaprootLimitsV1.maxInt64) {
    throw new Error('Amount is outside the supported range.');
  }

  const digits = value.toString();
  if (scale === 0) {
    return digits;
  }

  const padded = digits.padStart(scale + 1, '0');
  return `${padded.slice(0, -scale)}.${padded.slice(-scale)}`;
}
