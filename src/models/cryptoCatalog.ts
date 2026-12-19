import { validateMetadataDisplayName } from './metadataDisplayName';
import { indexCatalogEntries } from './catalogEntries';
import records from '../../scripts/data/cryptocurrencies.json';

const MAX_MINOR_UNIT = 18;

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

    if (
      !('minorUnit' in item) ||
      typeof item.minorUnit !== 'number' ||
      !Number.isInteger(item.minorUnit) ||
      item.minorUnit < 0 ||
      item.minorUnit > MAX_MINOR_UNIT
    ) {
      throw new Error('Invalid cryptocurrency precision.');
    }

    if (!('rate' in item) || typeof item.rate !== 'string' || !/^\d+(?:\.\d+)?$/.test(item.rate) || !/[1-9]/.test(item.rate)) {
      throw new Error('Invalid cryptocurrency rate.');
    }
  }
}

const indexedRecords = indexCatalogEntries(records, 'code');
validateCryptoCatalog(indexedRecords);

export const cryptoCatalog = indexedRecords;
export type BuiltinCryptocurrency = keyof typeof cryptoCatalog;
