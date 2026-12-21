import { expect, it, vi } from 'vitest';

import { decodeInstitution, decodeInstitutions, decodeOnlineInstitution } from './institution';
import { institutionCatalog } from './institutionCatalog';
import { createInstitutionIdentifier } from './institutionIdentifier';
import { institutions } from './metadata';

const bank = { id: 'COMMUNITY', regionCode: 'US', displayName: 'Community bank' };

it('round trips prefix-free custom institution IDs', () => {
  expect(decodeInstitutions([bank])).toEqual([bank]);
  expect(decodeOnlineInstitution({ ...bank, displayName: { en: bank.displayName } })).toEqual({ ...bank, category: 'OTHER' });
});

it.each(['', 'lowercase', 'WITH-DASH', '1BANK', 'ABCDEFGHIJKLMNOPQ', '_:', '_:LOCAL', 'DEFAULT'])(
  'rejects invalid or reserved custom institution ID %s',
  (id) => {
    expect(() => decodeInstitutions([{ ...bank, id }])).toThrow(/institution (?:ID|id)/);
    expect(() => decodeOnlineInstitution({ ...bank, id, displayName: { en: bank.displayName } })).toThrow('institution ID');
  }
);

it('rejects prefixed IDs in embedded institution references', () => {
  expect(() => decodeInstitution({ ...bank, id: '_:LOCAL' })).toThrow('institution ID');
});

it('rejects duplicate custom IDs even across different regions', () => {
  expect(() => decodeInstitutions([bank, { ...bank, regionCode: 'HK' }])).toThrow('duplicate');
});

it('prevents custom and online definitions from replacing any built-in institution ID', () => {
  for (const builtin of institutionCatalog) {
    const replacement = { ...builtin, displayName: 'Replacement' };

    expect(() => decodeInstitutions([replacement])).toThrow('institution ID');
    expect(() => decodeOnlineInstitution({ ...replacement, displayName: { en: 'Replacement' } })).toThrow('institution ID');
  }
});

it('keeps built-ins intact when resolving older caches and custom data', () => {
  const builtin = institutionCatalog[0]!;
  const replacement = { ...builtin, displayName: 'Replacement' };
  const online = { ...bank, displayName: 'Online bank' };
  const resolved = institutions([replacement, bank], [replacement, online]);

  expect(resolved.find((item) => item.id === builtin.id && item.regionCode === builtin.regionCode)).toEqual(builtin);
  expect(resolved.filter((item) => item.id === bank.id)).toEqual([bank]);
  expect(institutions([], [online]).find((item) => item.id === bank.id)).toEqual(online);
});

it('generates prefix-free IDs and retries collisions with both sources', () => {
  const random = vi.spyOn(globalThis.crypto, 'randomUUID');
  random.mockReturnValueOnce('11111111-1111-4111-8111-111111111111');
  random.mockReturnValueOnce('22222222-2222-4222-8222-222222222222');
  random.mockReturnValueOnce('33333333-3333-4333-8333-333333333333');

  try {
    const id = createInstitutionIdentifier(['I111111111111411', 'I222222222222422']);

    expect(id).toBe('I333333333333433');
    expect(random).toHaveBeenCalledTimes(3);
  } finally {
    random.mockRestore();
  }
});

it.each(['local', '_:LOCAL', 'cryptoExchange'])('rejects non-v2 embedded institution ID %s', (id) => {
  expect(() => decodeInstitution({ ...bank, id })).toThrow('institution ID');
});
