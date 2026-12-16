import { builtinAssetUnits } from './assetMetadata';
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

export function decodeAssetTypes(value: unknown): CustomAssetType[] {
  if (!Array.isArray(value)) throw new Error('Expected custom asset types array.');

  const ids = new Set<string>();

  return value.map((item): CustomAssetType => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Invalid custom asset type.');

    const { id, displayGroupRawValue, displayName, displayDescription, defaultUnitType } = item;
    const group = assetTypeGroups.find((group) => group === displayGroupRawValue);

    if (typeof id !== 'string' || !id.startsWith('custom:') || !id.slice(7).trim() || ids.has(id.toLowerCase()))
      throw new Error('Invalid or duplicate custom asset type ID.');

    if (!group || typeof displayName !== 'string' || !displayName.trim() || typeof displayDescription !== 'string')
      throw new Error('Invalid custom asset type metadata.');

    const unit = builtinAssetUnits.find((unit) => unit === defaultUnitType);
    if (!unit && (typeof defaultUnitType !== 'string' || !defaultUnitType.startsWith('custom:') || !defaultUnitType.slice(7).trim()))
      throw new Error('Invalid default asset unit.');

    ids.add(id.toLowerCase());

    return {
      id: id as CustomAssetType['id'],
      displayGroupRawValue: group,
      displayName,
      displayDescription,
      defaultUnitType: unit ?? (defaultUnitType as `custom:${string}`),
    };
  });
}
