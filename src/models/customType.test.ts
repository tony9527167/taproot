import { expect, it } from 'vitest';

import { createCustomIdentifier, isCustomIdentifier } from './customType';

it.each(['A', 'ABCDEFGHIJKLMNOP', 'POINTS_123'])('accepts v2 identifier %s', (id) => {
  expect(isCustomIdentifier(id)).toBe(true);
});

it.each(['custom:LOAN', '_:POINTS', '_:', '_:lowercase', '_:WITH-DASH', '_:ABCDEFGHIJKLMNO', '_:积分', null])('rejects invalid identifier %s', (id) => {
  expect(isCustomIdentifier(id)).toBe(false);
});

it('creates distinct IDs within the shared format', () => {
  const ids = Array.from({ length: 100 }, () => createCustomIdentifier());

  expect(ids.every(isCustomIdentifier)).toBe(true);
  expect(new Set(ids).size).toBe(ids.length);
});
