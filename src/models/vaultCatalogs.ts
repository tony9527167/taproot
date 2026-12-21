import { validateCustomRates, type CustomExchangeRates } from '@/finance/customExchangeRates';
import { decodeCryptocurrencies, type CustomCryptocurrency } from './cryptocurrency';
import { decodeAssetTypes, type CustomAssetType } from './customAssetType';
import { decodeUnitTypes, type CustomUnitType } from './customUnitType';
import { decodeFiatCurrencies, type CustomFiatCurrency } from './fiatCurrency';
import { decodeInstitutions, type Institution } from './institution';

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

  const fiatCurrencies = source.fiatCurrencies === undefined ? [] : decodeFiatCurrencies(source.fiatCurrencies);
  const cryptocurrencies = decodeCryptocurrencies(source.cryptocurrencies);
  const codes = [...fiatCurrencies, ...cryptocurrencies].map((currency) => currency.code);
  if (new Set(codes).size !== codes.length) {
    throw new Error('Duplicate currency code across fiat and cryptocurrency metadata.');
  }

  return {
    assetTypes: decodeAssetTypes(source.assetTypes),
    institutions: decodeInstitutions(source.institutions),
    unitTypes: decodeUnitTypes(source.unitTypes),
    ...(source.fiatCurrencies === undefined ? {} : { fiatCurrencies }),
    cryptocurrencies,
    exchangeRates: validateCustomRates(source.exchangeRates),
  };
}
