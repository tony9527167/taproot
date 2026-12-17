import type { Asset } from '../models/asset';
import { AssetTypeCrypto, AssetTypeSecurities } from '../models/assetType';
import { isCustomIdentifier, customIdentifierPrefix } from '../models/customType';

export interface AssetValidationError {
  field: keyof Asset;
  message: string;
}

export function validateAsset(asset: Asset): AssetValidationError[] {
  const errors: AssetValidationError[] = [];

  const requiresValuation = asset.type === AssetTypeSecurities || asset.type === AssetTypeCrypto;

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
    if (asset[field].startsWith(`${customIdentifierPrefix}:`)) {
      if (!isCustomIdentifier(asset[field])) {
        errors.push({
          field,
          message: 'Invalid custom identifier.',
        });
      }
    }
  });

  return errors;
}
