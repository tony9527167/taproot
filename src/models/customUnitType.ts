import { assetTypeGroups, type AssetTypeGroup } from './customAssetType';
import { isCustomIdentifier } from './customType';
import { validateMetadataDisplayName } from './metadataDisplayName';

// Custom units use namespaced IDs and a display group for metadata settings.
export interface CustomUnitType {
  id: `_:${string}`;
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
    if (!isCustomIdentifier(id) || ids.has(id.toLowerCase())) {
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
      throw new Error('Invalid custom unit.');
    }

    const source = item as Record<string, unknown>;
    const { id, displayName } = source;
    const group = assetTypeGroups.find((group) => group === (source.group ?? 'other'));

    if (!isCustomIdentifier(id) || ids.has(id.toLowerCase())) {
      throw new Error('Invalid or duplicate unit ID.');
    }

    if (!group) {
      throw new Error('Invalid unit metadata.');
    }

    validateMetadataDisplayName(displayName);
    ids.add(id.toLowerCase());

    return { id, displayName: displayName.en, displayDescription: '', displayGroupRawValue: group };
  });
}
