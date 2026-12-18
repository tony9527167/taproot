import type { customIdentifierPrefix } from './customType';

// Liquid
export const AssetTypeCash = 'cash';
export const AssetTypeBankAccount = 'bankAccount';

// Market
export const AssetTypeSecurities = 'securities';
export const AssetTypeCrypto = 'crypto';

// Tangible
export const AssetTypeRealEstate = 'realEstate';
export const AssetTypeVehicles = 'vehicles';
export const AssetTypeElectronics = 'electronics';
export const AssetTypePreciousMetalsAndJewelry = 'preciousMetalsAndJewelry';
export const AssetTypeCollectibles = 'collectibles';

// Catch-all
export const AssetTypeOther = 'other';

export type BuiltinAssetType =
  | typeof AssetTypeCash
  | typeof AssetTypeBankAccount
  | typeof AssetTypeSecurities
  | typeof AssetTypeCrypto
  | typeof AssetTypeRealEstate
  | typeof AssetTypeVehicles
  | typeof AssetTypeElectronics
  | typeof AssetTypePreciousMetalsAndJewelry
  | typeof AssetTypeCollectibles
  | typeof AssetTypeOther;

export type AssetType = BuiltinAssetType | `${typeof customIdentifierPrefix}:${string}`;
