import { customIdentifierPrefix } from './customType';

// Count.
export const AssetUnitTypeUnit = 'unit';
export const AssetUnitTypeShare = 'share';

// Mass.
export const AssetUnitTypeGram = 'gram';

// Area.
export const AssetUnitTypePing = 'ping';
export const AssetUnitTypeSqFoot = 'sqFoot';
export const AssetUnitTypeSqMeter = 'sqMeter';
export const AssetUnitTypeAcre = 'acre';
export const AssetUnitTypeHectare = 'hectare';

// Ratio.
export const AssetUnitTypePercent = 'percent';

// Other.
export const AssetUnitTypeOther = 'other';

export type BuiltinAssetUnitType =
  | typeof AssetUnitTypeUnit
  | typeof AssetUnitTypeShare
  | typeof AssetUnitTypeGram
  | typeof AssetUnitTypePing
  | typeof AssetUnitTypeSqFoot
  | typeof AssetUnitTypeSqMeter
  | typeof AssetUnitTypeAcre
  | typeof AssetUnitTypeHectare
  | typeof AssetUnitTypePercent
  | typeof AssetUnitTypeOther;

export type AssetUnitType = BuiltinAssetUnitType | `${typeof customIdentifierPrefix}:${string}`;
