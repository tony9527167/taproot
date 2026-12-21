import { expect, it } from 'vitest';

import { indexCatalogEntries } from './catalogEntries';

it('indexes list entries without discarding their identifiers or order', () => {
  const entries = [{ id: 'cash' }, { id: 'securities' }];

  const index = indexCatalogEntries(entries, 'id');

  expect(Object.values(index)).toEqual(entries);
  expect(index.cash).toBe(entries[0]);
});

it('rejects empty and duplicate list identifiers', () => {
  expect(() => indexCatalogEntries([{ code: 'HK' }, { code: 'HK' }], 'code')).toThrow('duplicate');
  expect(() => indexCatalogEntries([{ code: ' ' }], 'code')).toThrow('identifier');
});
