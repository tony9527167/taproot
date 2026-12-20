import type { customIdentifierPrefix } from './customType';
import type { BuiltinAssetUnitType } from './assetUnitTypeCatalog';

export type { BuiltinAssetUnitType } from './assetUnitTypeCatalog';
export type AssetUnitType = BuiltinAssetUnitType | `${typeof customIdentifierPrefix}:${string}`;
