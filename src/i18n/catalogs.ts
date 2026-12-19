import { indexCatalogEntries } from '../models/catalogEntries';
import assetTypesEntries from '../../metadata/asset-types.json';
import unitTypesEntries from '../../metadata/unit-types.json';
import groupsEntries from '../../metadata/asset-groups.json';

export const assetTypes = indexCatalogEntries(assetTypesEntries, 'id');
export const unitTypes = indexCatalogEntries(unitTypesEntries, 'id');
export const groups = indexCatalogEntries(groupsEntries, 'id');
