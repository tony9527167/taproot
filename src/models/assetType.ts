import type { BuiltinAssetType } from './assetTypeCatalog';
import type { customIdentifierPrefix } from './customType';

export type { BuiltinAssetType } from './assetTypeCatalog';
export type AssetType = BuiltinAssetType | `${typeof customIdentifierPrefix}:${string}`;
