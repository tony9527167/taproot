import { indexCatalogEntries } from './catalogEntries';
import groups from '../../metadata/asset-groups.json';
import type { BuiltinAssetGroup } from './catalogTypes.generated';

export const assetGroupCatalog = indexCatalogEntries(groups, 'id') as Record<BuiltinAssetGroup, (typeof groups)[number]>;
export type { BuiltinAssetGroup } from './catalogTypes.generated';
