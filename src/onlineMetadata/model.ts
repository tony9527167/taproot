import { globalOptions } from '../configs';
import { validateCustomRates } from '../finance/customExchangeRates';
import { decodeCryptocurrencies } from '../models/cryptocurrency';
import { decodeInstitution, institutionKey } from '../models/institution';
import type { VaultMetadata } from '../models/vaultCatalogs';

export const metadataKinds = ['exchangeRates', 'institutions', 'cryptocurrencies'] as const;
export type MetadataKind = (typeof metadataKinds)[number];
export type OnlineMetadata = Pick<VaultMetadata, MetadataKind>;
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
  rateDate?: string;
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
      exchangeRates: { url: '', enabled: true },
      institutions: { url: '', enabled: true },
      cryptocurrencies: { url: '', enabled: true },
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

export function decodeOnlineData(kind: MetadataKind, value: unknown): Partial<OnlineMetadata> {
  if (kind === 'exchangeRates') {
    return { exchangeRates: validateCustomRates(value) };
  }
  if (kind === 'cryptocurrencies') {
    return { cryptocurrencies: decodeCryptocurrencies(value) };
  }
  if (!Array.isArray(value)) {
    throw new Error('Expected institutions array.');
  }
  const institutions = value.map(decodeInstitution);
  const keys = institutions.map(institutionKey);
  if (new Set(keys).size !== keys.length) {
    throw new Error('Duplicate institution.');
  }
  return { institutions };
}

export function decodeMetadataResponse(kind: MetadataKind, value: unknown, bundled: boolean): Pick<MetadataCacheEntry, 'data' | 'rateDate'> {
  const envelope = value !== null && typeof value === 'object' && !Array.isArray(value) ? record(value) : null;
  const wrapped = envelope !== null && Object.hasOwn(envelope, kind);
  if (bundled && !wrapped) {
    throw new Error(`Missing metadata: ${kind}.`);
  }
  const rateDate = wrapped ? envelope.rateDate : undefined;
  if (
    rateDate !== undefined &&
    (typeof rateDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(rateDate) || new Date(rateDate).toISOString().slice(0, 10) !== rateDate)
  ) {
    throw new Error('Invalid rate date.');
  }
  return { data: decodeOnlineData(kind, wrapped ? envelope[kind] : value), ...(typeof rateDate === 'string' ? { rateDate } : {}) };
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
