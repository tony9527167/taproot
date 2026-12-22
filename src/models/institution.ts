import { isCustomInstitutionIdentifier, isInstitutionIdentifier } from './institutionIdentifier';
import { validateMetadataDisplayName } from './metadataDisplayName';

export type InstitutionCategory = (typeof institutionCategories)[number];

export interface Institution {
  id: string;
  regionCode: string;
  displayName: string;
  description?: string;
  category?: InstitutionCategory;
}

export const institutionCategories = ['BANK', 'BROKERAGE', 'CRYPTO_EXCHANGE', 'PAYMENT_PROVIDER', 'WALLET', 'OTHER'] as const;

// Identity includes region: the same institution may have branches in multiple regions.
export function institutionKey(institution: Institution): string {
  return `${institution.regionCode}:${institution.id}`.toUpperCase();
}

export function decodeInstitution(value: unknown): Institution {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid institution.');
  }
  const source = value as Record<string, unknown>;
  for (const key of ['id', 'regionCode', 'displayName'] as const) {
    if (typeof source[key] !== 'string' || !source[key].trim()) {
      throw new Error(`Invalid institution ${key}.`);
    }
  }
  if (!isInstitutionIdentifier(source.id)) {
    throw new Error('Invalid institution ID.');
  }
  if (!/^[A-Za-z]{2}$/.test(source.regionCode as string)) {
    throw new Error('Invalid institution region.');
  }
  if (source.description !== undefined && typeof source.description !== 'string') {
    throw new Error('Invalid institution description.');
  }
  if (source.category !== undefined && !institutionCategories.includes(source.category as InstitutionCategory)) {
    throw new Error('Invalid institution category.');
  }
  return {
    id: source.id as string,
    regionCode: (source.regionCode as string).toUpperCase(),
    displayName: source.displayName as string,
    ...(source.description === undefined ? {} : { description: source.description as string }),
    ...(source.category === undefined ? {} : { category: source.category as InstitutionCategory }),
  };
}

export function decodeOnlineInstitution(value: unknown): Institution {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid institution.');
  }

  const source = value as Record<string, unknown>;
  if (!isCustomInstitutionIdentifier(source.id)) {
    throw new Error('Invalid custom institution ID.');
  }
  validateMetadataDisplayName(source.displayName);

  return decodeInstitution({
    ...source,
    displayName: source.displayName.en,
    category: source.category === undefined ? 'OTHER' : source.category,
  });
}

export function decodeInstitutions(value: unknown): Institution[] {
  if (!Array.isArray(value)) {
    throw new Error('Expected custom institutions array.');
  }
  const seen = new Set<string>();
  return value.map((item) => {
    const institution = decodeInstitution(item);
    const key = institution.id.toLowerCase();
    if (!isCustomInstitutionIdentifier(institution.id) || seen.has(key)) {
      throw new Error('Invalid or duplicate custom institution ID.');
    }
    seen.add(key);
    return institution;
  });
}
