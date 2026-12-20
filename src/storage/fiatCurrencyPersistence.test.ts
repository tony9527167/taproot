import { expect, it } from 'vitest';
import { decodeVaultDocument, encodeVaultPayload } from './vaultCodec';
import { mergeVaultDocuments } from './mergeImport';

it('preserves fiat definitions through persistence and import merge', () => {
  const currency = { code: '_:LOCAL' as const, displayName: { en: 'Local currency' }, minorUnit: 3 };
  const incoming = decodeVaultDocument(encodeVaultPayload([], [], [], [], { fiatCurrencies: [currency] }));
  const current = decodeVaultDocument(encodeVaultPayload([]));

  const merged = mergeVaultDocuments(current, incoming);

  expect(incoming.catalogs.fiatCurrencies).toEqual([currency]);
  expect(merged.catalogs.fiatCurrencies).toEqual([currency]);
});
