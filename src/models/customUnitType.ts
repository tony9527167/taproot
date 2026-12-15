import { validateCustomRates, type CustomExchangeRates } from '../finance/customExchangeRates';
import { decodeCryptocurrencies, type CustomCryptocurrency } from './cryptocurrency';
import { assetTypeGroups, type AssetTypeGroup } from './customAssetType';

// Source contract: Taproot iOS Models/CustomUnitType.swift.
export interface CustomUnitType {
  id: `custom:${string}`;
  displayName: string;
  displayDescription: string;
  displayGroupRawValue: AssetTypeGroup;
}

export interface VaultCatalogs {
  exchangeRates?: CustomExchangeRates;
  unitTypes?: CustomUnitType[];
  cryptocurrencies?: CustomCryptocurrency[];
}

export function decodeCatalogs(value: unknown): VaultCatalogs {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid metadata catalogs.');
  const source = value as Record<string, unknown>;
  const exchangeRates = source.exchangeRates === undefined ? {} : { exchangeRates: validateCustomRates(source.exchangeRates) };
  const cryptocurrencies = source.cryptocurrencies === undefined ? {} : { cryptocurrencies: decodeCryptocurrencies(source.cryptocurrencies) };
  if (source.unitTypes === undefined) return { ...cryptocurrencies, ...exchangeRates };
  if (!Array.isArray(source.unitTypes)) throw new Error('Expected custom units array.');
  const ids = new Set<string>();
  const unitTypes = source.unitTypes.map((item): CustomUnitType => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Invalid custom unit.');
    const { id, displayName, displayDescription, displayGroupRawValue } = item;
    if (typeof id !== 'string' || !id.startsWith('custom:') || !id.slice(7).trim() || ids.has(id.toLowerCase()))
      throw new Error('Invalid or duplicate unit ID.');
    if (typeof displayName !== 'string' || !displayName.trim() || typeof displayDescription !== 'string' || !assetTypeGroups.includes(displayGroupRawValue))
      throw new Error('Invalid unit metadata.');
    ids.add(id.toLowerCase());
    return { id: id as CustomUnitType['id'], displayName, displayDescription, displayGroupRawValue };
  });
  return { unitTypes, ...cryptocurrencies, ...exchangeRates };
}
