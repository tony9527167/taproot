import { assetTypeCatalog } from './assetTypeCatalog';
import { createMetadataIdentifier, isMetadataIdentifier } from './metadataIdentifier';

const builtinIds = Object.keys(assetTypeCatalog).map((id) => id.toUpperCase());

export function isCustomAssetTypeIdentifier(value: unknown): value is string {
  return isMetadataIdentifier(value) && !builtinIds.includes(value);
}

export function createAssetTypeIdentifier(existingIds: readonly string[]): string {
  return createMetadataIdentifier('A', [...builtinIds, ...existingIds]);
}
