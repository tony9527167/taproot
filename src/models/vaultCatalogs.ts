import { decodeFiatCurrencies, type CustomFiatCurrency } from './fiatCurrency';
import { validateCustomRates, type CustomExchangeRates } from '../finance/customExchangeRates';
import { decodeCryptocurrencies, type CustomCryptocurrency } from './cryptocurrency';
import { decodeUnitTypes, type CustomUnitType } from './customUnitType';
import { decodeInstitutions, type Institution } from './institution';
import { decodeAssetTypes, type CustomAssetType } from './customAssetType';

// All user-defined metadata stored in the web vault.
export interface VaultMetadata {
  assetTypes: CustomAssetType[];
  institutions: Institution[];
  unitTypes: CustomUnitType[];
  fiatCurrencies?: CustomFiatCurrency[];
  cryptocurrencies: CustomCryptocurrency[];
  exchangeRates: CustomExchangeRates;
}

export type VaultCatalogs = Partial<Pick<VaultMetadata, 'unitTypes' | 'fiatCurrencies' | 'cryptocurrencies' | 'exchangeRates'>>;

export function decodeMetadata(value: unknown): VaultMetadata {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid vault metadata.');
  }

  const source = value as Record<string, unknown>;

  return {
    assetTypes: decodeAssetTypes(source.assetTypes),
    institutions: decodeInstitutions(source.institutions),
    unitTypes: decodeUnitTypes(source.unitTypes),
    ...(source.fiatCurrencies === undefined ? {} : { fiatCurrencies: decodeFiatCurrencies(source.fiatCurrencies) }),
    cryptocurrencies: decodeCryptocurrencies(source.cryptocurrencies),
    exchangeRates: validateCustomRates(source.exchangeRates),
  };
}
