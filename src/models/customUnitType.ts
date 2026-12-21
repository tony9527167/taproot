import { assetTypeGroups, type AssetTypeGroup } from './customAssetType';
import { validateMetadataDisplayName } from './metadataDisplayName';
import { isCustomUnitTypeIdentifier } from './unitTypeIdentifier';

// Custom units keep stable IDs and a display group for metadata settings.
export interface CustomUnitType {
  id: string;
  displayName: string;
  displayDescription: string;
  displayGroupRawValue: AssetTypeGroup;
}

export function decodeUnitTypes(value: unknown): CustomUnitType[] {
  if (!Array.isArray(value)) {
    throw new Error('Expected custom units array.');
  }

  const ids = new Set<string>();

  return value.map((item): CustomUnitType => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Invalid custom unit.');
    }

    const { id, displayName, displayDescription, displayGroupRawValue } = item;
    if (!isCustomUnitTypeIdentifier(id) || ids.has(id.toLowerCase())) {
      throw new Error('Invalid or duplicate unit ID.');
    }

    if (typeof displayName !== 'string' || !displayName.trim() || typeof displayDescription !== 'string' || !assetTypeGroups.includes(displayGroupRawValue)) {
      throw new Error('Invalid unit metadata.');
    }

    ids.add(id.toLowerCase());

    return { id: id as CustomUnitType['id'], displayName, displayDescription, displayGroupRawValue };
  });
}

export function decodeOnlineUnitTypes(value: unknown): CustomUnitType[] {
  if (!Array.isArray(value)) {
    throw new Error('Expected custom units array.');
  }

  const ids = new Set<string>();

  return value.map((item): CustomUnitType => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Invalid custom unit type.');
    }

    const source = item as Record<string, unknown>;
    const { id, displayName } = source;
    const group = assetTypeGroups.find((group) => group === (source.group ?? 'other'));

    if (!isCustomUnitTypeIdentifier(id) || ids.has(id.toLowerCase())) {
      throw new Error('Invalid or duplicate unit type ID.');
    }

    if (!group) {
      throw new Error('Invalid unit type metadata.');
    }

    validateMetadataDisplayName(displayName);
    ids.add(id.toLowerCase());

    return { id, displayName: displayName.en, displayDescription: '', displayGroupRawValue: group };
  });
}
