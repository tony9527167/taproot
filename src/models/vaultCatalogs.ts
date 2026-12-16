import { validateCustomRates, type CustomExchangeRates } from '../finance/customExchangeRates';
import { decodeCryptocurrencies, type CustomCryptocurrency } from './cryptocurrency';
import type { CustomUnitType } from './customUnitType';
import { decodeInstitutions, type Institution } from './institution';
import { decodeAssetTypes, type CustomAssetType } from './customAssetType';
import { assetTypeGroups } from './customAssetType';

function decodeUnitTypes(value: unknown): CustomUnitType[] {
  if (!Array.isArray(value)) {
    throw new Error('Expected custom units array.');
  }

  const ids = new Set<string>();

  return value.map((item): CustomUnitType => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Invalid custom unit.');
    }

    const { id, displayName, displayDescription, displayGroupRawValue } = item;
    if (typeof id !== 'string' || !id.startsWith('custom:') || !id.slice(7).trim() || ids.has(id.toLowerCase())) {
      throw new Error('Invalid or duplicate unit ID.');
    }

    if (typeof displayName !== 'string' || !displayName.trim() || typeof displayDescription !== 'string' || !assetTypeGroups.includes(displayGroupRawValue)) {
      throw new Error('Invalid unit metadata.');
    }

    ids.add(id.toLowerCase());

    return { id: id as CustomUnitType['id'], displayName, displayDescription, displayGroupRawValue };
  });
}

// All user-defined metadata stored in the web vault.
export interface VaultMetadata {
  assetTypes: CustomAssetType[];
  institutions: Institution[];
  unitTypes: CustomUnitType[];
  cryptocurrencies: CustomCryptocurrency[];
  exchangeRates: CustomExchangeRates;
}

export type VaultCatalogs = Partial<Pick<VaultMetadata, 'unitTypes' | 'cryptocurrencies' | 'exchangeRates'>>;

export function decodeMetadata(value: unknown): VaultMetadata {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid vault metadata.');
  }

  const source = value as Record<string, unknown>;

  return {
    assetTypes: decodeAssetTypes(source.assetTypes),
    institutions: decodeInstitutions(source.institutions),
    unitTypes: decodeUnitTypes(source.unitTypes),
    cryptocurrencies: decodeCryptocurrencies(source.cryptocurrencies),
    exchangeRates: validateCustomRates(source.exchangeRates),
  };
}
