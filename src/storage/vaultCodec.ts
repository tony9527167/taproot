import { validExchangeRate } from '@/finance/customExchangeRates';
import { validateAsset } from '@/finance/validateAsset';
import type { Asset } from '@/models/asset';
import { builtinAssetTypes, builtinAssetUnits } from '@/models/assetMetadata';
import { isCustomAssetTypeIdentifier } from '@/models/assetTypeIdentifier';
import { builtinCryptocurrencies } from '@/models/cryptocurrency';
import { builtinCurrencies } from '@/models/currency';
import type { CustomAssetType } from '@/models/customAssetType';
import { isCustomIdentifier } from '@/models/customType';
import { decodeInstitution, type Institution } from '@/models/institution';
import { TaprootLimitsV1 } from '@/models/limitsV1';
import { snapshotTriggers, type Snapshot } from '@/models/snapshot';
import { isCustomUnitTypeIdentifier } from '@/models/unitTypeIdentifier';
import { decodeMetadata, type VaultCatalogs, type VaultMetadata } from '@/models/vaultCatalogs';
import { isPrimaryCurrency } from '@/preferences/primaryCurrency';

function decodeSnapshots(value: unknown): Snapshot[] {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new Error('Expected snapshots array.');
  }
  return value.map((item) => {
    const { at, currency, total, trigger, rate, comparison } = record(item, 'snapshot');
    if (
      typeof at !== 'number' ||
      !Number.isSafeInteger(at) ||
      at < 0 ||
      at > 8640000000000000 ||
      !isPrimaryCurrency(currency) ||
      typeof total !== 'string' ||
      !/^\d{1,256}(?:\.\d{1,9})?$/.test(total)
    ) {
      throw new Error('Invalid snapshot.');
    }
    if (trigger !== undefined && !snapshotTriggers.includes(trigger as Snapshot['trigger'] & string)) {
      throw new Error('Invalid snapshot trigger.');
    }
    if (rate !== undefined && (typeof rate !== 'string' || !validExchangeRate(rate))) {
      throw new Error('Invalid snapshot rate.');
    }
    let validatedComparison: Snapshot['comparison'];
    if (comparison !== undefined) {
      const value = record(comparison, 'snapshot.comparison');
      if (
        typeof value.usdTotal !== 'string' ||
        !/^\d{1,256}(?:\.\d{1,9})?$/.test(value.usdTotal) ||
        typeof value.assetCount !== 'number' ||
        !Number.isSafeInteger(value.assetCount) ||
        value.assetCount < 0 ||
        typeof value.assetRevisions !== 'string'
      ) {
        throw new Error('Invalid snapshot comparison.');
      }
      validatedComparison = { usdTotal: value.usdTotal, assetCount: value.assetCount, assetRevisions: value.assetRevisions };
    }
    return {
      at,
      ...(validatedComparison === undefined ? {} : { comparison: validatedComparison }),
      currency,
      total,
      ...(trigger === undefined ? {} : { trigger: trigger as Snapshot['trigger'] }),
      ...(rate === undefined ? {} : { rate }),
    };
  });
}

interface StoredAsset extends Omit<Asset, 'value' | 'quantity'> {
  value: string;
  quantity: string;
}

