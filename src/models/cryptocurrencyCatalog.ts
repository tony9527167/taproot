import { validateMetadataDisplayName } from './metadataDisplayName';
import { indexCatalogEntries } from './catalogEntries';
import records from '../../metadata/cryptocurrencies.json';
import type { BuiltinCryptocurrency } from './catalogTypes.generated';

const MAX_DECIMALS = 18;

export function validateCryptoCatalog(value: unknown): void {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length === 0) {
    throw new Error('Expected cryptocurrency catalog object.');
  }

  const entries: [string, unknown][] = Object.entries(value);

  for (const [code, item] of entries) {
    if (!/^[A-Z0-9]{1,10}$/.test(code) || !item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Invalid cryptocurrency entry.');
    }

    if (!('displayName' in item)) {
      throw new Error('Invalid cryptocurrency metadata.');
    }

    validateMetadataDisplayName(item.displayName);

    if (!('decimals' in item) || typeof item.decimals !== 'number' || !Number.isInteger(item.decimals) || item.decimals < 0 || item.decimals > MAX_DECIMALS) {
      throw new Error('Invalid cryptocurrency precision.');
    }
  }
}

const indexedRecords = indexCatalogEntries(records, 'code');
validateCryptoCatalog(indexedRecords);

export const cryptocurrencyCatalog = indexedRecords as Record<BuiltinCryptocurrency, (typeof records)[number]>;
export type { BuiltinCryptocurrency } from './catalogTypes.generated';
