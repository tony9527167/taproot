import { validateMetadataDisplayName } from './metadataDisplayName';
import { indexCatalogEntries } from './catalogEntries';
import records from '../../metadata/fiat-currencies.json';
import * as currencies from './assetCurrency';
import type { BuiltinAssetCurrency } from './assetCurrency';

const MAX_MINOR_UNIT = 9;

export function validateCurrencyCatalog(value: unknown): void {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected currency catalog object.');
  }

  const codes = Object.values(currencies);
  if (Object.keys(value).length !== codes.length || codes.some((code) => !Object.hasOwn(value, code))) {
    throw new Error('Currency catalog must contain exactly the built-in currency codes.');
  }

  const entries: unknown[] = Object.values(value);

  for (const item of entries) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Invalid currency metadata.');
    }

    if (
      !('minorUnit' in item) ||
      typeof item.minorUnit !== 'number' ||
      !Number.isInteger(item.minorUnit) ||
      item.minorUnit < 0 ||
      item.minorUnit > MAX_MINOR_UNIT
    ) {
      throw new Error('Invalid currency precision.');
    }

    if (!('displayName' in item)) {
      throw new Error('Invalid currency names.');
    }

    validateMetadataDisplayName(item.displayName);
  }
}

const indexedRecords = indexCatalogEntries(records, 'code');
validateCurrencyCatalog(indexedRecords);

export const fiatCurrencyCatalog = indexedRecords as Record<BuiltinAssetCurrency, (typeof records)[number]>;
