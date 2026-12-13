import type { AssetUnitType } from './assetUnitType';
import type { Asset } from './asset';

export const assetTypeGroups = ['liquid', 'market', 'tangible', 'other'] as const;
export type AssetTypeGroup = (typeof assetTypeGroups)[number];

// Fields mirror CustomAssetType in Taproot iOS; defaultUnitType is a web extension.
export interface CustomAssetType {
  id: `custom:${string}`;
  displayGroupRawValue: AssetTypeGroup;
  displayName: string;
  displayDescription: string;
  defaultUnitType: AssetUnitType;
}

export function assertUnusedAssetTypes(assets: readonly Asset[], previous: readonly CustomAssetType[], next: readonly CustomAssetType[]): void {
  for (const type of previous) {
    if (!next.some((item) => item.id === type.id) && assets.some((asset) => asset.type === type.id)) {
      throw new Error('Cannot delete an asset type used by existing assets.');
    }
  }
}
