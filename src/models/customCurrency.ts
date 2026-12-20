import { isCustomIdentifier, type CustomIdentifier } from './customType';
import type { MetadataDisplayName } from './metadataDisplayName';

export interface CustomCurrencyLabels {
  singular: string;
  plural: string;
}

interface CustomCurrencyBase {
  code: CustomIdentifier;
  displayName: MetadataDisplayName;
  // Currency units per 100 USD; omitted rates leave converted totals unavailable.
  rate?: string;
}

export interface CustomFiatCurrencyDefinition extends CustomCurrencyBase {
  minorUnit: number;
}

export interface CustomCryptocurrencyDefinition extends CustomCurrencyBase {
  decimals: number;
}

export type CustomCurrencyDefinition = CustomFiatCurrencyDefinition | CustomCryptocurrencyDefinition;

type CustomCurrencyPrecisionField = 'minorUnit' | 'decimals';

const defaultPrecision: Record<CustomCurrencyPrecisionField, number> = {
  minorUnit: 2,
  decimals: 8,
};

function decodeDisplayName(value: unknown, labels: CustomCurrencyLabels): MetadataDisplayName {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Invalid ${labels.singular} metadata.`);
  }

  const source = value as Record<string, unknown>;
  if (typeof source.en !== 'string' || !source.en.trim()) {
    throw new Error(`Invalid ${labels.singular} metadata.`);
  }

  const displayName: MetadataDisplayName = { en: source.en };
  for (const locale of ['zh-CN', 'zh-TW'] as const) {
    const localized = source[locale];
    if (localized !== undefined) {
      if (typeof localized !== 'string') {
        throw new Error(`Invalid ${labels.singular} metadata.`);
      }
      displayName[locale] = localized;
    }
  }
  return displayName;
}

/** Validates custom fiat or cryptocurrency definitions from vaults and online metadata. */
export function decodeCustomCurrencies(
  value: unknown,
  labels: CustomCurrencyLabels,
  isReservedSymbol: (symbol: string) => boolean,
  precisionField: 'minorUnit'
): CustomFiatCurrencyDefinition[];
export function decodeCustomCurrencies(
  value: unknown,
  labels: CustomCurrencyLabels,
  isReservedSymbol: (symbol: string) => boolean,
  precisionField: 'decimals'
): CustomCryptocurrencyDefinition[];
export function decodeCustomCurrencies(
  value: unknown,
  labels: CustomCurrencyLabels,
  isReservedSymbol: (symbol: string) => boolean,
  precisionField: CustomCurrencyPrecisionField
): CustomCurrencyDefinition[] {
  if (!Array.isArray(value)) {
    throw new Error(`Expected ${labels.plural} array.`);
  }

  const seen = new Set<string>();
  return value.map((item): CustomCurrencyDefinition => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`Invalid ${labels.singular}.`);
    }

    const source = item as Record<string, unknown>;
    const { code, rate } = source;
    if (!isCustomIdentifier(code) || seen.has(code) || isReservedSymbol(code.slice(2))) {
      throw new Error(`Invalid or duplicate ${labels.singular} code.`);
    }

    const displayName = decodeDisplayName(source.displayName, labels);
    const precision = source[precisionField] === undefined ? defaultPrecision[precisionField] : source[precisionField];
    if (typeof precision !== 'number' || !Number.isInteger(precision) || precision < 0 || precision > 9) {
      throw new Error(`Invalid ${labels.singular} metadata.`);
    }
    if (rate !== undefined && (typeof rate !== 'string' || rate.length > 100 || !/^\d+(?:\.\d+)?$/.test(rate) || !/[1-9]/.test(rate))) {
      throw new Error(`Invalid ${labels.singular} rate.`);
    }

    seen.add(code);
    const definition = { code, displayName, ...(rate === undefined ? {} : { rate }) };
    return precisionField === 'minorUnit' ? { ...definition, minorUnit: precision } : { ...definition, decimals: precision };
  });
}
