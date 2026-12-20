import type { CustomFiatCurrency } from '../models/fiatCurrency';
import type { CustomCryptocurrency } from '../models/cryptocurrency';
import type { CustomAssetType } from '../models/customAssetType';
import type { CustomUnitType } from '../models/customUnitType';
import { institutionKey, type Institution } from '../models/institution';
import type { Asset } from '../models/asset';
import type { VaultCatalogs } from '../models/vaultCatalogs';

export function mergeCryptocurrencies(custom: readonly CustomCryptocurrency[] = [], online: readonly CustomCryptocurrency[] = []): CustomCryptocurrency[] {
  const codes = new Set(custom.map((item) => item.code));
  return [...custom, ...online.filter((item) => !codes.has(item.code))];
}

export function mergeFiatCurrencies(custom: readonly CustomFiatCurrency[] = [], online: readonly CustomFiatCurrency[] = []): CustomFiatCurrency[] {
  const codes = new Set(custom.map((item) => item.code));
  return [...custom, ...online.filter((item) => !codes.has(item.code))];
}

export function mergeAssetTypes(custom: readonly CustomAssetType[] = [], online: readonly CustomAssetType[] = []): CustomAssetType[] {
  const ids = new Set(custom.map((item) => item.id));
  return [...custom, ...online.filter((item) => !ids.has(item.id))];
}

export function mergeUnitTypes(custom: readonly CustomUnitType[] = [], online: readonly CustomUnitType[] = []): CustomUnitType[] {
  const ids = new Set(custom.map((item) => item.id));
  return [...custom, ...online.filter((item) => !ids.has(item.id))];
}

export function mergeInstitutions(custom: readonly Institution[] = [], online: readonly Institution[] = []): Institution[] {
  const keys = new Set(custom.map(institutionKey));
  return [...custom, ...online.filter((item) => !keys.has(institutionKey(item)))];
}

export function retainReferencedCryptocurrencies(
  assets: readonly Pick<Asset, 'currency'>[],
  catalogs: VaultCatalogs,
  online: readonly CustomCryptocurrency[] = []
): VaultCatalogs {
  const referenced = new Set(assets.map((asset) => asset.currency));
  // Pin definitions used by assets, but leave live quotes in the online cache.
  const definitions = online.filter((item) => referenced.has(item.code)).map(({ code, displayName, decimals }) => ({ code, displayName, decimals }));
  return { ...catalogs, cryptocurrencies: mergeCryptocurrencies(catalogs.cryptocurrencies, definitions) };
}
