import { metadataDisplayName, validateMetadataDisplayName } from './metadataDisplayName';
import records from '../../scripts/data/institutions.json';
import { decodeInstitution, type Institution } from './institution';

export const institutionCatalog: readonly Institution[] = records.map((record) => {
  validateMetadataDisplayName(record.displayName);
  return decodeInstitution({ ...record, displayName: metadataDisplayName(record.displayName, 'en') });
});

export function localizedInstitutionCatalog(language: string): Institution[] {
  return institutionCatalog.map((institution, index) => ({
    ...institution,
    displayName: metadataDisplayName(records[index]!.displayName, language),
  }));
}

export function institutionSearchNames(institution: Institution): readonly string[] {
  const record = records.find((record) => record.id === institution.id && record.regionCode === institution.regionCode);
  return record ? Object.values(record.displayName) : [institution.displayName];
}
