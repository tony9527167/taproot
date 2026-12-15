import { builtinCryptocurrencies } from '../models/cryptocurrency';
import { decodeCatalogs, type VaultCatalogs } from '../models/customUnitType';
import { decodeInstitution, decodeInstitutions, type Institution } from '../models/institution';
import { snapshotTriggers, type Snapshot } from '../models/snapshot';
import type { CustomAssetType } from '../models/customAssetType';
import { assetTypeGroups } from '../models/customAssetType';
import { TaprootLimitsV1 } from '../limitsV1';
import type { Asset } from '../models/asset';
import * as currencies from '../models/assetCurrency';
import * as assetTypes from '../models/assetType';
import * as units from '../models/assetUnitType';
import { customIdentifierPrefix } from '../models/customType';
import { validateAsset } from '../finance/validateAsset';

import { isPrimaryCurrency } from '../primaryCurrency';

function decodeSnapshots(value: unknown): Snapshot[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error('Expected snapshots array.');
  return value.map((item) => {
    const { at, currency, total, trigger } = record(item, 'snapshot');
    if (
      typeof at !== 'number' ||
      !Number.isSafeInteger(at) ||
      at < 0 ||
      at > 8640000000000000 ||
      !isPrimaryCurrency(currency) ||
      typeof total !== 'string' ||
      !/^\d{1,256}(?:\.\d{1,9})?$/.test(total)
    )
      throw new Error('Invalid snapshot.');
    if (trigger !== undefined && !snapshotTriggers.includes(trigger as Snapshot['trigger'] & string)) throw new Error('Invalid snapshot trigger.');
    return { at, currency, total, ...(trigger === undefined ? {} : { trigger: trigger as Snapshot['trigger'] }) };
  });
}

interface StoredAssetV1 extends Omit<Asset, 'value' | 'quantity'> {
  value: string;
  quantity: string;
}

interface VaultPayloadV1 {
  schemaVersion: 1;
  assets: StoredAssetV1[];
  customAssetTypes?: CustomAssetType[];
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

function identifier<T extends string>(value: unknown, builtins: readonly T[], path: string): T | `${typeof customIdentifierPrefix}:${string}` {
  const id = text(value, path);
  const prefix = `${customIdentifierPrefix}:` as const;
  if (id.startsWith(prefix) && id.slice(prefix.length).trim().length > 0) {
    return id as `${typeof customIdentifierPrefix}:${string}`;
  }
  if (builtins.includes(id as T)) {
    return id as T;
  }
  throw new Error(`${path}: unsupported identifier or empty custom suffix.`);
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
    type: identifier(source.type, Object.values(assetTypes), `${path}.type`),
    value: integer(source.value, `${path}.value`),
    currency: identifier(source.currency, [...Object.values(currencies), ...builtinCryptocurrencies], `${path}.currency`),
    currencyScale: scale(source.currencyScale, TaprootLimitsV1.minCurrencyScale, TaprootLimitsV1.maxCurrencyScale, `${path}.currencyScale`),
    quantity: integer(source.quantity, `${path}.quantity`),
    quantityScale: scale(source.quantityScale, TaprootLimitsV1.minQuantityScale, TaprootLimitsV1.maxQuantityScale, `${path}.quantityScale`),
    unitType: identifier(source.unitType, Object.values(units), `${path}.unitType`),
    symbol: text(source.symbol, `${path}.symbol`),
    note: text(source.note, `${path}.note`),
  };

  if (Object.hasOwn(source, 'institution')) asset.institution = decodeInstitution(source.institution);
  if (Object.hasOwn(source, 'accountName')) asset.accountName = text(source.accountName, `${path}.accountName`);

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

export function decodeVaultDocument(json: string): {
  assets: Asset[];
  customAssetTypes: CustomAssetType[];
  snapshots: Snapshot[];
  customInstitutions?: Institution[];
  catalogs?: VaultCatalogs;
} {
  const parsed: unknown = JSON.parse(json);
  const payload = record(parsed, 'vault');
  if (payload.schemaVersion !== 1) {
    throw new Error('schemaVersion: unsupported vault payload version.');
  }
  if (!Array.isArray(payload.assets)) {
    throw new Error('assets: expected an array.');
  }
  const customAssetTypes: CustomAssetType[] = [];
  if (Object.hasOwn(payload, 'customAssetTypes')) {
    if (!Array.isArray(payload.customAssetTypes)) throw new Error('customAssetTypes: expected an array.');
    const ids = new Set<string>();
    for (const item of payload.customAssetTypes) {
      const source = record(item, 'customAssetTypes');
      const id = identifier(source.id, [], 'customAssetTypes.id');
      if (ids.has(id.toLowerCase())) throw new Error('Duplicate custom asset type ID.');
      ids.add(id.toLowerCase());
      const group = text(source.displayGroupRawValue, 'customAssetTypes.displayGroupRawValue');
      if (!assetTypeGroups.includes(group as CustomAssetType['displayGroupRawValue'])) throw new Error('Invalid asset type group.');
      const displayName = text(source.displayName, 'customAssetTypes.displayName');
      if (!displayName.trim()) throw new Error('Asset type name is required.');
      customAssetTypes.push({
        id,
        displayGroupRawValue: group as CustomAssetType['displayGroupRawValue'],
        displayName,
        displayDescription: text(source.displayDescription, 'customAssetTypes.displayDescription'),
        defaultUnitType: identifier(source.defaultUnitType ?? 'unit', Object.values(units), 'customAssetTypes.defaultUnitType'),
      });
    }
  }
  return {
    ...(payload.customInstitutions === undefined ? {} : { customInstitutions: decodeInstitutions(payload.customInstitutions) }),
    ...(payload.catalogs === undefined ? {} : { catalogs: decodeCatalogs(payload.catalogs) }),
    assets: decodeAssets(payload.assets),
    snapshots: decodeSnapshots(payload.snapshots),
    customAssetTypes,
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
  const stored = assets.map((asset, index): StoredAssetV1 => {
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
  const payload: VaultPayloadV1 = {
    schemaVersion: 1,
    ...(catalogs ? { catalogs: decodeCatalogs(catalogs) } : {}),
    ...(customInstitutions ? { customInstitutions: decodeInstitutions(customInstitutions) } : {}),
    ...(snapshots.length ? { snapshots: decodeSnapshots(snapshots) } : {}),
    assets: validated.map((asset) => ({ ...asset, value: asset.value.toString(), quantity: asset.quantity.toString() })),
  };
  if (customAssetTypes.length) payload.customAssetTypes = [...customAssetTypes];
  const json = JSON.stringify(payload);
  const document = decodeVaultDocument(json);
  return customAssetTypes.length ? JSON.stringify({ ...payload, customAssetTypes: document.customAssetTypes }) : json;
}
