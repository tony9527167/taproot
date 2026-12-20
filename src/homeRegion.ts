import { metadataDisplayName } from './models/metadataDisplayName';
import regions from '../metadata/regions.json';
import type { BuiltinAssetCurrency } from './models/assetCurrency';
import { defaultCurrency } from './configs';
import { indexCatalogEntries } from './models/catalogEntries';
import { fiatCurrencyCatalog } from './models/fiatCurrencyCatalog';

const regionCatalog = indexCatalogEntries(regions, 'code');

export function resolveRegionCurrency(region: { code: string; defaultCurrency: string; currencies?: readonly string[] }): BuiltinAssetCurrency {
  const currency = region.defaultCurrency;
  const currencies = region.currencies ?? [currency];

  if (
    !/^[A-Z]{2}$/.test(region.code) ||
    !currency ||
    !currencies.includes(currency) ||
    new Set(currencies).size !== currencies.length ||
    currencies.some((code) => !Object.hasOwn(fiatCurrencyCatalog, code))
  ) {
    throw new Error(`Invalid region currencies: ${region.code}`);
  }

  return currency as BuiltinAssetCurrency;
}

// Regions always define a default; additional supported currencies are optional.
export const regionCurrencies = Object.fromEntries(Object.values(regionCatalog).map((region) => [region.code, resolveRegionCurrency(region)]));
export type HomeRegion = string;
const KEY_HOME_REGION = 'taproot.homeRegion';

export function readHomeRegion(): HomeRegion {
  try {
    const saved = localStorage.getItem(KEY_HOME_REGION);
    if (saved && Object.hasOwn(regionCurrencies, saved)) {
      return saved as HomeRegion;
    }
  } catch {
    // Default to US when storage is unavailable.
  }
  return 'US';
}

export function saveHomeRegion(region: HomeRegion): void {
  try {
    localStorage.setItem(KEY_HOME_REGION, region);
  } catch {
    // The preference remains usable in memory.
  }
}

export function currencyForRegion(region: HomeRegion): BuiltinAssetCurrency {
  return regionCurrencies[region] ?? defaultCurrency;
}

export const currencyRegionCodes = Object.fromEntries(
  regions.flatMap((region) => (region.currencies ?? [region.defaultCurrency]).map((currency) => [currency, region.code]))
) as Record<BuiltinAssetCurrency, HomeRegion>;

export function regionForCurrency(currency: BuiltinAssetCurrency): HomeRegion {
  return currencyRegionCodes[currency];
}

export function currencyFlagCode(currency: BuiltinAssetCurrency): string {
  return currencyRegionCodes[currency] ?? '🏳️';
}

export function regionDisplayName(code: string, language: string): string {
  const region = regionCatalog[code];
  return region ? metadataDisplayName(region.displayName, language) : code;
}

export function regionSearchNames(code: string): readonly string[] {
  const region = regionCatalog[code];
  return region ? Object.values(region.displayName) : [];
}
