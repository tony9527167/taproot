import { assetTypeGroups, type AssetTypeGroup } from './customAssetType';
import { validateMetadataDisplayName } from './metadataDisplayName';
import { isCustomUnitTypeIdentifier } from './unitTypeIdentifier';

// Custom units keep stable IDs and a display group for metadata settings.
export interface CustomUnitType {
  id: string;
  displayName: string;
  description: string;
  group: AssetTypeGroup;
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

    const { id, displayName } = item;
    const description = Object.hasOwn(item, 'description') ? item.description : item.displayDescription;
    const group = Object.hasOwn(item, 'group') ? item.group : item.displayGroupRawValue;
    if (!isCustomUnitTypeIdentifier(id) || ids.has(id.toLowerCase())) {
      throw new Error('Invalid or duplicate unit ID.');
    }

    if (typeof displayName !== 'string' || !displayName.trim() || typeof description !== 'string' || !assetTypeGroups.includes(group)) {
      throw new Error('Invalid unit metadata.');
    }

    ids.add(id.toLowerCase());

    return { id: id as CustomUnitType['id'], displayName, description, group };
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

    const description = source.description === undefined ? '' : source.description;
    if (typeof description !== 'string') {
      throw new Error('Invalid unit type description.');
    }
    validateMetadataDisplayName(displayName);
    ids.add(id.toLowerCase());

    return { id, displayName: displayName.en, description, group };
  });
}
