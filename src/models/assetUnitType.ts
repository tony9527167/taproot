import type { BuiltinAssetUnitType } from './assetUnitTypeCatalog';
import type { customIdentifierPrefix } from './customType';

export type { BuiltinAssetUnitType } from './assetUnitTypeCatalog';
export type AssetUnitType = BuiltinAssetUnitType | `${typeof customIdentifierPrefix}:${string}`;
