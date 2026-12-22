import records from '../../metadata/institutions.json';
import { decodeInstitution, institutionKey, type Institution } from './institution';
import { metadataDisplayName, validateMetadataDisplayName, type MetadataDisplayName } from './metadataDisplayName';

export const institutionCatalog: readonly Institution[] = records.map((record) => {
  validateMetadataDisplayName(record.displayName);
  return decodeInstitution({ ...record, displayName: metadataDisplayName(record.displayName, 'en') });
});

const displayNames = new Map(records.map((record) => [`${record.regionCode}:${record.id}`.toUpperCase(), record.displayName as MetadataDisplayName]));

export function localizedInstitutionCatalog(language: string): Institution[] {
  return institutionCatalog.map((institution, index) => ({
    ...institution,
    displayName: metadataDisplayName(records[index]!.displayName, language),
  }));
}

export function institutionDisplayName(institution: Institution, language: string): string {
  const displayName = displayNames.get(institutionKey(institution));

  return displayName ? metadataDisplayName(displayName, language) : institution.displayName;
}

export function institutionSearchNames(institution: Institution): readonly string[] {
  const record = records.find((record) => record.id === institution.id && record.regionCode === institution.regionCode);
  return record ? Object.values(record.displayName) : [institution.displayName];
}
