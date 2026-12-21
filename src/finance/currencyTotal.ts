import { hidesFiatDecimals } from '../preferences/fiatDecimals';
import type { Asset } from '../models/asset';
import type { BuiltinFiatCurrency } from '../models/assetCurrency';
import { defaultCurrencyScale } from '../models/currency';
import { exchangeRateBaseUSD, exchangeRates } from './exchange-rates';

type Rate = { value: bigint; fractionLength: number };

export interface ExactCurrencyAmount {
  numerator: bigint;
  denominator: bigint;
  scale: number;
}

function parseRate(raw: string | undefined): Rate | null {
  if (!raw || raw.length > 100 || !/^\d+(?:\.\d+)?$/.test(raw)) {
    return null;
  }
  const [whole, fraction = ''] = raw.split('.');
  const value = BigInt(whole + fraction);
  return value === 0n ? null : { value, fractionLength: fraction.length };
}

function gcd(left: bigint, right: bigint): bigint {
  while (right !== 0n) {
    [left, right] = [right, left % right];
  }
  return left;
}

/** Rates are quoted as currency units per 100 USD; USD is the fixed base. */
function rateFor(code: string, rates: Readonly<Record<string, string>>): Rate | null {
  return code === 'USD' ? { value: exchangeRateBaseUSD, fractionLength: 0 } : parseRate(rates[code]);
}

/** Sum asset values in one currency without multiplying quantity or rounding intermediate results. */
export function currencyAmount(
  assets: readonly Asset[],
  rates: Readonly<Record<string, string>> = exchangeRates,
  currency: BuiltinFiatCurrency = 'USD'
): ExactCurrencyAmount | null {
  let targetRate: Rate | null = null;

  let numerator = 0n;
  let denominator = 1n;
  let scale = defaultCurrencyScale(currency);

  for (const asset of assets) {
    let value = asset.value;
    let divisor = 10n ** BigInt(asset.currencyScale);

    if (asset.currency === currency) {
      scale = Math.max(scale, asset.currencyScale);
    } else {
      targetRate ??= rateFor(currency, rates);
      const sourceRate = rateFor(asset.currency, rates);
      if (!targetRate || !sourceRate) {
        return null;
      }
      value *= targetRate.value * 10n ** BigInt(sourceRate.fractionLength);
      divisor *= sourceRate.value * 10n ** BigInt(targetRate.fractionLength);
    }

    numerator = numerator * divisor + value * denominator;
    denominator *= divisor;
    const factor = gcd(numerator, denominator);
    numerator /= factor;
    denominator /= factor;
  }

  return { numerator, denominator, scale };
}

/** Convert with exact fractions, then round half up once at the display boundary. */
export function formatCurrencyAmount(amount: ExactCurrencyAmount): string {
  const scaled = amount.numerator * 10n ** BigInt(amount.scale);
  const rounded = (scaled + amount.denominator / 2n) / amount.denominator;
  const digits = rounded.toString().padStart(amount.scale + 1, '0');
  return amount.scale === 0 ? digits : `${digits.slice(0, -amount.scale)}.${digits.slice(-amount.scale)}`;
}

export function formatCurrencyTotal(
  assets: readonly Asset[],
  rates: Readonly<Record<string, string>> = exchangeRates,
  currency: BuiltinFiatCurrency = 'USD',
  showFiatDecimals = true
): string | null {
  const amount = currencyAmount(assets, rates, currency);
  return amount ? formatCurrencyAmount(hidesFiatDecimals(currency, showFiatDecimals) ? { ...amount, scale: 0 } : amount) : null;
}
