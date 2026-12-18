import { builtinAssetTypes, builtinAssetUnits, builtinUnitTypeMetadata, customUnitTypeMetadata, type UnitTypeMetadata } from './assetMetadata';
import { builtinCurrencies } from './currency';
import { builtinCryptocurrencies, type CustomCryptocurrency } from './cryptocurrency';
import { institutionCatalog } from './institutionCatalog';
import type { AssetType } from './assetType';
import type { AssetUnitType } from './assetUnitType';
import type { AssetCurrency } from './assetCurrency';
import type { CustomAssetType } from './customAssetType';
import type { CustomUnitType } from './customUnitType';
import type { Institution } from './institution';
import { mergeInstitutions } from '../onlineMetadata/merge';
import type { Language } from '../i18n';

// Generated catalogs contain full built-in records; application lists combine
// those records or their stable identifiers with the vault's custom entries.
export const defaultInstitution: Institution = { id: 'default', regionCode: 'ZZ', displayName: 'default' };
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

export function institutions(customInstitutions: readonly Institution[] = [], onlineInstitutions: readonly Institution[] = []): Institution[] {
  return mergeInstitutions(mergeInstitutions(customInstitutions, onlineInstitutions), builtinInstitutions);
}

export function cryptocurrencies(customCryptocurrencies: readonly CustomCryptocurrency[] = []): AssetCurrency[] {
  return [...builtinCryptocurrencies, ...customCryptocurrencies.map((item) => item.code)];
}

export function currencies(customCryptocurrencies: readonly CustomCryptocurrency[] = []): AssetCurrency[] {
  return [...builtinCurrencies, ...cryptocurrencies(customCryptocurrencies)];
}
