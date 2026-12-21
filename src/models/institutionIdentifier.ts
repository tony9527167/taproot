import records from '../../metadata/institutions.json';
import { createMetadataIdentifier, isMetadataIdentifier } from './metadataIdentifier';

export const defaultInstitutionId = 'default';

const builtinIds = new Set([defaultInstitutionId.toUpperCase(), ...records.map((record) => record.id.toUpperCase())]);

export function isCustomInstitutionIdentifier(value: unknown): value is string {
  return isMetadataIdentifier(value) && !builtinIds.has(value.toUpperCase());
}

export function createInstitutionIdentifier(existingIds: readonly string[]): string {
  return createMetadataIdentifier('I', [...builtinIds, ...existingIds]);
}
