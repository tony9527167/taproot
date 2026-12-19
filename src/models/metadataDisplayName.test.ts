import { expect, it } from 'vitest';
import { metadataDisplayName, validateMetadataDisplayName } from './metadataDisplayName';
import assetTypes from '../../scripts/data/asset-types.json';
import groups from '../../scripts/data/asset-groups.json';
import units from '../../scripts/data/unit-types.json';
import currencies from '../../scripts/data/currencies.json';
import cryptocurrencies from '../../scripts/data/cryptocurrencies.json';
import institutions from '../../scripts/data/institutions.json';
import regions from '../../scripts/data/regions.json';

it('uses the same display name contract throughout the built-in catalogs', () => {
  for (const entries of [assetTypes, groups, units, currencies, cryptocurrencies, institutions, regions]) {
    for (const entry of entries) {
      expect(() => validateMetadataDisplayName(entry.displayName)).not.toThrow();
      expect(
        Object.keys(entry.displayName)
          .filter((key) => key !== '_')
          .sort()
      ).toEqual(['en', 'zh-CN', 'zh-TW']);

      if ('_' in entry.displayName) {
        expect(entry.displayName._).toEqual(expect.stringMatching(/\S/));
      }
      expect(entry).not.toHaveProperty('name');
      expect(entry).not.toHaveProperty('names');
      expect(entry).not.toHaveProperty('chineseName');
      expect(entry).not.toHaveProperty('nativeName');
    }
  }
});

it('resolves translations and native names with English fallback', () => {
  const name = { en: 'Bitcoin', 'zh-CN': '比特币', 'zh-TW': '比特幣', _: 'Bitcoin' };

  expect(metadataDisplayName(name, 'zh-CN')).toBe('比特币');
  expect(metadataDisplayName(name, 'zh-TW')).toBe('比特幣');
  expect(metadataDisplayName({ ...name, _: 'Native name' }, '_')).toBe('Native name');
  expect(metadataDisplayName({ ...name, 'zh-TW': '' }, 'zh-TW')).toBe('Bitcoin');
  expect(metadataDisplayName(name, 'fr')).toBe('Bitcoin');

  const withoutNativeName = { en: 'Bitcoin', 'zh-CN': '比特币', 'zh-TW': '比特幣' };

  expect(() => validateMetadataDisplayName(withoutNativeName)).not.toThrow();
  expect(metadataDisplayName(withoutNativeName, '_')).toBe('Bitcoin');
});

it('rejects old strings, missing fields and invalid translations', () => {
  for (const name of [
    { en: 'Bitcoin', 'zh-CN': '', 'zh-TW': '', _: '' },
    { en: 'Bitcoin', 'zh-CN': '', 'zh-TW': '', _: null },
    'Bitcoin',
    null,
    [],
    { en: 'Bitcoin' },
    { en: 'Bitcoin', 'zh-CN': '', 'zh-TW': 1, _: '' },
    { en: ' ', 'zh-CN': '', 'zh-TW': '', _: '' },
  ]) {
    expect(() => validateMetadataDisplayName(name)).toThrow();
  }
});
