import { globalOptions } from '../configs';
import { fiatCurrencyCatalog } from '../models/fiatCurrencyCatalog';

const key = 'taproot.showFiatMinorUnitEverywhere';

/** Maximum decimal places shown for rates and amounts in compact lists. */
export const LIST_RATE_MAX_FRACTION_DIGITS = 2;

export function readFiatDecimals(): boolean {
  try {
    const value = localStorage.getItem(key);
    return value === null ? globalOptions.useFiatDecimals : value !== 'false';
  } catch {
    return globalOptions.useFiatDecimals;
  }
}

export function saveFiatDecimals(show: boolean) {
  try {
    localStorage.setItem(key, String(show));
  } catch {
    // Keep the in-memory preference when browser storage is disabled.
  }
}

export function hidesFiatDecimals(currency: string, show = true): boolean {
  return !show && Object.hasOwn(fiatCurrencyCatalog, currency);
}

/** Round half up only for display; never feed this text back into stored amounts. */
export function displayFiatAmount(amount: string, currency: string, show = true, maximumFractionDigits?: number): string {
  const [whole, fraction = ''] = amount.split('.');

  if (hidesFiatDecimals(currency, show)) {
    return groupAmountDigits((BigInt(whole) + (fraction[0] >= '5' ? 1n : 0n)).toString());
  }

  if (maximumFractionDigits !== undefined && fraction.length > maximumFractionDigits) {
    // Round with integers so long stored amounts never pass through Number.
    const scale = 10n ** BigInt(maximumFractionDigits);
    const kept = BigInt(fraction.slice(0, maximumFractionDigits) || '0');
    const dropped = BigInt(fraction.slice(maximumFractionDigits));
    const discardedScale = 10n ** BigInt(fraction.length - maximumFractionDigits);
    const rounded = BigInt(whole) * scale + kept + (dropped * 2n >= discardedScale ? 1n : 0n);
    const integer = (rounded / scale).toString();
    const decimals = maximumFractionDigits === 0 ? '' : (rounded % scale).toString().padStart(maximumFractionDigits, '0');

    return groupAmountDigits(integer) + (decimals ? '.' + decimals : '');
  }

  return groupAmountDigits(amount);
}

/** Group the integer digits without converting exact amounts to floating point. */
export function groupAmountDigits(amount: string): string {
  const [whole, fraction] = amount.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}
