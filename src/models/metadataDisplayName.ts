export interface MetadataDisplayName {
  en: string;
  'zh-CN': string;
  'zh-TW': string;
  _?: string;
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

  if ('_' in fields && (typeof fields._ !== 'string' || !fields._.trim())) {
    throw new Error('Invalid native metadata display name.');
  }

  if (!('en' in value) || typeof value.en !== 'string' || !value.en.trim()) {
    throw new Error('Metadata display name requires English text.');
  }
}

export function metadataDisplayName(name: MetadataDisplayName, language: string): string {
  if (language === 'zh-CN' || language === 'zh-TW' || language === '_') {
    return name[language]?.trim() || name.en;
  }

  return name.en;
}
