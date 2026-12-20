export interface MetadataDisplayName {
  en: string;
  'zh-CN'?: string;
  'zh-TW'?: string;
}

export function validateMetadataDisplayName(value: unknown): asserts value is MetadataDisplayName {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid metadata display name.');
  }

  const fields: Record<string, unknown> = Object.fromEntries(Object.entries(value));

  if (typeof fields.en !== 'string' || !fields.en.trim()) {
    throw new Error('Metadata display name requires English text.');
  }

  for (const key of ['zh-CN', 'zh-TW'] as const) {
    if (key in value && typeof fields[key] !== 'string') {
      throw new Error('Invalid metadata display name.');
    }
  }
}

export function metadataDisplayNameValues(displayName: MetadataDisplayName): string[] {
  return Object.values(displayName).filter((value): value is string => typeof value === 'string');
}

export function metadataDisplayName(name: MetadataDisplayName, language: string): string {
  const localized = Object.hasOwn(name, language) ? name[language as keyof MetadataDisplayName] : undefined;
  const text = typeof localized === 'string' ? localized.trim() : '';

  return text || name.en;
}
