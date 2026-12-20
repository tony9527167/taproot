import { validateMetadataDisplayName } from './metadataDisplayName';
import { indexCatalogEntries } from './catalogEntries';
import records from '../../metadata/fiat-currencies.json';
import type { BuiltinAssetCurrency } from './catalogTypes.generated';

const MAX_MINOR_UNIT = 9;

export function validateCurrencyCatalog(value: unknown): void {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length === 0) {
    throw new Error('Expected currency catalog object.');
  }

  for (const [code, item] of Object.entries(value)) {
    if (!/^[A-Z0-9]{1,10}$/.test(code) || !item || typeof item !== 'object' || Array.isArray(item)) {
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

export const fiatCurrencyCatalog: Record<BuiltinAssetCurrency, (typeof records)[number]> = indexCatalogEntries(records, 'code');
validateCurrencyCatalog(fiatCurrencyCatalog);

export type { BuiltinAssetCurrency } from './catalogTypes.generated';
