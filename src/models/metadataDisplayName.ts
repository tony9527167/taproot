export interface MetadataDisplayName {
  en: string;
  'zh-CN': string;
  'zh-TW': string;
}

export function validateMetadataDisplayName(value: unknown): asserts value is MetadataDisplayName {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid metadata display name.');
  }

  const fields: Record<string, unknown> = Object.fromEntries(Object.entries(value));

  for (const key of ['en', 'zh-CN', 'zh-TW'] as const) {
    if (typeof fields[key] !== 'string') {
      throw new Error('Invalid metadata display name.');
    }
  }

  if (!('en' in value) || typeof value.en !== 'string' || !value.en.trim()) {
    throw new Error('Metadata display name requires English text.');
  }
}

export function metadataDisplayName(name: MetadataDisplayName, language: string): string {
  const localized = Object.hasOwn(name, language) ? name[language as keyof MetadataDisplayName] : undefined;
  const text = typeof localized === 'string' ? localized.trim() : '';

  return text || name.en;
}
