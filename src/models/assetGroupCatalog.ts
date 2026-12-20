import { indexCatalogEntries } from './catalogEntries';
import groups from '../../metadata/asset-groups.json';
import type { BuiltinAssetTypeGroup } from './catalogTypes.generated';

export const assetGroupCatalog = indexCatalogEntries(groups, 'id') as Record<BuiltinAssetTypeGroup, (typeof groups)[number]>;
export type { BuiltinAssetTypeGroup } from './catalogTypes.generated';
