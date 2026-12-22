import { createMetadataIdentifier, isMetadataIdentifier } from './metadataIdentifier';

export type UUID = string;

export type CustomIdentifier = string;

/** Shared v2 metadata identity: uppercase, stable, and at most 16 characters. */
export function isCustomIdentifier(value: unknown): value is CustomIdentifier {
  return isMetadataIdentifier(value);
}

export function createCustomIdentifier(reservedIds: readonly string[] = []): CustomIdentifier {
  return createMetadataIdentifier('C', reservedIds);
}
