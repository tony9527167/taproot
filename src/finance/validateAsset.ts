import type { Asset } from '../models/asset';
import { AssetTypeCrypto, AssetTypeSecurities } from '../models/assetType';
import { customIdentifierPrefix } from '../models/customType';

export interface AssetValidationError {
  field: keyof Asset;
  message: string;
}

export function validateAsset(asset: Asset): AssetValidationError[] {
  const errors: AssetValidationError[] = [];

  const requiresValuation = asset.type === AssetTypeSecurities || asset.type === AssetTypeCrypto;

  const isCustomIdentifier = (identifier: string) => identifier.startsWith(`${customIdentifierPrefix}:`);

  if (asset.valuationAtUnixMs === undefined) {
    if (requiresValuation) {
      errors.push({
        field: 'valuationAtUnixMs',
        message: 'Market assets require a valuation time.',
      });
    }
  } else if (!Number.isSafeInteger(asset.valuationAtUnixMs) || asset.valuationAtUnixMs < 0) {
    errors.push({
      field: 'valuationAtUnixMs',
      message: 'Valuation time must be a nonnegative safe integer.',
    });
  }

  (['type', 'currency', 'unitType'] as const).forEach((field) => {
    if (isCustomIdentifier(asset[field])) {
      if (!asset[field].slice(customIdentifierPrefix.length + 1).trim()) {
        errors.push({
          field,
          message: 'Custom identifier must have a non-empty suffix.',
        });
      }
    }
  });

  return errors;
}
