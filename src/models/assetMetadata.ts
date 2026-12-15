import type { CustomUnitType } from './customUnitType';
import type { CustomAssetType, AssetTypeGroup } from './customAssetType';
import type { AssetType, BuiltinAssetType } from './assetType';
import type { AssetUnitType, BuiltinAssetUnitType } from './assetUnitType';
import { messages, type Language } from '../i18n';

// Keep identifiers compatible with TaprootCore and the vault format.
export const builtinAssetTypes = [
  'cash',
  'bankAccount',
  'securities',
  'crypto',
  'realEstate',
  'commodities',
  'collectibles',
  'other',
] as const satisfies readonly BuiltinAssetType[];
export const builtinAssetTypeGroups: Record<BuiltinAssetType, AssetTypeGroup> = {
  cash: 'liquid',
  bankAccount: 'liquid',
  securities: 'market',
  crypto: 'market',
  realEstate: 'tangible',
  commodities: 'tangible',
  collectibles: 'tangible',
  other: 'other',
};

export const builtinAssetUnits = [
  'unit',
  'share',
  'gram',
  'ping',
  'sqFoot',
  'sqMeter',
  'acre',
  'hectare',
  'percent',
  'other',
] as const satisfies readonly BuiltinAssetUnitType[];
const unitKeys = {
  unit: 'quantityUnit',
  share: 'unitShare',
  gram: 'unitGram',
  ping: 'unitPing',
  sqFoot: 'unitSqFoot',
  sqMeter: 'unitSqMeter',
  acre: 'unitAcre',
  hectare: 'unitHectare',
  percent: 'unitPercent',
  other: 'other',
} as const;

export function assetTypeName(type: AssetType, language: Language, customTypes: readonly CustomAssetType[] = []): string {
  const custom = customTypes.find((item) => item.id === type);
  if (custom) return custom.displayName;
  return builtinAssetTypes.includes(type as BuiltinAssetType) ? messages[language][type as BuiltinAssetType] : type;
}

export function assetUnitName(unit: AssetUnitType, language: Language, customUnits: readonly CustomUnitType[] = []): string {
  const custom = customUnits.find((item) => item.id === unit);
  if (custom) return custom.displayName;
  return builtinAssetUnits.includes(unit as BuiltinAssetUnitType) ? messages[language][unitKeys[unit as BuiltinAssetUnitType]] : unit;
}

export function requiresValuation(type: AssetType): boolean {
  return type === 'securities' || type === 'crypto';
}

// Property and commodities require a quantity. Other types may retain optional
// quantity metadata. Total value already includes quantity and is never multiplied.
// Reference: Taproot iOS Views/AssetType/AddAssetView.swift.
export function requiresQuantity(type: AssetType): boolean {
  return type === 'realEstate' || type === 'commodities';
}

export function defaultAssetUnit(type: AssetType, customTypes: readonly CustomAssetType[] = []): AssetUnitType {
  const custom = customTypes.find((item) => item.id === type);
  if (custom) return custom.defaultUnitType;
  if (type === 'securities') return 'share';
  if (type === 'commodities') return 'gram';
  return 'unit';
}
