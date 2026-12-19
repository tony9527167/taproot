import { expect, it } from 'vitest';
import assetTypes from '../../scripts/data/asset-types.json';
import groups from '../../scripts/data/asset-groups.json';
import units from '../../scripts/data/unit-types.json';
import regions from '../../scripts/data/regions.json';
import { currencyCatalog } from './currencyCatalog';
import { assetTypeName, assetUnitName, builtinAssetTypes, defaultAssetUnit } from './assetMetadata';
import { messages } from '../i18n';

it('resolves every asset type to an existing group, unit and localized name', () => {
  for (const id of builtinAssetTypes) {
    const metadata = assetTypes.find((entry) => entry.id === id)!;

    expect(groups.some((group) => group.id === metadata.group)).toBe(true);
    expect(units.some((unit) => unit.id === metadata.unit)).toBe(true);
    expect(metadata.icon).toMatch(/^[a-z]+(?:-[a-z]+)*$/);
    expect(defaultAssetUnit(id)).toBe(metadata.unit);

    for (const language of ['en', 'zh-CN'] as const) {
      expect(assetTypeName(id, language)).toBe(metadata.displayName[language]);
      expect(messages[language][id]).toBe(metadata.displayName[language]);
      expect(assetUnitName(defaultAssetUnit(id), language)).not.toBe('');
    }
  }
});

it('uses valid unit groups and regional currencies', () => {
  for (const unit of Object.values(units)) {
    expect(groups.some((group) => group.id === unit.group)).toBe(true);
  }

  for (const region of Object.values(regions)) {
    const currencies = region.currencies ?? [region.defaultCurrency];

    expect(currencies).toContain(region.defaultCurrency);
    expect(new Set(currencies).size).toBe(currencies.length);

    for (const currency of currencies) {
      expect(Object.hasOwn(currencyCatalog, currency)).toBe(true);
    }
  }
});
