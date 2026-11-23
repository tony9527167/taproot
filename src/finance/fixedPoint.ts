const MAX_INT64 = 9223372036854775807n;

function validateScale(scale: number, maxScale: number): void {
  if (!Number.isInteger(scale) || scale < 0 || scale > maxScale) {
    throw new Error(`Currency scale must be an integer from 0 to ${maxScale}.`);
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
  return parseFixedPoint(input, scale, 9);
}

export function formatAmount(value: bigint, scale: number): string {
  return formatFixedPoint(value, scale, 9);
}

export function parseQuantity(input: string, scale: number): bigint {
  return parseFixedPoint(input, scale, 18);
}

export function formatQuantity(value: bigint, scale: number): string {
  return formatFixedPoint(value, scale, 18);
}

function parseFixedPoint(input: string, scale: number, maxScale: number): bigint {
  validateScale(scale, maxScale);

  const text = input.trim();
  if (text.length > 32 || !/^[0-9]+(?:\.[0-9]+)?$/.test(text)) {
    throw new Error('Enter a valid nonnegative decimal amount.');
  }

  const [whole, fraction = ''] = text.split('.');
  if (fraction.length > scale) {
    throw new Error(`Amount supports at most ${scale} decimal places.`);
  }

  const value = BigInt(whole + fraction.padEnd(scale, '0'));

  if (value > MAX_INT64) {
    throw new Error('Amount exceeds the supported integer value.');
  }

  return value;
}

function formatFixedPoint(value: bigint, scale: number, maxScale: number): string {
  validateScale(scale, maxScale);

  if (value < 0n || value > MAX_INT64) {
    throw new Error('Amount is outside the supported range.');
  }

  const digits = value.toString();
  if (scale === 0) {
    return digits;
  }

  const padded = digits.padStart(scale + 1, '0');
  return `${padded.slice(0, -scale)}.${padded.slice(-scale)}`;
}
