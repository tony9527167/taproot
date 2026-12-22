const metadataIdentifierMaxLength = 16;

export function isMetadataIdentifier(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z][A-Z0-9_]{0,15}$/.test(value);
}

export function createMetadataIdentifier(prefix: 'A' | 'U' | 'I' | 'C', reservedIds: readonly string[]): string {
  const reserved = new Set(reservedIds.map((id) => id.toUpperCase()));
  let id: string;

  do {
    id = `${prefix}${globalThis.crypto
      .randomUUID()
      .replaceAll('-', '')
      .slice(0, metadataIdentifierMaxLength - 1)
      .toUpperCase()}`;
  } while (reserved.has(id));

  return id;
}
