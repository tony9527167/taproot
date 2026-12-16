import type { AssetTypeGroup } from './customAssetType';

// Source contract: Taproot iOS Models/CustomUnitType.swift.
export interface CustomUnitType {
  id: `custom:${string}`;
  displayName: string;
  displayDescription: string;
  displayGroupRawValue: AssetTypeGroup;
}
