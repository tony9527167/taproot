import type { Snapshot } from '../models/snapshot';
import type { BuiltinAssetCurrency } from '../models/assetCurrency';
import { exchangeRateBaseUSD } from './exchange-rates';
import { formatCurrencyAmount } from './currencyTotal';

type Rate = { value: bigint; fractionLength: number };

function parseRate(raw: string | undefined): Rate | null {
  if (!raw || raw.length > 100 || !/^\d+(?:\.\d+)?$/.test(raw)) {
    return null;
  }
  const [whole, fraction = ''] = raw.split('.');
  const value = BigInt(whole + fraction);
  return value === 0n ? null : { value, fractionLength: fraction.length };
}

function rateFor(code: string, rates: Readonly<Record<string, string>>): Rate | null {
  return code === 'USD' ? { value: exchangeRateBaseUSD, fractionLength: 0 } : parseRate(rates[code]);
}

function parseTotal(total: string): Rate | null {
  if (!/^\d{1,256}(?:\.\d{1,9})?$/.test(total)) {
    return null;
  }
  const [whole, fraction = ''] = total.split('.');
  return { value: BigInt(whole + fraction), fractionLength: fraction.length };
}

/** Convert a frozen snapshot total with current rates for display only. */
export function convertSnapshotTotal(
  total: string,
  from: BuiltinAssetCurrency,
  to: BuiltinAssetCurrency,
  rates: Readonly<Record<string, string>>
): string | null {
  if (from === to) {
    return total;
  }
  const source = rateFor(from, rates);
  const target = rateFor(to, rates);
  const amount = parseTotal(total);
  if (!source || !target || !amount) {
    return null;
  }

  const numerator = amount.value * target.value * 10n ** BigInt(source.fractionLength);
  const denominator = source.value * 10n ** BigInt(amount.fractionLength + target.fractionLength);
  const converted = formatCurrencyAmount({ numerator, denominator, scale: 9 });
  return converted.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

function fixed(total: string): bigint {
  const [whole, fraction = ''] = total.split('.');
  return BigInt(whole + fraction.padEnd(9, '0'));
}

/** Frozen snapshot totals are decimal strings. Compare them before display rounding. */
export function snapshotChange(previous: Snapshot, current: Snapshot): { negative: boolean; amount: string; percent: string | null } {
  if (previous.currency !== current.currency) {
    throw new Error('Cannot compare different snapshot currencies.');
  }
  const before = fixed(previous.total);
  const delta = fixed(current.total) - before;
  const absolute = delta < 0n ? -delta : delta;
  const digits = absolute.toString().padStart(10, '0');
  const scale = Math.max(previous.total.split('.')[1]?.length ?? 0, current.total.split('.')[1]?.length ?? 0);
  const amount = digits.slice(0, -9) + (scale ? '.' + digits.slice(-9).slice(0, scale) : '');
  const percent = before === 0n ? null : (absolute * 10000n + before / 2n) / before;
  return {
    negative: delta < 0n,
    amount,
    percent: percent === null ? null : `${delta < 0n ? '-' : delta > 0n ? '+' : ''}${percent / 100n}.${(percent % 100n).toString().padStart(2, '0')}%`,
  };
}
