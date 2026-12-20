import type { customIdentifierPrefix } from './customType';
import type { BuiltinAssetType } from './assetTypeCatalog';

export type { BuiltinAssetType } from './assetTypeCatalog';
export type AssetType = BuiltinAssetType | `${typeof customIdentifierPrefix}:${string}`;
