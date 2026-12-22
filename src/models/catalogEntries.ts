import { validateMetadataDisplayName } from './metadataDisplayName';

// Catalog lists keep identifiers on each record; indexes are derived for lookups.
export function indexCatalogEntries<Entry extends object>(entries: readonly Entry[], key: keyof Entry): Record<string, Entry> {
  if (!Array.isArray(entries)) {
    throw new Error('Expected catalog list.');
  }

  const index: Record<string, Entry> = Object.create(null);

  for (const entry of entries) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error('Invalid catalog entry.');
    }

    if ('displayName' in entry) {
      validateMetadataDisplayName(entry.displayName);
    }

    const identifier = entry[key];

    if (typeof identifier !== 'string' || !identifier.trim() || Object.hasOwn(index, identifier)) {
      throw new Error('Invalid or duplicate catalog identifier.');
    }

    index[identifier] = entry;
  }

  return index;
}
