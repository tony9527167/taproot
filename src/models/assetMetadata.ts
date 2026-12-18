import type { CustomUnitType } from './customUnitType';
import type { CustomAssetType, AssetTypeGroup } from './customAssetType';
import type { AssetType, BuiltinAssetType } from './assetType';
import type { AssetUnitType, BuiltinAssetUnitType } from './assetUnitType';
import { messages, type Language } from '../i18n';

// Built-in identifiers are persisted in vault payloads; changing them requires migration.
export const builtinAssetTypes = [
  'cash',
  'bankAccount',
  'securities',
  'crypto',
  'realEstate',
  'vehicles',
  'preciousMetalsAndJewelry',
  'electronics',
  'collectibles',
  'other',
] as const satisfies readonly BuiltinAssetType[];
export const builtinAssetTypeGroups: Record<BuiltinAssetType, AssetTypeGroup> = {
  cash: 'liquid',
  bankAccount: 'liquid',
  securities: 'market',
  crypto: 'market',
  realEstate: 'tangible',
  vehicles: 'tangible',
  preciousMetalsAndJewelry: 'tangible',
  electronics: 'tangible',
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
// Unit labels are localized; groups organize units in metadata settings.
const builtinUnitMetadata = {
  unit: { nameKey: 'quantityUnit', group: 'liquid' },
  share: { nameKey: 'unitShare', group: 'market' },
  gram: { nameKey: 'unitGram', group: 'tangible' },
  ping: { nameKey: 'unitPing', group: 'tangible' },
  sqFoot: { nameKey: 'unitSqFoot', group: 'tangible' },
  sqMeter: { nameKey: 'unitSqMeter', group: 'tangible' },
  acre: { nameKey: 'unitAcre', group: 'tangible' },
  hectare: { nameKey: 'unitHectare', group: 'tangible' },
  percent: { nameKey: 'unitPercent', group: 'market' },
  other: { nameKey: 'other', group: 'other' },
} as const satisfies Record<BuiltinAssetUnitType, { nameKey: keyof typeof messages.en; group: AssetTypeGroup }>;

export interface UnitTypeMetadata {
  id: AssetUnitType;
  name: string;
  group: AssetTypeGroup;
  description?: string;
}

export function builtinUnitTypeMetadata(id: BuiltinAssetUnitType, language: Language): UnitTypeMetadata {
  const metadata = builtinUnitMetadata[id];
  return { id, name: messages[language][metadata.nameKey], group: metadata.group };
}

export function customUnitTypeMetadata(unit: CustomUnitType): UnitTypeMetadata {
  return { id: unit.id, name: unit.displayName, group: unit.displayGroupRawValue, description: unit.displayDescription || undefined };
}

export function assetTypeName(type: AssetType, language: Language, customTypes: readonly CustomAssetType[] = []): string {
  const custom = customTypes.find((item) => item.id === type);
  if (custom) return custom.displayName;
  return builtinAssetTypes.includes(type as BuiltinAssetType) ? messages[language][type as BuiltinAssetType] : type;
}

export function assetUnitName(unit: AssetUnitType, language: Language, customUnits: readonly CustomUnitType[] = []): string {
  const custom = customUnits.find((item) => item.id === unit);
  if (custom) return custom.displayName;
  return builtinAssetUnits.includes(unit as BuiltinAssetUnitType) ? messages[language][builtinUnitMetadata[unit as BuiltinAssetUnitType].nameKey] : unit;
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
  if (custom) return custom.defaultUnitType;
  if (type === 'securities') return 'share';
  if (type === 'preciousMetalsAndJewelry') return 'gram';
  return 'unit';
}
