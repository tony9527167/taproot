import records from '../../metadata/institutions.json';
import { createMetadataIdentifier, isMetadataIdentifier } from './metadataIdentifier';

export const defaultInstitutionId = 'DEFAULT';

const builtinIds = new Set([defaultInstitutionId.toUpperCase(), ...records.map((record) => record.id.toUpperCase())]);

export function isInstitutionIdentifier(value: unknown): value is string {
  return isMetadataIdentifier(value) || (typeof value === 'string' && builtinIds.has(value));
}

export function isCustomInstitutionIdentifier(value: unknown): value is string {
  return isMetadataIdentifier(value) && !builtinIds.has(value.toUpperCase());
}

export function createInstitutionIdentifier(existingIds: readonly string[]): string {
  return createMetadataIdentifier('I', [...builtinIds, ...existingIds]);
}
