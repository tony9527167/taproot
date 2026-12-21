import { expect, it } from 'vitest';

import { mergeVaultDocuments } from './mergeImport';
import { decodeVaultDocument, encodeVaultPayload } from './vaultCodec';

it('preserves fiat definitions through persistence and import merge', () => {
  const currency = { code: '_:LOCAL' as const, displayName: { en: 'Local currency' }, minorUnit: 3 };
  const incoming = decodeVaultDocument(encodeVaultPayload([], [], [], [], { fiatCurrencies: [currency] }));
  const current = decodeVaultDocument(encodeVaultPayload([]));

  const merged = mergeVaultDocuments(current, incoming);

  expect(incoming.catalogs.fiatCurrencies).toEqual([currency]);
  expect(merged.catalogs.fiatCurrencies).toEqual([currency]);
});
