import type { AssetTypeGroup } from './customAssetType';

// Custom units use namespaced IDs and a display group for metadata settings.
export interface CustomUnitType {
  id: `custom:${string}`;
  displayName: string;
  displayDescription: string;
  displayGroupRawValue: AssetTypeGroup;
}
