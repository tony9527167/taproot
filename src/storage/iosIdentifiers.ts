// cspell:ignore squaremeter sqmeter sqfoot ownershippercent troyounce
// App-facing legacy labels from Taproot iOS Models/AssetUnitType.swift.
// Preserve unsupported measurements as distinct custom IDs; never rescale quantity.
const legacyUnits: Record<string, string> = {
  unit: 'unit',
  token: 'unit',
  share: 'share',
  gram: 'gram',
  'gram (g)': 'gram',
  squaremeter: 'sqMeter',
  'sq. meter': 'sqMeter',
  sqmeter: 'sqMeter',
  sqfoot: 'sqFoot',
  'sq. foot': 'sqFoot',
  acre: 'acre',
  hectare: 'hectare',
  ping: 'ping',
  'ping (坪)': 'ping',
  ownershippercent: 'percent',
  '% ownership': 'percent',
  percent: 'percent',
  other: 'other',
  item: 'custom:ITEM',
  contract: 'custom:CONTRACT',
  kilogram: 'custom:KILOGRAM',
  'kilogram (kg)': 'custom:KILOGRAM',
  troyounce: 'custom:TROY_OUNCE',
  'troy ounce (ozt)': 'custom:TROY_OUNCE',
  tael: 'custom:TAEL',
};

export function iosUnitIdentifier(raw: string): string {
  const value = raw.trim();
  if (!value) throw new Error('Unit identifier is required.');
  return legacyUnits[value.toLowerCase()] ?? value;
}

export function iosCurrencyIdentifier(raw: string): string {
  const value = raw.trim();
  return value.toLowerCase().startsWith('custom:') ? `custom:${value.slice(7).toUpperCase()}` : value.toUpperCase();
}
