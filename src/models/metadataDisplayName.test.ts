import { expect, it } from 'vitest';
import { metadataDisplayName, validateMetadataDisplayName } from './metadataDisplayName';
import assetTypes from '../../metadata/asset-types.json';
import groups from '../../metadata/asset-groups.json';
import units from '../../metadata/unit-types.json';
import currencies from '../../metadata/fiat-currencies.json';
import cryptocurrencies from '../../metadata/cryptocurrencies.json';
import institutions from '../../metadata/institutions.json';
import regions from '../../metadata/regions.json';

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
  expect(metadataDisplayName(name, 'fr')).toBe('Bitcoin');
});

it('rejects old strings, missing fields and invalid translations', () => {
  for (const name of ['Bitcoin', null, [], { en: 'Bitcoin' }, { en: 'Bitcoin', 'zh-CN': '', 'zh-TW': 1 }, { en: ' ', 'zh-CN': '', 'zh-TW': '' }]) {
    expect(() => validateMetadataDisplayName(name)).toThrow();
  }
});
