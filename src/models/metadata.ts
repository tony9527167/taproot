import type { Language } from '@/i18n/i18n';
import { mergeInstitutions } from '@/onlineMetadata/merge';
import type { AssetCurrency } from './assetCurrency';
import { builtinAssetTypes, builtinAssetUnits, builtinUnitTypeMetadata, customUnitTypeMetadata, type UnitTypeMetadata } from './assetMetadata';
import type { AssetType } from './assetType';
import type { AssetUnitType } from './assetUnitType';
import { builtinCryptocurrencies, type CustomCryptocurrency } from './cryptocurrency';
import { builtinCurrencies } from './currency';
import type { CustomAssetType } from './customAssetType';
import type { CustomUnitType } from './customUnitType';
import type { CustomFiatCurrency } from './fiatCurrency';
import type { Institution } from './institution';
import { institutionCatalog, localizedInstitutionCatalog } from './institutionCatalog';
import { defaultInstitutionId, isCustomInstitutionIdentifier } from './institutionIdentifier';

// Local catalogs contain full built-in records; application lists combine
// those records or their stable identifiers with the vault's custom entries.
export const defaultInstitution: Institution = { id: defaultInstitutionId, regionCode: 'ZZ', displayName: 'default' };
export const builtinInstitutions: readonly Institution[] = [...institutionCatalog, defaultInstitution];

export function assetTypes(customAssetTypes: readonly CustomAssetType[] = []): AssetType[] {
  return [...builtinAssetTypes, ...customAssetTypes.map((item) => item.id)];
}

export function assetUnits(customUnits: readonly CustomUnitType[] = []): AssetUnitType[] {
  return [...builtinAssetUnits, ...customUnits.map((item) => item.id)];
}

export function unitTypeMetadata(language: Language, customUnits: readonly CustomUnitType[] = []): UnitTypeMetadata[] {
  return [...customUnits.map(customUnitTypeMetadata), ...builtinAssetUnits.map((id) => builtinUnitTypeMetadata(id, language))];
}

export function institutions(
  customInstitutions: readonly Institution[] = [],
  onlineInstitutions: readonly Institution[] = [],
  language: string = 'en'
): Institution[] {
  const custom = customInstitutions.filter((item) => isCustomInstitutionIdentifier(item.id));
  const online = onlineInstitutions.filter((item) => isCustomInstitutionIdentifier(item.id));
  return [...mergeInstitutions(custom, online), ...localizedInstitutionCatalog(language), defaultInstitution];
}

export function cryptocurrencies(customCryptocurrencies: readonly CustomCryptocurrency[] = []): AssetCurrency[] {
  return [...builtinCryptocurrencies, ...customCryptocurrencies.map((item) => item.code)];
}

export function fiatCurrencies(customFiatCurrencies: readonly CustomFiatCurrency[] = []): AssetCurrency[] {
  return [...builtinCurrencies, ...customFiatCurrencies.map((item) => item.code)];
}

export function currencies(
  customFiatCurrencies: readonly CustomFiatCurrency[] = [],
  customCryptocurrencies: readonly CustomCryptocurrency[] = []
): AssetCurrency[] {
  return [...fiatCurrencies(customFiatCurrencies), ...cryptocurrencies(customCryptocurrencies)];
}
