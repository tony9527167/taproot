import units from '../../metadata/unit-types.json';
import { assetGroupCatalog } from './assetGroupCatalog';
import { indexCatalogEntries } from './catalogEntries';
import type { BuiltinAssetUnitType } from './catalogTypes.generated';

const indexedUnits = indexCatalogEntries(units, 'id');

for (const unit of Object.values(indexedUnits)) {
  if (!Object.hasOwn(assetGroupCatalog, unit.group)) {
    throw new Error(`Invalid unit group: ${unit.group}`);
  }
}

export const assetUnitTypeCatalog = indexedUnits as Record<BuiltinAssetUnitType, (typeof units)[number]>;

export type { BuiltinAssetUnitType } from './catalogTypes.generated';
