import { metadataDisplayName } from './metadataDisplayName';
import { indexCatalogEntries } from './catalogEntries';
import groupsEntries from '../../metadata/asset-groups.json';

import assetTypesEntries from '../../metadata/asset-types.json';
import unitTypesEntries from '../../metadata/unit-types.json';
import type { CustomUnitType } from './customUnitType';
import type { CustomAssetType, AssetTypeGroup } from './customAssetType';
import type { AssetType, BuiltinAssetType } from './assetType';
import type { AssetUnitType, BuiltinAssetUnitType } from './assetUnitType';

const assetTypes = indexCatalogEntries(assetTypesEntries, 'id');
const unitTypes = indexCatalogEntries(unitTypesEntries, 'id');
const groups = indexCatalogEntries(groupsEntries, 'id');

const assetTypeGroups = Object.keys(groups) as AssetTypeGroup[];

// Built-in identifiers are persisted in vault payloads; changing them requires migration.
export const builtinAssetTypes = Object.keys(assetTypes) as BuiltinAssetType[];
export const builtinAssetTypeGroups = Object.fromEntries(Object.entries(assetTypes).map(([id, metadata]) => [id, metadata.group])) as Record<
  BuiltinAssetType,
  AssetTypeGroup
>;
export const builtinAssetUnits = Object.keys(unitTypes) as BuiltinAssetUnitType[];
const builtinUnitMetadata = Object.fromEntries(
  Object.entries(unitTypes).map(([id, metadata]) => {
    const group = assetTypeGroups.find((group) => group === metadata.group);
    if (!group) {
      throw new Error(`Invalid unit group: ${metadata.group}`);
    }
    return [id, { ...metadata, group }];
  })
);

export interface UnitTypeMetadata {
  id: AssetUnitType;
  name: string;
  group: AssetTypeGroup;
  description?: string;
}

export function builtinUnitTypeMetadata(id: BuiltinAssetUnitType, language: string): UnitTypeMetadata {
  const metadata = builtinUnitMetadata[id];
  return { id, name: metadataDisplayName(metadata.displayName, language), group: metadata.group };
}

export function customUnitTypeMetadata(unit: CustomUnitType): UnitTypeMetadata {
  return { id: unit.id, name: unit.displayName, group: unit.displayGroupRawValue, description: unit.displayDescription || undefined };
}

export function assetTypeName(type: AssetType, language: string, customTypes: readonly CustomAssetType[] = []): string {
  const custom = customTypes.find((item) => item.id === type);
  if (custom) {
    return custom.displayName;
  }
  return builtinAssetTypes.includes(type as BuiltinAssetType) ? metadataDisplayName(assetTypes[type as BuiltinAssetType].displayName, language) : type;
}

export function assetUnitName(unit: AssetUnitType, language: string, customUnits: readonly CustomUnitType[] = []): string {
  const custom = customUnits.find((item) => item.id === unit);
  if (custom) {
    return custom.displayName;
  }
  return builtinAssetUnits.includes(unit as BuiltinAssetUnitType)
    ? metadataDisplayName(builtinUnitMetadata[unit as BuiltinAssetUnitType].displayName, language)
    : unit;
}

export function requiresValuation(type: AssetType): boolean {
  return type === 'securities' || type === 'crypto';
}

// Property and precious metals and jewelry require a quantity. Other types may retain optional
// quantity metadata. Total value already includes quantity and is never multiplied.
export function requiresQuantity(type: AssetType): boolean {
  return type === 'realEstate' || type === 'preciousMetalsAndJewelry';
}

export function defaultAssetUnit(type: AssetType, customTypes: readonly CustomAssetType[] = []): AssetUnitType {
  const custom = customTypes.find((item) => item.id === type);
  if (custom) {
    return custom.defaultUnitType;
  }
  return Object.hasOwn(assetTypes, type) ? (assetTypes[type as BuiltinAssetType].unit as BuiltinAssetUnitType) : 'unit';
}

export function assetTypeSearchNames(type: AssetType): readonly string[] {
  return Object.hasOwn(assetTypes, type) ? Object.values(assetTypes[type].displayName) : [];
}

export function assetUnitSearchNames(unit: AssetUnitType): readonly string[] {
  return Object.hasOwn(unitTypes, unit) ? Object.values(unitTypes[unit].displayName) : [];
}
