import { indexCatalogEntries } from '@/models/catalogEntries';
import groupsEntries from '../../metadata/asset-groups.json';
import assetTypesEntries from '../../metadata/asset-types.json';
import unitTypesEntries from '../../metadata/unit-types.json';

export const assetTypes = indexCatalogEntries(assetTypesEntries, 'id');
export const unitTypes = indexCatalogEntries(unitTypesEntries, 'id');
export const groups = indexCatalogEntries(groupsEntries, 'id');
