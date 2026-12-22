import types from '../../metadata/asset-types.json';
import { assetGroupCatalog } from './assetGroupCatalog';
import { assetUnitTypeCatalog } from './assetUnitTypeCatalog';
import { indexCatalogEntries } from './catalogEntries';
import type { BuiltinAssetType } from './catalogTypes.generated';

const indexedTypes = indexCatalogEntries(types, 'id');

for (const type of Object.values(indexedTypes)) {
  if (!Object.hasOwn(assetGroupCatalog, type.group) || !Object.hasOwn(assetUnitTypeCatalog, type.unit)) {
    throw new Error(`Invalid asset type metadata: ${type.id}`);
  }
}

export const assetTypeCatalog = indexedTypes as Record<BuiltinAssetType, (typeof types)[number]>;

export type { BuiltinAssetType } from './catalogTypes.generated';
