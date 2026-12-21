import { assetUnitTypeCatalog } from './assetUnitTypeCatalog';
import { createMetadataIdentifier, isMetadataIdentifier } from './metadataIdentifier';

const builtinIds = Object.keys(assetUnitTypeCatalog).map((id) => id.toUpperCase());

export function isCustomUnitTypeIdentifier(value: unknown): value is string {
  return isMetadataIdentifier(value) && !builtinIds.includes(value);
}

export function createUnitTypeIdentifier(existingIds: readonly string[]): string {
  return createMetadataIdentifier('U', [...builtinIds, ...existingIds]);
}
