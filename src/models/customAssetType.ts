import type { Asset } from './asset';
import { assetGroupCatalog } from './assetGroupCatalog';
import { builtinAssetUnits } from './assetMetadata';
import { isCustomAssetTypeIdentifier } from './assetTypeIdentifier';
import type { AssetUnitType } from './assetUnitType';
import { validateMetadataDisplayName } from './metadataDisplayName';
import { isCustomUnitTypeIdentifier } from './unitTypeIdentifier';

export type AssetTypeGroup = keyof typeof assetGroupCatalog;
export const assetTypeGroups = Object.keys(assetGroupCatalog) as AssetTypeGroup[];

// Custom asset types include a default unit for newly created assets.
export interface CustomAssetType {
  id: string;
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
  if (!Array.isArray(value)) {
    throw new Error('Expected custom asset types array.');
  }

  const ids = new Set<string>();

  return value.map((item): CustomAssetType => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Invalid custom asset type.');
    }

    const { id, displayGroupRawValue, displayName, displayDescription, defaultUnitType } = item;
    const group = assetTypeGroups.find((group) => group === displayGroupRawValue);

    if (!isCustomAssetTypeIdentifier(id) || ids.has(id.toLowerCase())) {
      throw new Error('Invalid or duplicate custom asset type ID.');
    }

    if (!group || typeof displayName !== 'string' || !displayName.trim() || typeof displayDescription !== 'string') {
      throw new Error('Invalid custom asset type metadata.');
    }

    const unit = builtinAssetUnits.find((unit) => unit === defaultUnitType);
    if (!unit && !isCustomUnitTypeIdentifier(defaultUnitType)) {
      throw new Error('Invalid default asset unit.');
    }

    ids.add(id.toLowerCase());

    return {
      id: id as CustomAssetType['id'],
      displayGroupRawValue: group,
      displayName,
      displayDescription,
      defaultUnitType: unit ?? (defaultUnitType as AssetUnitType),
    };
  });
}

export function decodeOnlineAssetTypes(value: unknown): CustomAssetType[] {
  if (!Array.isArray(value)) {
    throw new Error('Expected custom asset types array.');
  }

  const ids = new Set<string>();

  return value.map((item): CustomAssetType => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Invalid custom asset type.');
    }

    const source = item as Record<string, unknown>;
    const { id, displayName } = source;
    const group = assetTypeGroups.find((group) => group === (source.group ?? 'other'));

    if (!isCustomAssetTypeIdentifier(id) || ids.has(id.toLowerCase())) {
      throw new Error('Invalid or duplicate custom asset type ID.');
    }

    if (!group) {
      throw new Error('Invalid custom asset type metadata.');
    }

    validateMetadataDisplayName(displayName);
    ids.add(id.toLowerCase());

    return {
      id,
      displayGroupRawValue: group,
      displayName: displayName.en,
      displayDescription: '',
      defaultUnitType: 'unit',
    };
  });
}
