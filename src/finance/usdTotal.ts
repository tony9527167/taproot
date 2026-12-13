import type { Asset } from '../models/asset';
import { exchangeRateBaseUSD, exchangeRates } from './exchange-rates';

function gcd(left: bigint, right: bigint): bigint {
  while (right !== 0n) {
    [left, right] = [right, left % right];
  }
  return left;
}

/** Convert total asset values, without multiplying quantity or changing stored amounts.
 * Sum exact fractions before rounding half up at the display boundary.
 * Preserve at least the stored USD precision; converted totals display at least cents.
 */
export function formatUsdTotal(assets: readonly Asset[], rates: Readonly<Record<string, string>> = exchangeRates): string | null {
  let numerator = 0n;
  let denominator = 1n;
  let scale = 2;

  for (const asset of assets) {
    let value = asset.value;
    let divisor = 10n ** BigInt(asset.currencyScale);

    if (asset.currency === 'USD') {
      scale = Math.max(scale, asset.currencyScale);
    } else {
      const rate = rates[asset.currency];
      if (!rate || rate.length > 100 || !/^\d+(?:\.\d+)?$/.test(rate)) return null;

      const [whole, fraction = ''] = rate.split('.');
      const rateValue = BigInt(whole + fraction);
      if (rateValue === 0n) return null;

      value *= exchangeRateBaseUSD * 10n ** BigInt(fraction.length);
      divisor *= rateValue;
    }

    numerator = numerator * divisor + value * denominator;
    denominator *= divisor;
    const factor = gcd(numerator, denominator);
    numerator /= factor;
    denominator /= factor;
  }

  const scaled = numerator * 10n ** BigInt(scale);
  const rounded = (scaled + denominator / 2n) / denominator;
  const digits = rounded.toString().padStart(scale + 1, '0');
  return `${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}
