import { globalOptions } from '../configs';
import { decodeExchangeRateEntries, type ExchangeRateEntry } from '../finance/customExchangeRates';
import { validateUpdatedAtUtc } from '../finance/updatedAtUtc';
import { decodeOnlineAssetTypes, type CustomAssetType } from '../models/customAssetType';
import { builtinCryptocurrencies, decodeCryptocurrencies, type CustomCryptocurrency } from '../models/cryptocurrency';
import { isCustomIdentifier } from '../models/customType';
import { builtinCurrencies } from '../models/currency';
import { decodeFiatCurrencies, type CustomFiatCurrency } from '../models/fiatCurrency';
import { decodeOnlineUnitTypes, type CustomUnitType } from '../models/customUnitType';
import { decodeOnlineInstitution, institutionKey, type Institution } from '../models/institution';

export const metadataKinds = [
  'fiatCurrenciesRates',
  'cryptocurrenciesRates',
  'fiatCurrencies',
  'cryptocurrencies',
  'assetTypes',
  'unitTypes',
  'institutions',
] as const;
export type MetadataKind = (typeof metadataKinds)[number];
export interface OnlineMetadata {
  fiatCurrenciesRates: ExchangeRateEntry[];
  cryptocurrenciesRates: ExchangeRateEntry[];
  fiatCurrencies: CustomFiatCurrency[];
  cryptocurrencies: CustomCryptocurrency[];
  assetTypes: CustomAssetType[];
  unitTypes: CustomUnitType[];
  institutions: Institution[];
}
export interface MetadataSource {
  url: string;
  enabled: boolean;
}
export interface OnlineMetadataConfig {
  enabled: boolean;
  url: string;
  sources: Record<MetadataKind, MetadataSource>;
}
export interface MetadataCacheEntry {
  url: string;
  fetchedAt: number;
  updatedAtUtc?: string;
  data: Partial<OnlineMetadata>;
}
export type MetadataCache = Partial<Record<MetadataKind, MetadataCacheEntry>>;
export interface OnlineMetadataState {
  config: OnlineMetadataConfig;
  cache: MetadataCache;
}

export function defaultOnlineConfig(): OnlineMetadataConfig {
  return {
    enabled: globalOptions.useOnlineMetadata,
    url: '',
    sources: {
      fiatCurrenciesRates: { url: '', enabled: true },
      cryptocurrenciesRates: { url: '', enabled: true },
      fiatCurrencies: { url: '', enabled: true },
      cryptocurrencies: { url: '', enabled: true },
      assetTypes: { url: '', enabled: true },
      unitTypes: { url: '', enabled: true },
      institutions: { url: '', enabled: true },
    },
  };
}

export function metadataUrl(value: unknown): string {
  if (typeof value !== 'string') {
    throw new Error('Invalid metadata URL.');
  }
  if (!value.trim()) {
    return '';
  }
  const url = new URL(value.trim());
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.hash) {
    throw new Error('Invalid metadata URL.');
  }
  return url.href;
}

export function decodeOnlineConfig(value: unknown): OnlineMetadataConfig {
  const source = record(value);
  const sources = record(source.sources);
  const config = defaultOnlineConfig();
  if (typeof source.enabled !== 'boolean') {
    throw new Error('Invalid metadata setting.');
  }
  config.enabled = source.enabled;
  config.url = metadataUrl(source.url);
  for (const kind of metadataKinds) {
    const item = record(sources[kind]);
    if (typeof item.enabled !== 'boolean') {
      throw new Error('Invalid metadata setting.');
    }
    config.sources[kind] = { url: metadataUrl(item.url), enabled: item.enabled };
  }
  return config;
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected metadata object.');
  }
  return value as Record<string, unknown>;
}

function isOnlineRateCode(code: string, allowedCodes: readonly string[]): boolean {
  return allowedCodes.includes(code) || isCustomIdentifier(code);
}

const fiatRateCodes = builtinCurrencies.filter((code) => code !== 'USD');

export function decodeOnlineData(kind: MetadataKind, value: unknown): Partial<OnlineMetadata> {
  if (kind === 'fiatCurrenciesRates') {
    return { fiatCurrenciesRates: decodeExchangeRateEntries(value, 'fiat currency', (code) => isOnlineRateCode(code, fiatRateCodes)) };
  }
  if (kind === 'cryptocurrenciesRates') {
    return { cryptocurrenciesRates: decodeExchangeRateEntries(value, 'cryptocurrency', (code) => isOnlineRateCode(code, builtinCryptocurrencies)) };
  }
  if (kind === 'fiatCurrencies') {
    return { fiatCurrencies: decodeFiatCurrencies(value) };
  }
  if (kind === 'cryptocurrencies') {
    return { cryptocurrencies: decodeCryptocurrencies(value) };
  }
  if (kind === 'assetTypes') {
    return { assetTypes: decodeOnlineAssetTypes(value) };
  }
  if (kind === 'unitTypes') {
    return { unitTypes: decodeOnlineUnitTypes(value) };
  }
  if (!Array.isArray(value)) {
    throw new Error('Expected institutions array.');
  }
  const institutions = value.map(decodeOnlineInstitution);
  const keys = institutions.map(institutionKey);
  if (new Set(keys).size !== keys.length) {
    throw new Error('Duplicate institution.');
  }
  return { institutions };
}

export function decodeMetadataResponse(kind: MetadataKind, value: unknown, bundled: boolean): Pick<MetadataCacheEntry, 'data' | 'updatedAtUtc'> {
  const envelope = value !== null && typeof value === 'object' && !Array.isArray(value) ? record(value) : null;
  const wrapped = envelope !== null && Object.hasOwn(envelope, kind);
  if (bundled && !wrapped) {
    throw new Error(`Missing metadata: ${kind}.`);
  }

  const updatedAtUtc = wrapped ? envelope.updatedAtUtc : undefined;
  if (updatedAtUtc !== undefined) {
    validateUpdatedAtUtc(updatedAtUtc);
  }
  return { data: decodeOnlineData(kind, wrapped ? envelope[kind] : value), ...(typeof updatedAtUtc === 'string' ? { updatedAtUtc } : {}) };
}

export function sourceUrl(config: OnlineMetadataConfig, kind: MetadataKind): string {
  return config.sources[kind].url || config.url;
}

export function activeMetadata(state: OnlineMetadataState): Partial<OnlineMetadata> {
  const data: Partial<OnlineMetadata> = {};
  if (!state.config.enabled) {
    return data;
  }
  for (const kind of metadataKinds) {
    const entry = state.cache[kind];
    if (state.config.sources[kind].enabled && entry?.url === sourceUrl(state.config, kind)) {
      Object.assign(data, entry.data);
    }
  }
  return data;
}
