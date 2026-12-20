import { isCustomIdentifier, type CustomIdentifier } from './customType';

export interface CustomCurrencyLabels {
  singular: string;
  plural: string;
}

export interface CustomCurrencyDefinition {
  code: CustomIdentifier;
  name: string;
  minorUnit: number;
  // Currency units per 100 USD; omitted rates leave converted totals unavailable.
  rate?: string;
}

/** Validates custom fiat or cryptocurrency definitions from vaults and online metadata. */
export function decodeCustomCurrencies(
  value: unknown,
  labels: CustomCurrencyLabels,
  isReservedSymbol: (symbol: string) => boolean
): CustomCurrencyDefinition[] {
  if (!Array.isArray(value)) {
    throw new Error(`Expected ${labels.plural} array.`);
  }
  const seen = new Set<string>();
  return value.map((item): CustomCurrencyDefinition => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`Invalid ${labels.singular}.`);
    }
    const { code, name, minorUnit, rate } = item;
    if (!isCustomIdentifier(code) || seen.has(code) || isReservedSymbol(code.slice(2))) {
      throw new Error(`Invalid or duplicate ${labels.singular} code.`);
    }
    if (typeof name !== 'string' || !name.trim() || !Number.isInteger(minorUnit) || minorUnit < 0 || minorUnit > 9) {
      throw new Error(`Invalid ${labels.singular} metadata.`);
    }
    if (rate !== undefined && (typeof rate !== 'string' || rate.length > 100 || !/^\d+(?:\.\d+)?$/.test(rate) || !/[1-9]/.test(rate))) {
      throw new Error(`Invalid ${labels.singular} rate.`);
    }
    seen.add(code);
    return { code, name, minorUnit, ...(rate === undefined ? {} : { rate }) };
  });
}
