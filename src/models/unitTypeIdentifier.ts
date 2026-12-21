import { assetUnitTypeCatalog } from './assetUnitTypeCatalog';

const unitTypeIdentifierMaxLength = 16;
const builtinUnitIds = new Set(Object.keys(assetUnitTypeCatalog).map((id) => id.toUpperCase()));

export function isCustomUnitTypeIdentifier(value: unknown): value is string {
  return typeof value === 'string' && !builtinUnitIds.has(value.toUpperCase()) && /^[A-Z][A-Z0-9_]{0,15}$/.test(value);
}

export function createUnitTypeIdentifier(existingIds: readonly string[]): string {
  const reservedIds = new Set([...builtinUnitIds, ...existingIds.map((id) => id.toUpperCase())]);
  let id: string;

  do {
    id = `U${globalThis.crypto
      .randomUUID()
      .replaceAll('-', '')
      .slice(0, unitTypeIdentifierMaxLength - 1)
      .toUpperCase()}`;
  } while (reservedIds.has(id));

  return id;
}
