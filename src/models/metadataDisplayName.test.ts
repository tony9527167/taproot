import { expect, it } from 'vitest';

import groups from '../../metadata/asset-groups.json';
import assetTypes from '../../metadata/asset-types.json';
import cryptocurrencies from '../../metadata/cryptocurrencies.json';
import currencies from '../../metadata/fiat-currencies.json';
import institutions from '../../metadata/institutions.json';
import regions from '../../metadata/regions.json';
import units from '../../metadata/unit-types.json';
import { metadataDisplayName, validateMetadataDisplayName } from './metadataDisplayName';

it('uses the same display name contract throughout the built-in catalogs', () => {
  for (const entries of [assetTypes, groups, units, currencies, cryptocurrencies, institutions, regions]) {
    for (const entry of entries) {
      expect(() => validateMetadataDisplayName(entry.displayName)).not.toThrow();
      expect(Object.keys(entry.displayName).sort()).toEqual(['en', 'zh-CN', 'zh-TW']);
      expect(entry).not.toHaveProperty('name');
      expect(entry).not.toHaveProperty('names');
      expect(entry).not.toHaveProperty('chineseName');
      expect(entry).not.toHaveProperty('nativeName');
    }
  }
});

it('resolves translations with English fallback', () => {
  const name = { en: 'Bitcoin', 'zh-CN': '比特币', 'zh-TW': '比特幣' };

  expect(metadataDisplayName(name, 'zh-CN')).toBe('比特币');
  expect(metadataDisplayName(name, 'zh-TW')).toBe('比特幣');
  expect(metadataDisplayName({ ...name, 'zh-TW': '' }, 'zh-TW')).toBe('Bitcoin');
  expect(metadataDisplayName({ ...name, 'zh-CN': '  ' }, 'zh-CN')).toBe('Bitcoin');
  expect(metadataDisplayName({ en: 'Bitcoin' }, 'zh-CN')).toBe('Bitcoin');
  expect(metadataDisplayName(name, 'fr')).toBe('Bitcoin');
});

it('requires English and accepts optional translations', () => {
  expect(() => validateMetadataDisplayName({ en: 'Bitcoin' })).not.toThrow();
  expect(() => validateMetadataDisplayName({ en: 'Bitcoin', 'zh-CN': '比特币' })).not.toThrow();
  expect(() => validateMetadataDisplayName({ en: 'Bitcoin', 'zh-CN': '' })).not.toThrow();

  for (const name of ['Bitcoin', null, [], { en: 'Bitcoin', 'zh-CN': null }, { en: 'Bitcoin', 'zh-TW': 1 }, { en: ' ', 'zh-CN': '', 'zh-TW': '' }]) {
    expect(() => validateMetadataDisplayName(name)).toThrow();
  }
});
