import type { AssetType, BuiltinAssetType } from './assetType';
import { assetTypeCatalog } from './assetTypeCatalog';
import type { AssetUnitType, BuiltinAssetUnitType } from './assetUnitType';
import { assetUnitTypeCatalog } from './assetUnitTypeCatalog';
import type { AssetTypeGroup, CustomAssetType } from './customAssetType';
import type { CustomUnitType } from './customUnitType';
import { metadataDisplayName } from './metadataDisplayName';

// Built-in identifiers are persisted in vault payloads; changing them requires migration.
export const builtinAssetTypes = Object.keys(assetTypeCatalog) as BuiltinAssetType[];
export const builtinAssetTypeGroups = Object.fromEntries(Object.entries(assetTypeCatalog).map(([id, metadata]) => [id, metadata.group])) as Record<
  BuiltinAssetType,
  AssetTypeGroup
>;
export const builtinAssetUnits = Object.keys(assetUnitTypeCatalog) as BuiltinAssetUnitType[];
const builtinUnitMetadata = assetUnitTypeCatalog;

export interface UnitTypeMetadata {
  id: AssetUnitType;
  name: string;
  group: AssetTypeGroup;
  description?: string;
}

export function builtinUnitTypeMetadata(id: BuiltinAssetUnitType, language: string): UnitTypeMetadata {
  const metadata = builtinUnitMetadata[id];
  return { id, name: metadataDisplayName(metadata.displayName, language), group: metadata.group as AssetTypeGroup };
}

export function customUnitTypeMetadata(unit: CustomUnitType): UnitTypeMetadata {
  return { id: unit.id, name: unit.displayName, group: unit.displayGroupRawValue, description: unit.displayDescription || undefined };
}

export function assetTypeName(type: AssetType, language: string, customTypes: readonly CustomAssetType[] = []): string {
  const custom = customTypes.find((item) => item.id === type);
  if (custom) {
    return custom.displayName;
  }
  return builtinAssetTypes.includes(type as BuiltinAssetType) ? metadataDisplayName(assetTypeCatalog[type as BuiltinAssetType].displayName, language) : type;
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
  return Object.hasOwn(assetTypeCatalog, type) ? (assetTypeCatalog[type as BuiltinAssetType].unit as BuiltinAssetUnitType) : 'unit';
}

export function assetTypeSearchNames(type: AssetType): readonly string[] {
  return Object.hasOwn(assetTypeCatalog, type) ? Object.values(assetTypeCatalog[type as BuiltinAssetType].displayName) : [];
}

export function assetUnitSearchNames(unit: AssetUnitType): readonly string[] {
  return Object.hasOwn(assetUnitTypeCatalog, unit) ? Object.values(assetUnitTypeCatalog[unit as BuiltinAssetUnitType].displayName) : [];
}