interface VaultPayload {
  version: 2;
  assets: StoredAsset[];
  snapshots: Snapshot[];
  metadata: VaultMetadata;
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${path}: expected an object.`);
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, path: string): string {
  if (typeof value !== 'string') {
    throw new Error(`${path}: expected a string.`);
  }
  return value;
}

function identifier<T extends string>(value: unknown, builtins: readonly T[], path: string): string {
  const id = text(value, path);
  if (isCustomIdentifier(id)) {
    return id;
  }
  if (builtins.includes(id as T)) {
    return id as T;
  }
  throw new Error(`${path}: unsupported identifier or empty custom suffix.`);
}

function assetTypeIdentifier(value: unknown, path: string): string {
  const id = text(value, path);
  if (builtinAssetTypes.some((type) => type === id) || isCustomAssetTypeIdentifier(id)) {
    return id;
  }

  throw new Error(`${path}: unsupported asset type identifier.`);
}

function unitIdentifier(value: unknown, path: string): string {
  const id = text(value, path);
  if (builtinAssetUnits.some((unit) => unit === id) || isCustomUnitTypeIdentifier(id)) {
    return id;
  }

  throw new Error(`${path}: unsupported unit identifier.`);
}

function integer(value: unknown, path: string): bigint {
  if (typeof value !== 'string' || value.length > TaprootLimitsV1.maxInt64.toString().length || !/^(0|[1-9][0-9]*)$/.test(value)) {
    throw new Error(`${path}: expected a nonnegative integer encoded as a decimal string.`);
  }

  const result = BigInt(value);
  if (result > TaprootLimitsV1.maxInt64) {
    throw new Error(`${path}: exceeds the Int64 maximum.`);
  }
  return result;
}

function scale(value: unknown, minimum: number, maximum: number, path: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < minimum || value > maximum) {
    throw new Error(`${path}: expected an integer from ${minimum} to ${maximum}.`);
  }
  return value;
}

function decodeAsset(value: unknown, index: number): Asset {
  const path = `assets[${index}]`;
  const source = record(value, path);
  const id = text(source.id, `${path}.id`);
  const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!UUID_PATTERN.test(id)) {
    throw new Error(`${path}.id: expected a UUID.`);
  }

  const asset: Asset = {
    id,
    // Legacy commodity holdings use the precious metals and jewelry category.
    type: assetTypeIdentifier(source.type === 'commodities' ? 'PRECIOUS_METALS_AND_JEWELRY' : source.type, `${path}.type`),
    value: integer(source.value, `${path}.value`),
    currency: identifier(source.currency, [...builtinCurrencies, ...builtinCryptocurrencies], `${path}.currency`),
    currencyScale: scale(source.currencyScale, TaprootLimitsV1.minCurrencyScale, TaprootLimitsV1.maxCurrencyScale, `${path}.currencyScale`),
    quantity: integer(source.quantity, `${path}.quantity`),
    quantityScale: scale(source.quantityScale, TaprootLimitsV1.minQuantityScale, TaprootLimitsV1.maxQuantityScale, `${path}.quantityScale`),
    unitType: unitIdentifier(source.unitType, `${path}.unitType`),
    symbol: text(source.symbol, `${path}.symbol`),
    note: text(source.note, `${path}.note`),
  };

  if (Object.hasOwn(source, 'institution')) {
    asset.institution = decodeInstitution(source.institution);
  }
  if (Object.hasOwn(source, 'accountName')) {
    asset.accountName = text(source.accountName, `${path}.accountName`);
  }

  if (source.modifiedAtUnixMs !== undefined) {
    if (typeof source.modifiedAtUnixMs !== 'number' || !Number.isSafeInteger(source.modifiedAtUnixMs) || source.modifiedAtUnixMs < 0) {
      throw new Error(`${path}.modifiedAtUnixMs: invalid timestamp.`);
    }
    asset.modifiedAtUnixMs = source.modifiedAtUnixMs;
  }

  if (Object.hasOwn(source, 'valuationAtUnixMs')) {
    if (typeof source.valuationAtUnixMs !== 'number') {
      throw new Error(`${path}.valuationAtUnixMs: expected a number.`);
    }
    asset.valuationAtUnixMs = source.valuationAtUnixMs;
  }

  const errors = validateAsset(asset);
  if (errors.length > 0) {
    throw new Error(errors.map((error) => `${path}.${error.field}: ${error.message}`).join('\n'));
  }
  return asset;
}

function decodeAssets(values: unknown[]): Asset[] {
  const ids = new Set<string>();
  return values.map((value, index) => {
    const asset = decodeAsset(value, index);
    // UUID hex casing does not change identity; preserve the original spelling.
    const identity = asset.id.toLowerCase();
    if (ids.has(identity)) {
      throw new Error(`assets[${index}].id: duplicate asset ID.`);
    }
    ids.add(identity);
    return asset;
  });
}

export interface VaultDocument {
  assets: Asset[];
  customAssetTypes: CustomAssetType[];
  snapshots: Snapshot[];
  customInstitutions: Institution[];
  catalogs: VaultCatalogs;
}

/** True for vault payload versions that predate v2 and require conversion before import. */
export function isLegacyVersion(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 2;
}

/** Signals a convertible pre-v2 payload so callers can surface a recovery hint. */
export class LegacyVaultVersionError extends Error {
  readonly version: number;

  constructor(version: number) {
    super('unsupported vault payload version.');
    this.name = 'LegacyVaultVersionError';
    this.version = version;
  }
}

export function decodeVaultDocument(json: string): VaultDocument {
  const parsed: unknown = JSON.parse(json);
  const payload = record(parsed, 'vault');

  if (isLegacyVersion(payload.version)) {
    throw new LegacyVaultVersionError(payload.version);
  }
  if (payload.version !== 2) {
    throw new Error('unsupported vault payload version.');
  }

  if (!Array.isArray(payload.assets)) {
    throw new Error('assets: expected an array.');
  }

  const metadata = decodeMetadata(payload.metadata);
  const { assetTypes: customAssetTypes, institutions: customInstitutions, ...catalogs } = metadata;

  return {
    assets: decodeAssets(payload.assets),
    snapshots: decodeSnapshots(payload.snapshots),
    customAssetTypes,
    customInstitutions,
    catalogs,
  };
}

export function decodeVaultPayload(json: string): Asset[] {
  return decodeVaultDocument(json).assets;
}

export function encodeVaultPayload(
  assets: readonly Asset[],
  customAssetTypes: readonly CustomAssetType[] = [],
  snapshots: readonly Snapshot[] = [],
  customInstitutions?: readonly Institution[],
  catalogs?: VaultCatalogs
): string {
  const stored = assets.map((asset, index): StoredAsset => {
    if (typeof asset.value !== 'bigint' || typeof asset.quantity !== 'bigint') {
      throw new Error(`assets[${index}]: value and quantity must be bigint.`);
    }

    const errors = validateAsset(asset);
    if (errors.length > 0) {
      throw new Error(errors.map((error) => `assets[${index}].${error.field}: ${error.message}`).join('\n'));
    }

    return { ...asset, value: asset.value.toString(), quantity: asset.quantity.toString() };
  });

  // Apply the same boundary rules in both directions and serialize known fields only.
  const validated = decodeAssets(stored);

  const payload: VaultPayload = {
    version: 2,
    metadata: decodeMetadata({
      unitTypes: [],
      cryptocurrencies: [],
      exchangeRates: {},
      ...catalogs,
      assetTypes: customAssetTypes,
      institutions: customInstitutions ?? [],
    }),
    snapshots: decodeSnapshots(snapshots),
    assets: validated.map((asset) => ({ ...asset, value: asset.value.toString(), quantity: asset.quantity.toString() })),
  };

  return JSON.stringify(payload);
}
