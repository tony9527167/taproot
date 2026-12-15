import type { BuiltinAssetCurrency } from './models/assetCurrency';
import { defaultCurrency } from './configs';

// Residential regions corresponding to the supported fiat currencies.
// CNH shares the HK region with HKD and is not a residential default.
export const regionCurrencies = {
  US: 'USD',
  EU: 'EUR',
  JP: 'JPY',
  GB: 'GBP',
  CN: 'CNY',
  HK: 'HKD',
  AU: 'AUD',
  CA: 'CAD',
  CH: 'CHF',
  SG: 'SGD',
  NZ: 'NZD',
  KR: 'KRW',
  TH: 'THB',
  PH: 'PHP',
  IN: 'INR',
  ID: 'IDR',
  SA: 'SAR',
  AE: 'AED',
  KW: 'KWD',
  SE: 'SEK',
  NO: 'NOK',
  DK: 'DKK',
  PL: 'PLN',
  HU: 'HUF',
  CZ: 'CZK',
  IL: 'ILS',
  TR: 'TRY',
  ZA: 'ZAR',
  BR: 'BRL',
  MX: 'MXN',
  RU: 'RUB',
  MO: 'MOP',
  TW: 'TWD',
} as const satisfies Record<string, BuiltinAssetCurrency>;

export type HomeRegion = keyof typeof regionCurrencies;
const KEY_HOME_REGION = 'taproot.homeRegion';

export function readHomeRegion(): HomeRegion {
  try {
    const saved = localStorage.getItem(KEY_HOME_REGION);
    if (saved && Object.hasOwn(regionCurrencies, saved)) return saved as HomeRegion;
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

export function regionFlag(code: HomeRegion): string {
  return [...code].map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0))).join('');
}

export const currencyRegionCodes = {
  ...Object.fromEntries(Object.entries(regionCurrencies).map(([region, currency]) => [currency, region])),
  CNH: 'HK',
} as Record<BuiltinAssetCurrency, HomeRegion>;

export function regionForCurrency(currency: BuiltinAssetCurrency): HomeRegion {
  return currencyRegionCodes[currency];
}

export function currencyFlag(currency: BuiltinAssetCurrency): string {
  const region = regionForCurrency(currency);
  return region ? regionFlag(region) : '🏳️';
}
