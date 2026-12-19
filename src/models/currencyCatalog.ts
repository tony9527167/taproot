import { validateMetadataDisplayName } from './metadataDisplayName';
import { indexCatalogEntries } from './catalogEntries';
import records from '../../scripts/data/currencies.json';
import * as currencies from './assetCurrency';
import type { BuiltinAssetCurrency } from './assetCurrency';

const MAX_CURRENCY_SCALE = 9;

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

    if (!('scale' in item) || typeof item.scale !== 'number' || !Number.isInteger(item.scale) || item.scale < 0 || item.scale > MAX_CURRENCY_SCALE) {
      throw new Error('Invalid currency precision.');
    }

    if (!('displayName' in item)) {
      throw new Error('Invalid currency names.');
    }

    validateMetadataDisplayName(item.displayName);

    if ('aliases' in item && (!Array.isArray(item.aliases) || item.aliases.some((alias: unknown) => typeof alias !== 'string' || !alias.trim()))) {
      throw new Error('Invalid currency aliases.');
    }
  }
}

const indexedRecords = indexCatalogEntries(records, 'code');
validateCurrencyCatalog(indexedRecords);

export const currencyCatalog = indexedRecords as Record<BuiltinAssetCurrency, (typeof records)[number]>;
