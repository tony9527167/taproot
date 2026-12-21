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
  group: AssetTypeGroup;
  displayName: string;
  description: string;
  unit: AssetUnitType;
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

    const { id, displayName } = item;
    const groupValue = Object.hasOwn(item, 'group') ? item.group : item.displayGroupRawValue;
    const description = Object.hasOwn(item, 'description') ? item.description : item.displayDescription;
    const unitValue = Object.hasOwn(item, 'unit') ? item.unit : item.defaultUnitType;
    const group = assetTypeGroups.find((group) => group === groupValue);

    if (!isCustomAssetTypeIdentifier(id) || ids.has(id.toLowerCase())) {
      throw new Error('Invalid or duplicate custom asset type ID.');
    }

    if (!group || typeof displayName !== 'string' || !displayName.trim() || typeof description !== 'string') {
      throw new Error('Invalid custom asset type metadata.');
    }

    const unit = builtinAssetUnits.find((unit) => unit === unitValue);
    if (!unit && !isCustomUnitTypeIdentifier(unitValue)) {
      throw new Error('Invalid default asset unit.');
    }

    ids.add(id.toLowerCase());

    return {
      id: id as CustomAssetType['id'],
      group,
      displayName,
      description,
      unit: unit ?? (unitValue as AssetUnitType),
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
    const unit = source.unit === undefined ? 'unit' : source.unit;
    const description = source.description === undefined ? '' : source.description;
    if ((!builtinAssetUnits.some((builtin) => builtin === unit) && !isCustomUnitTypeIdentifier(unit)) || typeof description !== 'string') {
      throw new Error('Invalid custom asset type unit or description.');
    }
    ids.add(id.toLowerCase());

    return {
      id,
      group,
      displayName: displayName.en,
      description,
      unit: unit as AssetUnitType,
    };
  });
}
