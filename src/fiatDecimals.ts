import { currencyCatalog } from './models/currencyCatalog';

const key = 'taproot.showFiatMinorUnitEverywhere';

export function readFiatDecimals(): boolean {
  try {
    return localStorage.getItem(key) !== 'false';
  } catch {
    return true;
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
  return !show && Object.hasOwn(currencyCatalog, currency);
}

/** Round half up only for display; never feed this text back into stored amounts. */
export function displayFiatAmount(amount: string, currency: string, show = true): string {
  if (!hidesFiatDecimals(currency, show)) return amount;
  const [whole, fraction = ''] = amount.split('.');
  return (BigInt(whole) + (fraction[0] >= '5' ? 1n : 0n)).toString();
}
