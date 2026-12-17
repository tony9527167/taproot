export type UUID = string;

export const customIdentifierPrefix = '_';
export type CustomIdentifier = `_:${string}`;

/** Shared v2 metadata identity: uppercase, stable, and at most 16 characters. */
export function isCustomIdentifier(value: unknown): value is CustomIdentifier {
  return typeof value === 'string' && /^_:[A-Z0-9]{1,14}$/.test(value);
}

export function createCustomIdentifier(): CustomIdentifier {
  return `_:${globalThis.crypto.randomUUID().replaceAll('-', '').slice(0, 14).toUpperCase()}`;
}
